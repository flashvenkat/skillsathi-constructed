import { NextResponse } from "next/server";
import { z } from "zod";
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
import { identifyLanguageWithSarvam } from "@/lib/sarvam/text-tools";

const LidRequestSchema = z.object({
  text: z.string().trim().min(1).max(SARVAM_LIMITS.textLidMaxChars),
  requireLive: z.boolean().optional(),
});

export async function POST(request: Request) {
  const sessionKey = extractSessionKey(request);
  const authorized = isAuthorizedDemoRequest(request);
  const killSwitch = isKillSwitchActive();
  const liveReady = getSarvamConfigStatus().liveReady;
  let dedupeKey = "lid-default";

  try {
    const body: unknown = await request.json();
    const parsed = LidRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, mode: "demo", isLive: false, authorized, error: "Invalid language detection request." },
        { status: 400 }
      );
    }

    dedupeKey = `lid:${parsed.data.text.length}`;
    const gate = checkAndAcquireRequestSlot(sessionKey, "lid", dedupeKey);
    if (!gate.allowed) {
      return NextResponse.json(
        { ok: false, mode: "demo", isLive: false, authorized, error: `Request blocked (${gate.reason}).` },
        { status: 429 }
      );
    }

    try {
      if (parsed.data.requireLive && (killSwitch || !liveReady || !authorized)) {
        return NextResponse.json(
          { ok: false, mode: "demo", isLive: false, authorized, error: "Live Sarvam LID requires demo authorization." },
          { status: killSwitch ? 503 : 403 }
        );
      }

      const allowLive = !killSwitch && liveReady && authorized && tryConsumeGlobalLiveCall();
      const result = await identifyLanguageWithSarvam(parsed.data.text, {
        signal: request.signal,
        liveEnabledOverride: allowLive,
      });
      return NextResponse.json({ ...result, authorized });
    } finally {
      releaseRequestSlot(sessionKey, "lid", dedupeKey);
    }
  } catch {
    return NextResponse.json(
      { ok: false, mode: "demo", isLive: false, authorized, error: "Malformed LID request." },
      { status: 400 }
    );
  }
}
