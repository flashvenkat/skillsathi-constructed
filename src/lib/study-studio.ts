import { z } from "zod";
import { LESSONS } from "@/lib/lessons";
import { validateLesson } from "@/lib/lessons/schema";
import type { Lesson, LocalizedText } from "@/lib/types";

/**
 * Pure-TS Study Studio engine:
 * Splits uploaded/parsed notes into cited sections ([Note §1], [Note §2]...),
 * extracts key concepts, detects knowledge gaps against built-in skills, and
 * generates a schema-valid Lesson (with 5 quiz questions & 3-part rubric)
 * grounded directly in the source material.
 */

export interface NoteChunk {
  id: string; // "§1", "§2", ...
  heading: string;
  text: string;
}

export interface ExtractedConcept {
  id: string;
  term: string;
  sourceChunkId: string;
  excerpt: string;
  matchedLessonId: string | null;
  similarityScore: number;
  status: "covered" | "gap";
}

export const GeneratedStudyLessonSchema = z.object({
  title: z.string().min(3).max(120),
  summary: z.string().min(10).max(500),
  sections: z
    .array(
      z.object({
        heading: z.string().min(2).max(120),
        body: z.string().min(10).max(1000),
        citation: z.string().min(1).max(32),
      })
    )
    .min(1)
    .max(5),
  quizQuestions: z
    .array(
      z.object({
        prompt: z.string().min(5).max(300),
        options: z.array(z.string().min(1).max(180)).length(4),
        correctIndex: z.number().int().min(0).max(3),
        explanation: z.string().min(5).max(300),
      })
    )
    .length(5),
  rubricCriteria: z
    .array(
      z.object({
        id: z.string().min(2).max(40),
        title: z.string().min(3).max(120),
        description: z.string().min(5).max(240),
      })
    )
    .length(3),
});

export function splitNotesIntoChunks(markdown: string, maxChunks = 6): NoteChunk[] {
  const cleaned = markdown.replace(/\r\n/g, "\n").trim();
  if (!cleaned) return [];

  const blocks = cleaned
    .split(/\n(?=#{1,3}\s)|\n{2,}/)
    .map((b) => b.trim())
    .filter((b) => b.length > 0);

  const chunks: NoteChunk[] = [];
  for (const block of blocks) {
    if (chunks.length >= maxChunks) break;
    const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
    const first = lines[0] ?? "";
    const isHeading = first.startsWith("#");
    const heading = isHeading
      ? first.replace(/^#{1,3}\s*/, "").slice(0, 80)
      : `Note Section ${chunks.length + 1}`;
    const body = (isHeading ? lines.slice(1).join(" ") : lines.join(" "))
      .replace(/\s+/g, " ")
      .trim();
    if (!body && !isHeading) continue;
    chunks.push({
      id: `§${chunks.length + 1}`,
      heading,
      text: body || heading,
    });
  }
  return chunks;
}

const STOP_WORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from", "are", "was", "were",
  "have", "has", "not", "but", "you", "your", "can", "will", "into", "when",
  "use", "using", "used", "only", "also", "more", "should", "must", "always",
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9_.\u0900-\u0D7F]+/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
}

export function lexicalSimilarity(a: string, b: string): number {
  const setA = new Set(tokenize(a));
  const setB = new Set(tokenize(b));
  if (setA.size === 0 || setB.size === 0) return 0;
  let overlap = 0;
  for (const tok of setA) {
    if (setB.has(tok)) overlap += 1;
  }
  return overlap / Math.sqrt(setA.size * setB.size);
}

function truncateClean(text: string, maxLen = 140): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= maxLen) return clean;
  const slice = clean.slice(0, maxLen);
  const lastSpace = slice.lastIndexOf(" ");
  return `${(lastSpace > 40 ? slice.slice(0, lastSpace) : slice).trimEnd()}…`;
}

