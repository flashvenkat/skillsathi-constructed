import { NextResponse } from "next/server";
import { z } from "zod";
import { validateLesson } from "@/lib/lessons/schema";
import {
  getSarvamApiKey,
  getSarvamConfigStatus,
  SARVAM_ENDPOINTS,
  SARVAM_MODELS,
} from "@/lib/sarvam/config";
import {
  isAuthorizedDemoRequest,
  isKillSwitchActive,
} from "@/lib/sarvam/demo-auth";
import {
  checkAndAcquireRequestSlot,
  extractSessionKey,
  releaseRequestSlot,
  tryConsumeGlobalLiveCall,
} from "@/lib/sarvam/rate-limit";
import {
  buildGroundedDemoLesson,
  extractConceptsAndGaps,
  GeneratedStudyLessonSchema,
  splitNotesIntoChunks,
} from "@/lib/study-studio";
import { LanguageSchema, type Lesson } from "@/lib/types";

const GenerateSchema = z.object({
  title: z.string().trim().min(2).max(120),
  markdown: z.string().trim().min(10).max(15_000),
  language: LanguageSchema,
  requireLive: z.boolean().optional(),
});

export async function POST(request: Request) {
  const sessionKey = extractSessionKey(request);
  const authorized = isAuthorizedDemoRequest(request);
  const killSwitch = isKillSwitchActive();
  const liveReady = getSarvamConfigStatus().liveReady;
  let dedupeKey = "notes-gen-default";

  try {
    const body: unknown = await request.json();
    const parsed = GenerateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, mode: "demo", isLive: false, error: "Invalid lesson generation request." },
        { status: 400 }
      );
    }

    dedupeKey = `gen:${parsed.data.title.length}:${parsed.data.markdown.length}`;
    const gate = checkAndAcquireRequestSlot(sessionKey, "evaluate", dedupeKey);
    if (!gate.allowed) {
      return NextResponse.json(
        { ok: false, mode: "demo", isLive: false, error: `Request blocked (${gate.reason}).` },
        { status: 429 }
      );
    }

    try {
      if (parsed.data.requireLive && (killSwitch || !liveReady || !authorized)) {
        return NextResponse.json(
          { ok: false, mode: "demo", isLive: false, error: "Live Sarvam 105B generation requires demo authorization." },
          { status: killSwitch ? 503 : 403 }
        );
      }

      const chunks = splitNotesIntoChunks(parsed.data.markdown);
      const concepts = extractConceptsAndGaps(chunks);
      const apiKey = getSarvamApiKey();

      if (!killSwitch && liveReady && authorized && apiKey && tryConsumeGlobalLiveCall()) {
        try {
          const chatRes = await fetch(SARVAM_ENDPOINTS.chat, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "api-subscription-key": apiKey,
            },
            body: JSON.stringify({
              model: SARVAM_MODELS.chat,
              temperature: 0.2,
              max_tokens: 1500,
              messages: [
                {
                  role: "system",
                  content:
                    "Return ONLY valid JSON matching {title, summary, sections:[{heading, body, citation}], quizQuestions:[{prompt, options:[4 strings], correctIndex, explanation}], rubricCriteria:[{id, title, description}]}. Cite sections like '§1', '§2'. Ground every claim strictly in the provided notes.",
                },
                {
                  role: "user",
                  content: `Title: ${parsed.data.title}\nNotes:\n${chunks
                    .map((c) => `[${c.id}] ${c.heading}: ${c.text}`)
                    .join("\n")}`,
                },
              ],
            }),
            signal: request.signal,
          });
          if (chatRes.ok) {
            const chatJson = (await chatRes.json()) as {
              choices?: Array<{ message?: { content?: string } }>;
            };
            const content = chatJson.choices?.[0]?.message?.content ?? "";
            const structured = GeneratedStudyLessonSchema.safeParse(JSON.parse(content));
            if (structured.success) {
              const s = structured.data;
              const l = (t: string) => ({ en: t, hi: t, te: t });
              const customId = `custom-${Date.now().toString(36)}`;
              const rc = s.rubricCriteria;
              const toRubric = (item: (typeof rc)[number]) => ({
                id: item.id,
                title: l(item.title),
                description: l(item.description),
                conceptStems:
                  item.title
                    .toLowerCase()
                    .split(/\s+/)
                    .filter((w) => w.length >= 3).length > 0
                    ? item.title
                        .toLowerCase()
                        .split(/\s+/)
                        .filter((w) => w.length >= 3)
                    : ["concept"],
              });
              const liveLesson: Lesson = {
                id: customId,
                slug: customId,
                topic: "Custom Study Studio (Sarvam 105B)",
                title: l(s.title),
                summary: l(s.summary),
                estimatedMinutes: 6,
                sections: s.sections.map((sec, si) => ({
                  id: `${customId}-s${si + 1}`,
                  title: l(`${sec.heading} [Note ${sec.citation}]`),
                  body: l(sec.body),
                })),
                practicalExamples: [
                  {
                    id: `${customId}-ex1`,
                    title: l(`Key Reference from ${s.sections[0]?.citation ?? "§1"}`),
                    command: s.sections[0]?.heading ?? s.title,
                    explanation: l(s.summary),
                  },
                ],
                commonMistakes: [
                  {
                    id: `${customId}-m1`,
                    mistake: l("Skipping verification against the cited note sections."),
                    fix: l("Cross-check each concept with its [Note §N] source citation."),
                  },
                ],
                teachBackPrompt: l(
                  `Explain the key concepts from "${s.title}" in your own words.`
                ),
                rubric: [toRubric(rc[0]!), toRubric(rc[1]!), toRubric(rc[2]!)],
                quiz: {
                  id: `${customId}-quiz`,
                  questions: s.quizQuestions.map((q, i) => ({
                    id: `${customId}-q${i + 1}`,
                    prompt: l(q.prompt),
                    options: q.options.map((opt, oi) => ({ id: `o${oi + 1}`, text: l(opt) })),
                    correctOptionId: `o${q.correctIndex + 1}`,
                    explanation: l(q.explanation),
                  })),
                },
              };
              const valid = validateLesson(liveLesson);
              if (valid.valid && valid.lesson) {
                return NextResponse.json({
                  ok: true,
                  mode: "live",
                  isLive: true,
                  authorized,
                  lesson: valid.lesson,
                  message: "Personalized lesson generated with Sarvam 105B.",
                });
              }
            }
          }
        } catch {
          // Fall through cleanly to grounded demo lesson
        }
      }

      const demoLesson = buildGroundedDemoLesson(
        parsed.data.title,
        chunks,
        concepts
      );
      return NextResponse.json({
        ok: true,
        mode: "demo",
        isLive: false,
        authorized,
        lesson: demoLesson,
        message:
          "Generated grounded demo lesson directly from your notes (zero API credits used; Sarvam 105B live generation disabled).",
      });
    } finally {
      releaseRequestSlot(sessionKey, "evaluate", dedupeKey);
    }
  } catch {
    return NextResponse.json(
      { ok: false, mode: "demo", isLive: false, error: "Malformed lesson generation request." },
      { status: 400 }
    );
  }
}
