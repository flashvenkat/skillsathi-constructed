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
import { translateWithSarvam } from "@/lib/sarvam/translate";

const TranslateRequestSchema = z.object({
  text: z.string().trim().min(1).max(SARVAM_LIMITS.translateMaxChars),
  sourceLanguage: PlatformLanguageSchema,
  targetLanguage: PlatformLanguageSchema,
  model: z.enum(["sarvam-translate:v1", "mayura:v1"]).optional(),
  maskCode: z.boolean().optional(),
  requireLive: z.boolean().optional(),
});

export async function POST(request: Request) {
  const sessionKey = extractSessionKey(request);
  const authorized = isAuthorizedDemoRequest(request);
  const killSwitch = isKillSwitchActive();
  const liveReady = getSarvamConfigStatus().liveReady;
  let dedupeKey = "translate-default";

  try {
    const body: unknown = await request.json();
    const parsed = TranslateRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, mode: "demo", isLive: false, authorized, error: "Invalid translation request." },
        { status: 400 }
      );
    }

    dedupeKey = `${parsed.data.sourceLanguage}:${parsed.data.targetLanguage}:${parsed.data.text.length}`;
    const gate = checkAndAcquireRequestSlot(sessionKey, "translate", dedupeKey);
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
            { ok: false, mode: "demo", isLive: false, authorized, error: "Live Sarvam Translate requires demo authorization." },
            { status: 403 }
          );
        }
      }

      const wantsLive =
        !killSwitch &&
        liveReady &&
        authorized &&
        parsed.data.sourceLanguage !== parsed.data.targetLanguage;
      const allowLive = wantsLive && tryConsumeGlobalLiveCall();
      if (parsed.data.requireLive && wantsLive && !allowLive) {
        return NextResponse.json(
          { ok: false, mode: "demo", isLive: false, authorized, error: "Global live demonstration call limit reached." },
          { status: 429 }
        );
      }

      const result = await translateWithSarvam(
        {
          text: parsed.data.text,
          sourceLanguage: parsed.data.sourceLanguage,
          targetLanguage: parsed.data.targetLanguage,
          model: parsed.data.model,
          maskCode: parsed.data.maskCode,
        },
        { signal: request.signal, liveEnabledOverride: allowLive }
      );

      return NextResponse.json(
        { ...result, authorized },
        { status: result.ok ? 200 : 400 }
      );
    } finally {
      releaseRequestSlot(sessionKey, "translate", dedupeKey);
    }
  } catch {
    return NextResponse.json(
      { ok: false, mode: "demo", isLive: false, authorized, error: "Malformed translation request." },
      { status: 400 }
    );
  }
}
