import { NextResponse } from "next/server";
import { getSarvamConfigStatus } from "@/lib/sarvam/config";
import {
  isAuthorizedDemoRequest,
  isKillSwitchActive,
} from "@/lib/sarvam/demo-auth";
import {
  CreateDubbingJobInputSchema,
  createDubbingJobWithSarvam,
} from "@/lib/sarvam/dubbing";
import {
  checkAndAcquireRequestSlot,
  extractSessionKey,
  releaseRequestSlot,
  tryConsumeGlobalLiveCall,
} from "@/lib/sarvam/rate-limit";

export async function POST(request: Request) {
  const authorized = isAuthorizedDemoRequest(request);
  const killSwitch = isKillSwitchActive();
  const liveReady = getSarvamConfigStatus().liveReady;
  const sessionKey = extractSessionKey(request);
  const dedupeKey = "dubbing-plan";

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const requireLive = body?.requireLive === true;
    const parsed = CreateDubbingJobInputSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: "Invalid dubbing job configuration." },
        { status: 400 }
      );
    }

    if (!requireLive) {
      const result = await createDubbingJobWithSarvam(parsed.data, {
        signal: request.signal,
        liveEnabledOverride: false,
      });
      return NextResponse.json({ ...result, authorized }, { status: 200 });
    }

    const gate = checkAndAcquireRequestSlot(sessionKey, "dubbing", dedupeKey);
    if (!gate.allowed) {
      return NextResponse.json(
        { ok: false, error: `Blocked (${gate.reason}).` },
        { status: 429 }
      );
    }

    try {
      if (requireLive && killSwitch) {
        return NextResponse.json(
          { ok: false, error: "Emergency kill switch is active." },
          { status: 503 }
        );
      }
      if (requireLive && (!authorized || !liveReady)) {
        return NextResponse.json(
          { ok: false, error: "Live Content Studio Dubbing requires protected demo authorization." },
          { status: 403 }
        );
      }

      const canLive = requireLive && !killSwitch && authorized && liveReady && tryConsumeGlobalLiveCall();
      if (requireLive && !canLive) {
        return NextResponse.json(
          { ok: false, error: "Live call budget exhausted." },
          { status: 429 }
        );
      }

      const result = await createDubbingJobWithSarvam(parsed.data, {
        signal: request.signal,
        liveEnabledOverride: canLive,
      });

      return NextResponse.json(
        { ...result, authorized },
        { status: result.ok ? 200 : 502 }
      );
    } finally {
      releaseRequestSlot(sessionKey, "dubbing", dedupeKey);
    }
  } catch {
    return NextResponse.json(
      { ok: false, error: "Malformed dubbing request." },
      { status: 400 }
    );
  }
}