export function extractConceptsAndGaps(chunks: readonly NoteChunk[]): ExtractedConcept[] {
  const concepts: ExtractedConcept[] = [];
  const seen = new Set<string>();

  for (const chunk of chunks) {
    const codeTerms = chunk.text
      .split("`")
      .filter((_, idx) => idx % 2 === 1)
      .map((t) => t.trim())
      .filter((t) => t.length >= 2 && t.length <= 40);
    const candidates = [
      ...codeTerms,
      chunk.heading.replace(/^Note Section \d+$/, "").trim(),
    ].filter(Boolean);

    for (const raw of candidates) {
      const key = raw.toLowerCase();
      if (seen.has(key) || concepts.length >= 8) continue;
      seen.add(key);

      let bestLessonId: string | null = null;
      let bestScore = 0;
      for (const lesson of LESSONS) {
        const refText = `${lesson.title.en} ${lesson.summary.en} ${lesson.sections
          .map((s) => `${s.title.en} ${s.body.en}`)
          .join(" ")}`;
        const score = lexicalSimilarity(`${raw} ${chunk.text}`, refText);
        if (score > bestScore) {
          bestScore = score;
          bestLessonId = lesson.id;
        }
      }

      const rounded = Number(bestScore.toFixed(3));
      concepts.push({
        id: `concept-${concepts.length + 1}`,
        term: raw,
        sourceChunkId: chunk.id,
        excerpt: truncateClean(chunk.text, 140),
        matchedLessonId: rounded >= 0.14 ? bestLessonId : null,
        similarityScore: rounded,
        status: rounded >= 0.18 ? "covered" : "gap",
      });
    }
  }

  // Fallback if notes contain no backticked terms or clear headings
  if (concepts.length === 0 && chunks[0]) {
    const tokens = Array.from(new Set(tokenize(chunks[0].text))).slice(0, 4);
    tokens.forEach((tok, idx) => {
      concepts.push({
        id: `concept-${idx + 1}`,
        term: tok,
        sourceChunkId: chunks[0]!.id,
        excerpt: truncateClean(chunks[0]!.text, 140),
        matchedLessonId: null,
        similarityScore: 0,
        status: "gap",
      });
    });
  }

  return concepts;
}

function l(text: string): LocalizedText {
  return { en: text, hi: text, te: text };
}

