/**
 * Guarded 5-request multilingual live Sarvam smoke-test runner.
 * Safety guard: refuses to run unless SARVAM_LIVE_ENABLED=true, SARVAM_API_KEY is set,
 * AND `--confirm-live-multilingual` is explicitly passed on the command line.
 * Executes at most 5 requests (HI TTS, TE TTS, HI STT, TE STT, EN/HI eval) with zero automatic retries.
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

function checkWav(base64: string | null): { bytes: number; hasRiffHeader: boolean } {
  if (!base64) return { bytes: 0, hasRiffHeader: false };
  const buf = Buffer.from(base64, "base64");
  const hasRiffHeader =
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WAVE";
  return { bytes: buf.byteLength, hasRiffHeader };
}

async function main() {
  loadEnvLocal();

  const confirmed = process.argv.includes("--confirm-live-multilingual");
  const liveEnabled = process.env.SARVAM_LIVE_ENABLED === "true";
  const apiKey = process.env.SARVAM_API_KEY?.trim() ?? "";

  if (!confirmed || !liveEnabled || !apiKey) {
    console.error(
      "Refusing to run multilingual live smoke test. Requires SARVAM_LIVE_ENABLED=true, non-empty SARVAM_API_KEY in .env.local, and --confirm-live-multilingual flag."
    );
    process.exit(1);
  }

  // 1. Hindi TTS (Flash, <= 100 chars)
  const hiTts = await synthesizeWithSarvam({
    language: "hi",
    text: "Linux में r पढ़ना, w लिखना और x चलाना है।",
    variant: "flash",
  });
  const hiWav = checkWav(hiTts.audioBase64);

  // 2. Telugu TTS (Flash, <= 100 chars)
  const teTts = await synthesizeWithSarvam({
    language: "te",
    text: "Linux లో r చదవడం, w రాయడం మరియు x నడపడం.",
    variant: "flash",
  });
  const teWav = checkWav(teTts.audioBase64);

  // 3. Hindi STT (reuses the generated HI WAV if present, avoiding external mic dependency)
  const hiStt = hiTts.audioBase64
    ? await transcribeWithSarvam({
        language: "hi",
        audioBytes: new Uint8Array(Buffer.from(hiTts.audioBase64, "base64")),
        mimeType: "audio/wav",
        durationSeconds: 5,
      })
    : null;

  // 4. Telugu STT (reuses the generated TE WAV if present)
  const teStt = teTts.audioBase64
    ? await transcribeWithSarvam({
        language: "te",
        audioBytes: new Uint8Array(Buffer.from(teTts.audioBase64, "base64")),
        mimeType: "audio/wav",
        durationSeconds: 5,
      })
    : null;

  // 5. Code-mixed EN/HI partial explanation expecting 2/3 criteria -> deterministic score 67
  const evalRes = await evaluateWithSarvam(
    linuxPermissions01,
    "hi",
    "rwx ka matlab read, write aur execute hota hai. Permissions owner, group aur others ke liye alag-alag hoti hain."
  );

  console.log(
    JSON.stringify(
      {
        multilingualSmokeEvidence: [
          {
            step: "1_tts_hi",
            ok: hiTts.ok,
            isLive: hiTts.isLive,
            latencyMs: hiTts.latencyMs ?? null,
            requestId: hiTts.requestId ?? null,
            errorCode: hiTts.errorCode ?? null,
            ...hiWav,
          },
          {
            step: "2_tts_te",
            ok: teTts.ok,
            isLive: teTts.isLive,
            latencyMs: teTts.latencyMs ?? null,
            requestId: teTts.requestId ?? null,
            errorCode: teTts.errorCode ?? null,
            ...teWav,
          },
          {
            step: "3_stt_hi",
            ok: hiStt?.ok ?? false,
            isLive: hiStt?.isLive ?? false,
            latencyMs: hiStt?.latencyMs ?? null,
            requestId: hiStt?.requestId ?? null,
            errorCode: hiStt ? (hiStt.errorCode ?? null) : "skipped_missing_tts",
            transcript: hiStt?.transcript ?? null,
          },
          {
            step: "4_stt_te",
            ok: teStt?.ok ?? false,
            isLive: teStt?.isLive ?? false,
            latencyMs: teStt?.latencyMs ?? null,
            requestId: teStt?.requestId ?? null,
            errorCode: teStt ? (teStt.errorCode ?? null) : "skipped_missing_tts",
            transcript: teStt?.transcript ?? null,
          },
          {
            step: "5_evaluate_codemix_partial",
            mode: evalRes.mode,
            isLive: evalRes.isLive,
            score: evalRes.score,
            expectedScoreNote: "67 if exactly 2 of 3 rubric criteria are met",
            latencyMs: evalRes.latencyMs ?? null,
            requestId: evalRes.requestId ?? null,
            usage: evalRes.usage ?? null,
            errorCode: evalRes.errorCode ?? null,
            fallbackReason: evalRes.fallbackReason ?? null,
            rubricMet: evalRes.rubricResults.map((r) => ({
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
    "Multilingual smoke test failed:",
    err instanceof Error ? err.message : "unknown error"
  );
  process.exit(1);
});
