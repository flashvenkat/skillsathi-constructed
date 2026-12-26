import { NextResponse } from "next/server";
import { z } from "zod";
import { getLessonById } from "@/lib/lessons";
import { validateLesson } from "@/lib/lessons/schema";
import { evaluateWithSarvam } from "@/lib/sarvam/adapters";
import { getSarvamConfigStatus, SARVAM_LIMITS } from "@/lib/sarvam/config";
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
import { LanguageSchema } from "@/lib/types";

const EvaluateRequestSchema = z.object({
  lessonId: z.string().min(1).max(100),
  language: LanguageSchema,
  explanation: z
    .string()
    .trim()
    .min(1)
    .max(SARVAM_LIMITS.evaluateMaxChars),
  requireLive: z.boolean().optional(),
  customLesson: z.unknown().optional(),
});

export async function POST(request: Request) {
  const authorized = isAuthorizedDemoRequest(request);
  const killSwitch = isKillSwitchActive();
  const liveReady = getSarvamConfigStatus().liveReady;

  try {
    const body: unknown = await request.json();
    const parsed = EvaluateRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          mode: "demo",
          isLive: false,
          authorized,
          error: `Invalid evaluation payload. Provide lessonId, language, and a 1-${SARVAM_LIMITS.evaluateMaxChars} character explanation.`,
        },
        { status: 400 }
      );
    }

    let lesson = getLessonById(parsed.data.lessonId);
    if (!lesson && parsed.data.lessonId.startsWith("custom-") && parsed.data.customLesson) {
      const checked = validateLesson(parsed.data.customLesson);
      if (checked.valid && checked.lesson) {
        lesson = checked.lesson;
      }
    }
    if (!lesson) {
      return NextResponse.json(
        {
          ok: false,
          mode: "demo",
          isLive: false,
          authorized,
          error: "Lesson not found.",
        },
        { status: 404 }
      );
    }

    const sessionKey = extractSessionKey(request);
    const dedupeKey = `${parsed.data.lessonId}:${parsed.data.language}:${parsed.data.explanation.length}`;
    const gate = checkAndAcquireRequestSlot(sessionKey, "evaluate", dedupeKey);
    if (!gate.allowed) {
      return NextResponse.json(
        {
          ok: false,
          mode: "demo",
          isLive: false,
          authorized,
          error: `Rate limit or duplicate request (${gate.reason}). Please wait a moment.`,
        },
        { status: 429 }
      );
    }

    try {
      if (parsed.data.requireLive && !authorized) {
        return NextResponse.json(
          {
            ok: false,
            mode: "demo",
            isLive: false,
            authorized: false,
            error: "Live Sarvam evaluation requires demo authorization.",
          },
          { status: 403 }
        );
      }

      const canCallLive =
        liveReady && !killSwitch && authorized && tryConsumeGlobalLiveCall();

      if (parsed.data.requireLive && !canCallLive) {
        return NextResponse.json(
          {
            ok: false,
            mode: "demo",
            isLive: false,
            authorized,
            error: killSwitch
              ? "Emergency kill switch is active."
              : "Live evaluation budget exhausted or disabled.",
          },
          { status: killSwitch ? 503 : 429 }
        );
      }

      const isCustom = !getLessonById(parsed.data.lessonId);
      const evaluation = await evaluateWithSarvam(
        lesson,
        parsed.data.language,
        parsed.data.explanation,
        { signal: request.signal, liveEnabledOverride: canCallLive }
      );

      return NextResponse.json({
        ok: true,
        authorized,
        evaluationTrust: isCustom ? "custom_untrusted" : "verified_builtin",
        ...evaluation,
      });
    } finally {
      releaseRequestSlot(sessionKey, "evaluate", dedupeKey);
    }
  } catch {
    return NextResponse.json(
      {
        ok: false,
        mode: "demo",
        isLive: false,
        authorized,
        error: "Malformed JSON request body.",
      },
      { status: 400 }
    );
  }
}
