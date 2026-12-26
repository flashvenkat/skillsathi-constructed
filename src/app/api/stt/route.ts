import { NextResponse } from "next/server";
import { z } from "zod";
import { transcribeWithSarvam } from "@/lib/sarvam/adapters";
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

const SttJsonSchema = z.object({
  language: LanguageSchema,
  durationSeconds: z
    .number()
    .finite()
    .positive()
    .max(SARVAM_LIMITS.sttMaxDurationSeconds)
    .optional(),
  hasAudio: z.boolean().optional(),
});

export async function POST(request: Request) {
  const sessionKey = extractSessionKey(request);
  const contentType = request.headers.get("content-type") ?? "";
  const authorized = isAuthorizedDemoRequest(request);
  const killSwitch = isKillSwitchActive();
  const liveReady = getSarvamConfigStatus().liveReady;
  let dedupeKey = "stt-default";

  try {
    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const rawLang = formData.get("language");
      const langParsed = LanguageSchema.safeParse(rawLang);
      if (!langParsed.success) {
        return NextResponse.json(
          { ok: false, mode: "demo", isLive: false, authorized, error: "Invalid language." },
          { status: 400 }
        );
      }

      const file = formData.get("file");
      const rawDuration = formData.get("durationSeconds");
      const durationSeconds =
        typeof rawDuration === "string" && rawDuration.trim() !== ""
          ? Number(rawDuration)
          : undefined;

      const audioBytes =
        file instanceof File ? new Uint8Array(await file.arrayBuffer()) : undefined;

      dedupeKey = `${langParsed.data}:${audioBytes?.byteLength ?? 0}`;
      const gate = checkAndAcquireRequestSlot(sessionKey, "stt", dedupeKey);
      if (!gate.allowed) {
        return NextResponse.json(
          {
            ok: false,
            mode: "demo",
            isLive: false,
            authorized,
            transcript: null,
            error: `Request blocked (${gate.reason}). Please wait or use typed input.`,
          },
          { status: 429 }
        );
      }

      try {
        if (killSwitch) {
          return NextResponse.json(
            {
              ok: false,
              mode: "demo",
              isLive: false,
              authorized,
              transcript: null,
              error: "Emergency kill switch is active. Please use typed input.",
            },
            { status: 503 }
          );
        }

        if (liveReady && !authorized) {
          return NextResponse.json(
            {
              ok: false,
              mode: "demo",
              isLive: false,
              authorized: false,
              transcript: null,
              error: "Live Sarvam STT requires demo authorization. Please sign in or use typed input.",
            },
            { status: 403 }
          );
        }

        const allowLive = liveReady && authorized && tryConsumeGlobalLiveCall();
        if (liveReady && authorized && !allowLive) {
          return NextResponse.json(
            {
              ok: false,
              mode: "demo",
              isLive: false,
              authorized,
              transcript: null,
              error: "Global live demonstration call limit reached. Please use typed input.",
            },
            { status: 429 }
          );
        }

        const result = await transcribeWithSarvam(
          {
            language: langParsed.data,
            audioBytes,
            mimeType: file instanceof File ? file.type : undefined,
            durationSeconds:
              durationSeconds !== undefined && Number.isFinite(durationSeconds)
                ? durationSeconds
                : undefined,
          },
          { signal: request.signal, liveEnabledOverride: allowLive }
        );

        return NextResponse.json(
          { ...result, authorized },
          { status: result.ok ? 200 : result.mode === "demo" ? 501 : 400 }
        );
      } finally {
        releaseRequestSlot(sessionKey, "stt", dedupeKey);
      }
    }

    const body: unknown = await request.json();
    const parsed = SttJsonSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          mode: "demo",
          isLive: false,
          authorized,
          error: "Invalid STT request payload.",
        },
        { status: 400 }
      );
    }

    dedupeKey = `${parsed.data.language}:json`;
    const gate = checkAndAcquireRequestSlot(sessionKey, "stt", dedupeKey);
    if (!gate.allowed) {
      return NextResponse.json(
        {
          ok: false,
          mode: "demo",
          isLive: false,
          authorized,
          transcript: null,
          error: `Request blocked (${gate.reason}).`,
        },
        { status: 429 }
      );
    }

    try {
      if (liveReady && !authorized) {
        return NextResponse.json(
          {
            ok: false,
            mode: "demo",
            isLive: false,
            authorized: false,
            transcript: null,
            error: "Live Sarvam STT requires demo authorization.",
          },
          { status: 403 }
        );
      }

      const result = await transcribeWithSarvam(
        {
          language: parsed.data.language,
          durationSeconds: parsed.data.durationSeconds,
        },
        { signal: request.signal, liveEnabledOverride: false }
      );
      return NextResponse.json({ ...result, authorized }, { status: 501 });
    } finally {
      releaseRequestSlot(sessionKey, "stt", dedupeKey);
    }
  } catch {
    return NextResponse.json(
      {
        ok: false,
        mode: "demo",
        isLive: false,
        authorized,
        error: "Malformed STT request.",
      },
      { status: 400 }
    );
  }
}
