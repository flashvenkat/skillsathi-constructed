/**
 * Controlled 3-request live Sarvam smoke-test runner using the exact production adapters.
 * Safety guard: refuses to run unless SARVAM_LIVE_ENABLED=true, SARVAM_API_KEY is set,
 * AND `--confirm-live` is explicitly passed on the command line.
 * Executes at most 3 requests (1 STT, 1 TTS, 1 AI Evaluation) with zero automatic retries.
 * Never logs API keys.
 */

import fs from "node:fs";
import path from "node:path";
import { linuxPermissions01 } from "../src/lib/lessons/linux-permissions-01";
import {
  evaluateWithSarvam,
  synthesizeWithSarvam,
  transcribeWithSarvam,
} from "../src/lib/sarvam/adapters";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx <= 0) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim();
    if (key === "SARVAM_API_KEY" || key === "SARVAM_LIVE_ENABLED") {
      process.env[key] = val;
    }
  }
}

function loadSttSample(): Uint8Array {
  const samplePath = process.env.SMOKE_STT_WAV?.trim();
  if (samplePath && fs.existsSync(samplePath)) {
    return new Uint8Array(fs.readFileSync(samplePath));
  }
  throw new Error("SMOKE_STT_WAV path is required for spoken-word STT verification.");
}

async function main() {
  loadEnvLocal();

  const confirmed = process.argv.includes("--confirm-live");
  const liveEnabled = process.env.SARVAM_LIVE_ENABLED === "true";
  const apiKey = process.env.SARVAM_API_KEY?.trim() ?? "";

  if (!confirmed || !liveEnabled || !apiKey) {
    console.error(
      "Refusing to run live smoke test. Requires SARVAM_LIVE_ENABLED=true, non-empty SARVAM_API_KEY in .env.local, and --confirm-live flag."
    );
    process.exit(1);
  }

  const sttAudio = loadSttSample();

  // 1. STT (1 request via production adapter, no retries)
  const stt = await transcribeWithSarvam({
    language: "en",
    audioBytes: sttAudio,
    mimeType: "audio/wav",
    durationSeconds: 2,
  });

  // 2. TTS (1 request via production adapter + isolated Python SDK bridge, max_retries=0)
  const tts = await synthesizeWithSarvam({
    language: "en",
    text: "Linux file permissions control read, write, and execute access.",
    variant: "flash",
  });

  let ttsAudioBytes = 0;
  let ttsHasRiffHeader = false;
  const ttsOutPath = process.env.SMOKE_TTS_OUT?.trim();
  if (tts.audioBase64) {
    const buf = Buffer.from(tts.audioBase64, "base64");
    ttsAudioBytes = buf.byteLength;
    ttsHasRiffHeader =
      buf.subarray(0, 4).toString("ascii") === "RIFF" &&
      buf.subarray(8, 12).toString("ascii") === "WAVE";
    if (ttsOutPath) {
      fs.writeFileSync(ttsOutPath, buf);
    }
  }

  // 3. AI Evaluation (1 request via production adapter, no retries)
  const evaluation = await evaluateWithSarvam(
    linuxPermissions01,
    "en",
    "r is read, w is write, x is execute for owner, group, and others; chmod 640 gives owner rw and group read."
  );

  console.log(
    JSON.stringify(
      {
        smokeTestEvidence: [
          {
            step: "1_stt",
            ok: stt.ok,
            mode: stt.mode,
            isLive: stt.isLive,
            liveVerified: stt.liveVerified,
            latencyMs: stt.latencyMs ?? null,
            requestId: stt.requestId ?? null,
            errorCode: stt.errorCode ?? null,
            transcript: stt.transcript,
            message: stt.message,
          },
          {
            step: "2_tts",
            ok: tts.ok,
            mode: tts.mode,
            isLive: tts.isLive,
            liveVerified: tts.liveVerified,
            latencyMs: tts.latencyMs ?? null,
            requestId: tts.requestId ?? null,
            errorCode: tts.errorCode ?? null,
            ttsAudioBytes,
            ttsHasRiffHeader,
            message: tts.message,
          },
          {
            step: "3_evaluate",
            mode: evaluation.mode,
            isLive: evaluation.isLive,
            liveVerified: evaluation.liveVerified,
            score: evaluation.score,
            latencyMs: evaluation.latencyMs ?? null,
            requestId: evaluation.requestId ?? null,
            usage: evaluation.usage ?? null,
            errorCode: evaluation.errorCode ?? null,
            fallbackReason: evaluation.fallbackReason ?? null,
            summary: evaluation.summary.en,
            rubricMet: evaluation.rubricResults.map((r) => ({
              id: r.criterionId,
              met: r.met,
            })),
          },
        ],
      },
      null,
      2
    )
  );
}

main().catch((err) => {
  console.error(
    "Smoke test failed:",
    err instanceof Error ? err.message : "unknown error"
  );
  process.exit(1);
});
