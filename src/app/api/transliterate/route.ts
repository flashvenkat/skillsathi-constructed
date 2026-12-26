import { NextResponse } from "next/server";
import { z } from "zod";
import { PlatformLanguageSchema } from "@/lib/languages";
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
import { transliterateWithSarvam } from "@/lib/sarvam/text-tools";

const TransliterateRequestSchema = z.object({
  text: z.string().trim().min(1).max(SARVAM_LIMITS.transliterateMaxChars),
  sourceLanguage: PlatformLanguageSchema,
  targetLanguage: PlatformLanguageSchema,
  requireLive: z.boolean().optional(),
});

export async function POST(request: Request) {
  const sessionKey = extractSessionKey(request);
  const authorized = isAuthorizedDemoRequest(request);
  const killSwitch = isKillSwitchActive();
  const liveReady = getSarvamConfigStatus().liveReady;
  let dedupeKey = "translit-default";

  try {
    const body: unknown = await request.json();
    const parsed = TransliterateRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, mode: "demo", isLive: false, authorized, error: "Invalid transliteration request." },
        { status: 400 }
      );
    }

    dedupeKey = `${parsed.data.sourceLanguage}:${parsed.data.targetLanguage}:${parsed.data.text.length}`;
    const gate = checkAndAcquireRequestSlot(sessionKey, "transliterate", dedupeKey);
    if (!gate.allowed) {
      return NextResponse.json(
        { ok: false, mode: "demo", isLive: false, authorized, error: `Request blocked (${gate.reason}).` },
        { status: 429 }
      );
    }

    try {
      if (parsed.data.requireLive && (killSwitch || !liveReady || !authorized)) {
        return NextResponse.json(
          { ok: false, mode: "demo", isLive: false, authorized, error: "Live Sarvam Transliteration requires demo authorization." },
          { status: killSwitch ? 503 : 403 }
        );
      }

      const allowLive = !killSwitch && liveReady && authorized && tryConsumeGlobalLiveCall();
      const result = await transliterateWithSarvam(
        {
          text: parsed.data.text,
          sourceLanguage: parsed.data.sourceLanguage,
          targetLanguage: parsed.data.targetLanguage,
        },
        { signal: request.signal, liveEnabledOverride: allowLive }
      );
      return NextResponse.json(
        { ...result, authorized },
        { status: result.ok ? 200 : 400 }
      );
    } finally {
      releaseRequestSlot(sessionKey, "transliterate", dedupeKey);
    }
  } catch {
    return NextResponse.json(
      { ok: false, mode: "demo", isLive: false, authorized, error: "Malformed transliteration request." },
      { status: 400 }
    );
  }
}
