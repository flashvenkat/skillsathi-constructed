import { NextResponse } from "next/server";
import { z } from "zod";
import { getLessonById } from "@/lib/lessons";
import { validateLesson } from "@/lib/lessons/schema";
import { getSarvamConfigStatus, SARVAM_LIMITS } from "@/lib/sarvam/config";
import {
  isAuthorizedDemoRequest,
  isKillSwitchActive,
} from "@/lib/sarvam/demo-auth";
import { evaluateWithPrism } from "@/lib/sarvam/prism";
import {
  checkAndAcquireRequestSlot,
  extractSessionKey,
  releaseRequestSlot,
  tryConsumeGlobalLiveCall,
} from "@/lib/sarvam/rate-limit";
import { LanguageSchema } from "@/lib/types";

const PrismRequestSchema = z.object({
  lessonId: z.string().min(1).max(64),
  language: LanguageSchema,
  explanation: z.string().trim().min(1).max(SARVAM_LIMITS.evaluateMaxChars),
  requireLive: z.boolean().optional(),
  customLesson: z.unknown().optional(),
});

export async function POST(request: Request) {
  const sessionKey = extractSessionKey(request);
  const authorized = isAuthorizedDemoRequest(request);
  const killSwitch = isKillSwitchActive();
  const liveReady = getSarvamConfigStatus().liveReady;
  let dedupeKey = "prism-default";

  try {
    const body: unknown = await request.json();
    const parsed = PrismRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, mode: "demo", isLive: false, authorized, error: "Invalid Prism evaluation request." },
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
        { ok: false, mode: "demo", isLive: false, authorized, error: "Lesson not found." },
        { status: 404 }
      );
    }

    const isCustom = !getLessonById(parsed.data.lessonId);
    const wantsLive = !killSwitch && liveReady && authorized;

    if (!parsed.data.requireLive && !wantsLive) {
      const result = await evaluateWithPrism(
        lesson,
        parsed.data.language,
        parsed.data.explanation,
        { signal: request.signal, liveEnabledOverride: false }
      );
      return NextResponse.json({
        ok: true,
        evaluationTrust: isCustom ? "custom_untrusted" : "verified_builtin",
        ...result,
        authorized,
      });
    }

    dedupeKey = `${parsed.data.lessonId}:${parsed.data.explanation.length}`;
    const gate = checkAndAcquireRequestSlot(sessionKey, "prism", dedupeKey);
    if (!gate.allowed) {
      return NextResponse.json(
        { ok: false, mode: "demo", isLive: false, authorized, error: `Request blocked (${gate.reason}).` },
        { status: 429 }
      );
    }

    try {
      if (parsed.data.requireLive) {
        if (killSwitch) {
          return NextResponse.json(
            { ok: false, mode: "demo", isLive: false, authorized, error: "Emergency kill switch is active." },
            { status: 503 }
          );
        }
        if (!liveReady || !authorized) {
          return NextResponse.json(
            { ok: false, mode: "demo", isLive: false, authorized, error: "Live Sarvam Prism requires demo authorization." },
            { status: 403 }
          );
        }
      }

      const allowLive = wantsLive && tryConsumeGlobalLiveCall();
      if (parsed.data.requireLive && !allowLive) {
        return NextResponse.json(
          { ok: false, mode: "demo", isLive: false, authorized, error: "Global live demonstration call limit reached." },
          { status: 429 }
        );
      }

      const result = await evaluateWithPrism(
        lesson,
        parsed.data.language,
        parsed.data.explanation,
        { signal: request.signal, liveEnabledOverride: allowLive }
      );

      return NextResponse.json({
        ok: true,
        evaluationTrust: isCustom ? "custom_untrusted" : "verified_builtin",
        ...result,
        authorized,
      });
    } finally {
      releaseRequestSlot(sessionKey, "prism", dedupeKey);
    }
  } catch {
    return NextResponse.json(
      { ok: false, mode: "demo", isLive: false, authorized, error: "Malformed Prism request." },
      { status: 400 }
    );
  }
}
