import { NextResponse } from "next/server";
import { z } from "zod";
import { synthesizeWithSarvam } from "@/lib/sarvam/adapters";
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

const TtsRequestSchema = z.object({
  language: LanguageSchema,
  text: z.string().trim().min(1).max(SARVAM_LIMITS.ttsMaxChars),
  variant: z.enum(["flash", "expressive"]).optional(),
  requireLive: z.boolean().optional(),
});

export async function POST(request: Request) {
  const authorized = isAuthorizedDemoRequest(request);
  const killSwitch = isKillSwitchActive();
  const liveReady = getSarvamConfigStatus().liveReady;

  try {
    const body: unknown = await request.json();
    const parsed = TtsRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          mode: "demo",
          isLive: false,
          authorized,
          error: `Invalid TTS payload. Provide language and text (1-${SARVAM_LIMITS.ttsMaxChars} chars).`,
        },
        { status: 400 }
      );
    }

    const sessionKey = extractSessionKey(request);
    const dedupeKey = `${parsed.data.language}:${parsed.data.text.slice(0, 32)}`;
    const gate = checkAndAcquireRequestSlot(sessionKey, "tts", dedupeKey);
    if (!gate.allowed) {
      return NextResponse.json(
        {
          ok: false,
          mode: "demo",
          isLive: false,
          authorized,
          audioBase64: null,
          error: `Rate limit or duplicate request (${gate.reason}).`,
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
            audioBase64: null,
            error: "Live Sarvam TTS requires demo authorization.",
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
            audioBase64: null,
            error: killSwitch
              ? "Emergency kill switch is active."
              : "Live TTS budget exhausted or disabled.",
          },
          { status: killSwitch ? 503 : 429 }
        );
      }

      const result = await synthesizeWithSarvam(
        {
          language: parsed.data.language,
          text: parsed.data.text,
          variant: parsed.data.variant,
        },
        { signal: request.signal, liveEnabledOverride: canCallLive }
      );

      return NextResponse.json({
        ...result,
        authorized,
        ...(liveReady && !authorized && !killSwitch
          ? {
              message:
                "Demo mode active for public visitors. Sign in with a demo access code to use live Sarvam TTS.",
            }
          : {}),
      });
    } finally {
      releaseRequestSlot(sessionKey, "tts", dedupeKey);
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
