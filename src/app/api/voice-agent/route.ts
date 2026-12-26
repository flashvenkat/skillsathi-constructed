import { NextResponse } from "next/server";
import { z } from "zod";
import { PlatformLanguageSchema } from "@/lib/languages";
import { isKillSwitchActive } from "@/lib/sarvam/demo-auth";
import { isAuthorizedDemoRequest } from "@/lib/sarvam/demo-auth";
import {
  checkAndAcquireRequestSlot,
  extractSessionKey,
  releaseRequestSlot,
  tryConsumeGlobalLiveCall,
} from "@/lib/sarvam/rate-limit";
import {
  createVivaSessionBlueprint,
  fetchSamvaadSignedSessionUrl,
  getVoiceAgentEnvStatus,
  respondVivaTurnDemo,
} from "@/lib/sarvam/voice-agents";

const VoiceAgentRequestSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("start"),
    lessonId: z.string().min(1).max(100),
    language: PlatformLanguageSchema,
    maxDurationSeconds: z.number().int().min(30).max(180).optional(),
    requireLive: z.boolean().optional(),
  }),
  z.object({
    action: z.literal("signed-session"),
    maxDurationSeconds: z.number().int().min(30).max(60).optional(),
  }),
  z.object({
    action: z.literal("turn"),
    lessonId: z.string().min(1).max(100),
    language: PlatformLanguageSchema,
    turnIndex: z.number().int().min(0).max(20),
    learnerText: z.string().trim().min(1).max(1500),
  }),
]);

export async function POST(request: Request) {
  const authorized = isAuthorizedDemoRequest(request);
  const killSwitch = isKillSwitchActive();
  const sessionKey = extractSessionKey(request);
  const dedupeKey = "voice-agent-turn";

  try {
    const parsed = VoiceAgentRequestSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: "Invalid Voice Agent request payload." },
        { status: 400 }
      );
    }

    if (parsed.data.action === "signed-session") {
      if (killSwitch) {
        return NextResponse.json(
          { ok: false, error: "Emergency kill switch is active." },
          { status: 503 }
        );
      }
      if (!authorized || process.env.SARVAM_LIVE_ENABLED !== "true") {
        return NextResponse.json(
          {
            ok: false,
            error: "Live Samvaad voice session requires protected demo authorization and live mode.",
          },
          { status: 403 }
        );
      }
      if (!tryConsumeGlobalLiveCall()) {
        return NextResponse.json(
          { ok: false, error: "Global live call budget exhausted." },
          { status: 429 }
        );
      }
      const gateLive = checkAndAcquireRequestSlot(sessionKey, "voice_agent", "signed-session");
      if (!gateLive.allowed) {
        return NextResponse.json(
          { ok: false, error: `Blocked (${gateLive.reason}).` },
          { status: 429 }
        );
      }
      try {
        const rawVer = process.env.SARVAM_VOICE_AGENT_VERSION?.trim();
        const parsedVer = rawVer && /^\d+$/.test(rawVer) ? Number(rawVer) : undefined;
        const session = await fetchSamvaadSignedSessionUrl({
          maxDurationSeconds: parsed.data.maxDurationSeconds ?? 60,
          version: parsedVer && parsedVer >= 1 ? parsedVer : undefined,
          signal: request.signal,
        });
        return NextResponse.json(
          { ...session, authorized },
          { status: session.ok ? 200 : 502 }
        );
      } finally {
        releaseRequestSlot(sessionKey, "voice_agent", "signed-session");
      }
    }

    if (parsed.data.action === "turn" || !parsed.data.requireLive) {
      if (parsed.data.action === "start") {
        const blueprint = createVivaSessionBlueprint(
          parsed.data.lessonId,
          parsed.data.language,
          parsed.data.maxDurationSeconds ?? 120
        );
        return NextResponse.json({
          ok: true,
          authorized,
          isLive: false,
          blueprint,
          message:
            blueprint.mode === "live_proxy_configured"
              ? "Samvaad server configuration detected (live WebSocket proxy ready when approved)."
              : "Demo Viva Practice Simulator active (zero API credits; live Samvaad credentials not configured).",
        });
      }

      const reply = respondVivaTurnDemo(
        parsed.data.lessonId,
        parsed.data.learnerText,
        parsed.data.turnIndex
      );
      return NextResponse.json({ ok: true, authorized, ...reply });
    }

    const gate = checkAndAcquireRequestSlot(sessionKey, "voice_agent", dedupeKey);
    if (!gate.allowed) {
      return NextResponse.json(
        { ok: false, error: `Blocked (${gate.reason}).` },
        { status: 429 }
      );
    }

    try {
      const env = getVoiceAgentEnvStatus();
      if (parsed.data.requireLive && killSwitch) {
        return NextResponse.json(
          { ok: false, error: "Emergency kill switch is active." },
          { status: 503 }
        );
      }
      if (parsed.data.requireLive && (!authorized || !env.appConfigured)) {
        return NextResponse.json(
          {
            ok: false,
            error: "Live Samvaad Voice Agent requires server-side agent credentials and demo authorization.",
          },
          { status: 403 }
        );
      }

      const blueprint = createVivaSessionBlueprint(
        parsed.data.lessonId,
        parsed.data.language,
        parsed.data.maxDurationSeconds ?? 120
      );

      return NextResponse.json({
        ok: true,
        authorized,
        isLive: false,
        blueprint,
        message:
          blueprint.mode === "live_proxy_configured"
            ? "Samvaad server configuration detected (live WebSocket proxy ready when approved)."
            : "Demo Viva Practice Simulator active (zero API credits; live Samvaad credentials not configured).",
      });
    } finally {
      releaseRequestSlot(sessionKey, "voice_agent", dedupeKey);
    }
  } catch {
    return NextResponse.json(
      { ok: false, error: "Malformed Voice Agent request." },
      { status: 400 }
    );
  }
}