export function buildGroundedDemoLesson(
  title: string,
  chunks: readonly NoteChunk[],
  concepts: readonly ExtractedConcept[]
): Lesson {
  const safeTitle = title.trim().slice(0, 90) || "Custom Study Notes Lesson";
  const safeId = `custom-${safeTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 32) || "notes"}`;

  const topConcepts = concepts.slice(0, 3);
  const c0 = topConcepts[0]?.term ?? chunks[0]?.heading ?? "core concept";
  const c1 = topConcepts[1]?.term ?? chunks[1]?.heading ?? "key rule";
  const c2 = topConcepts[2]?.term ?? chunks[2]?.heading ?? "safe practice";
  const cite0 = chunks[0]?.id ?? "§1";
  const cite1 = chunks[1]?.id ?? cite0;

  const sections = chunks.slice(0, 4).map((chunk, idx) => ({
    id: `${safeId}-s${idx + 1}`,
    title: l(`${chunk.heading} [Note ${chunk.id}]`),
    body: l(`${chunk.text} (Source: uploaded note ${chunk.id})`),
    codeExample: chunk.text.match(/`([^`]+)`/)?.[1]
      ? `Example from ${chunk.id}: ${chunk.text.match(/`([^`]+)`/)?.[1]}`
      : undefined,
  }));

  const fallbackQuestions = [
    {
      prompt: `Which concept appears in your uploaded note ${cite0}?`,
      correct: c0,
      wrong: ["Unrelated graphics shader", "Legacy printer driver", "Random network noise"],
      explanation: `Your uploaded note (${cite0}) explicitly highlights "${c0}".`,
    },
    {
      prompt: `Why does SkillSathi cite [Note ${cite0}] alongside generated summaries?`,
      correct: "To ground every explanation in your original study material",
      wrong: [
        "To hide missing source notes",
        "To execute arbitrary shell commands",
        "To skip checking quiz answers",
      ],
      explanation: "Source citations let learners verify claims directly against uploaded notes.",
    },
    {
      prompt: `Which secondary concept or rule should you review with "${c0}"?`,
      correct: c1,
      wrong: ["Disable all validation", "Hardcode secrets in Git", "Ignore error handling"],
      explanation: `Reviewing "${c1}" (cited in ${cite1}) strengthens conceptual mastery alongside "${c0}".`,
    },
    {
      prompt: "What happens if a concept from your notes scores below 50 or misses a quiz question?",
      correct: "SkillSathi schedules an immediate review (0-day relearn band)",
      wrong: [
        "It marks the topic permanently mastered",
        "It deletes your study notes from the server",
        "It skips straight to a 30-day interval",
      ],
      explanation: "Our deterministic scheduler puts missed concepts into immediate relearning.",
    },
    {
      prompt: `Which principle helps prevent mistakes around "${c2}"?`,
      correct: "Verify the rule using concrete examples and explain it in your own words",
      wrong: [
        "Memorize answers without reading explanations",
        "Copy commands blindly without checking safety",
        "Rely solely on raw unvalidated LLM scores",
      ],
      explanation: "Teach-back plus deterministic checks reinforce durable conceptual understanding.",
    },
  ];

  const lesson: Lesson = {
    id: safeId,
    slug: safeId,
    topic: "Custom Study Studio (Demo Grounded)",
    title: l(safeTitle),
    summary: l(
      `Grounded micro-lesson synthesized from ${chunks.length} uploaded note section(s): covers ${c0}, ${c1}, and ${c2}.`
    ),
    estimatedMinutes: Math.max(4, Math.min(12, chunks.length * 2)),
    sections:
      sections.length > 0
        ? sections
        : [
            {
              id: `${safeId}-s1`,
              title: l(`Study Material [Note ${cite0}]`),
              body: l("Uploaded notes were empty; review the built-in sample notes."),
            },
          ],
    practicalExamples: [
      {
        id: `${safeId}-ex1`,
        title: l(`Source Excerpt [Note ${cite0}]`),
        command: chunks[0]?.text.match(/`([^`]+)`/)?.[1] ?? safeTitle,
        explanation: l(
          `Direct excerpt from ${cite0} so you can practice explaining "${c0}" in your own words.`
        ),
      },
    ],
    commonMistakes: [
      {
        id: `${safeId}-m1`,
        mistake: l(`Memorizing "${c0}" without checking [Note ${cite0}] context`),
        fix: l("Relate every term back to the cited note excerpt and explain why it matters."),
      },
    ],
    teachBackPrompt: l(
      `In your own words (any Indian language, English, or mixed), explain "${c0}", "${c1}", and "${c2}" from your notes.`
    ),
    rubric: [
      {
        id: "studio-c1",
        title: l(`Explains ${c0}`),
        description: l(`Accurately describes ${c0} using note ${cite0}.`),
        conceptStems: tokenize(c0).length > 0 ? tokenize(c0) : ["concept"],
      },
      {
        id: "studio-c2",
        title: l(`Explains ${c1}`),
        description: l(`Connects ${c1} to practical application.`),
        conceptStems: tokenize(c1).length > 0 ? tokenize(c1) : ["rule"],
      },
      {
        id: "studio-c3",
        title: l(`Applies ${c2} safely`),
        description: l(`Highlights why ${c2} prevents errors or risk.`),
        conceptStems: tokenize(c2).length > 0 ? tokenize(c2) : ["safe"],
      },
    ],
    quiz: {
      id: `${safeId}-quiz`,
      questions: fallbackQuestions.map((q, qIdx) => {
        const opts = [q.correct, ...q.wrong];
        // Deterministic rotation so correct option isn't always index 0
        const rotate = qIdx % 4;
        const rotated = opts.map((_, i) => opts[(i + 4 - rotate) % 4]!);
        return {
          id: `${safeId}-q${qIdx + 1}`,
          prompt: l(q.prompt),
          options: rotated.map((text, oIdx) => ({
            id: `o${oIdx + 1}`,
            text: l(text),
          })),
          correctOptionId: `o${rotate + 1}`,
          explanation: l(q.explanation),
        };
      }),
    },
  };

  const checked = validateLesson(lesson);
  if (!checked.valid || !checked.lesson) {
    throw new Error(`Generated lesson failed schema validation: ${checked.errors.join("; ")}`);
  }
  return checked.lesson;
}
