/**
 * Guarded SkillSathi 2.0 bounded live smoke-test runner.
 * Strictly refuses to run unless ALL THREE conditions are true:
 *   1. SARVAM_LIVE_ENABLED=true
 *   2. Non-empty SARVAM_API_KEY in .env.local
 *   3. --confirm-live-v2 CLI flag passed explicitly
 *
 * Hard HTTP request cap (zero automatic retries):
 *   - Sarvam Prism:           3 requests (~2.5k input tokens, ~₹0.01)
 *   - Sarvam Translate:       3 requests (ta-IN, bn-IN, od-IN, ~300 chars)
 *   - Document AI parse:      1 upload + up to 3 polls + 1 download = max 5 requests (1 page)
 *   - Token Factory Embed:    1 batch request (4 short inputs)
 *   - Sarvam 105B Lesson Gen: 1 chat completion request
 *   - LID + Transliteration:  2 utility sanity requests
 *   TOTAL HARD CAP:          15 HTTP requests max (zero retries!)
 *
 * Never prints API keys, raw learner text, or confidential preview identifiers.
 */

import fs from "node:fs";
import path from "node:path";
import { linuxPermissions01 } from "../src/lib/lessons/linux-permissions-01";
import { SARVAM_ENDPOINTS, SARVAM_MODELS } from "../src/lib/sarvam/config";
import {
  formatDocumentForEmbedding,
  formatQueryForEmbedding,
  embedTextsWithSarvam,
} from "../src/lib/sarvam/embeddings";
import { evaluateWithPrism } from "../src/lib/sarvam/prism";
import {
  identifyLanguageWithSarvam,
  transliterateWithSarvam,
} from "../src/lib/sarvam/text-tools";
import { translateWithSarvam } from "../src/lib/sarvam/translate";

const HARD_MAX_HTTP_REQUESTS = 15;
let httpRequestCount = 0;

function guardedFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  if (httpRequestCount >= HARD_MAX_HTTP_REQUESTS) {
    throw new Error(`Hard HTTP budget cap (${HARD_MAX_HTTP_REQUESTS}) reached. Aborting.`);
  }
  httpRequestCount += 1;
  return fetch(input, init);
}

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const eq = t.indexOf("=");
    if (eq <= 0) continue;
    const k = t.slice(0, eq).trim();
    const v = t.slice(eq + 1).trim();
    if ((k === "SARVAM_API_KEY" || k === "SARVAM_LIVE_ENABLED") && !process.env[k]) {
      process.env[k] = v;
    }
  }
}

async function main() {
  loadEnvLocal();
  const confirmed = process.argv.includes("--confirm-live-v2");
  const liveEnabled = process.env.SARVAM_LIVE_ENABLED === "true";
  const apiKey = process.env.SARVAM_API_KEY?.trim() ?? "";

  if (!confirmed || !liveEnabled || !apiKey) {
    console.error(
      "Refusing to run v2 live smoke test. Requires SARVAM_LIVE_ENABLED=true, SARVAM_API_KEY in .env.local, and --confirm-live-v2."
    );
    process.exit(1);
  }

  const evidence: Record<string, unknown>[] = [];

  // 1. Sarvam Prism (3 calls max)
  for (const sample of [
    { id: "prism_en_full", lang: "en" as const, text: "r read w write x execute for owner group others; chmod 640 gives owner rw and group read." },
    { id: "prism_en_hi_mix", lang: "hi" as const, text: "rwx ka matlab read write execute hai, owner group aur others ke liye." },
    { id: "prism_misconception", lang: "en" as const, text: "Always use chmod 777 because it is safe and convenient." },
  ]) {
    const r = await evaluateWithPrism(linuxPermissions01, sample.lang, sample.text, {
      fetchFn: guardedFetch,
      apiKeyOverride: apiKey,
      liveEnabledOverride: true,
    });
    evidence.push({
      step: sample.id,
      isLive: r.isLive,
      score: r.score,
      clarity: r.diagnostic.clarityBand,
      misconception: r.diagnostic.misconception.code,
      latencyMs: r.latencyMs ?? null,
      requestId: r.requestId ?? null,
      usage: r.usage ?? null,
      errorCode: r.errorCode ?? null,
    });
  }

  // 2. Sarvam Translate (3 calls max: ta, bn, or -> od-IN)
  for (const target of ["ta", "bn", "or"] as const) {
    const t = await translateWithSarvam(
      {
        text: "Use `chmod 600` for secret files.",
        sourceLanguage: "en",
        targetLanguage: target,
        maskCode: true,
      },
      { fetchFn: guardedFetch, apiKeyOverride: apiKey, liveEnabledOverride: true }
    );
    evidence.push({
      step: `translate_${target}`,
      isLive: t.isLive,
      targetCode: t.targetLanguageCode,
      preservedTokensOk: t.preservedTokensOk,
      latencyMs: t.latencyMs ?? null,
      requestId: t.requestId ?? null,
      errorCode: t.errorCode ?? null,
    });
  }

  // 3. Token Factory Embeddings (1 batch call)
  const emb = await embedTextsWithSarvam(
    [
      formatQueryForEmbedding("chmod 600 secrets"),
      formatDocumentForEmbedding("Owner read/write only with chmod 600.", "Linux"),
      formatDocumentForEmbedding("Always use int() and ValueError.", "Python"),
      formatDocumentForEmbedding("Check registrable domain before slash.", "Phishing"),
    ],
    { fetchFn: guardedFetch, apiKeyOverride: apiKey, liveEnabledOverride: true }
  );
  evidence.push({
    step: "embeddings_batch",
    isLive: emb.isLive,
    vectorCount: emb.vectors.length,
    dim: emb.vectors[0]?.length ?? 0,
    message: emb.message,
  });

  // 4. Document AI (optional only when SMOKE_DOC_PDF provided: 1 upload + up to 3 polls + 1 download)
  const docPdf = process.env.SMOKE_DOC_PDF?.trim();
  if (docPdf && fs.existsSync(docPdf)) {
    const bytes = new Uint8Array(fs.readFileSync(docPdf));
    const form = new FormData();
    form.append("file", new Blob([bytes], { type: "application/pdf" }), path.basename(docPdf));
    form.append("output_format", "markdown");
    const tDoc = Date.now();
    const uploadRes = await guardedFetch(SARVAM_ENDPOINTS.docAiParse, {
      method: "POST",
      headers: { "api-subscription-key": apiKey },
      body: form,
    });
    const rawDocText = await uploadRes.text();
    let docJson: Record<string, unknown> = {};
    try { docJson = JSON.parse(rawDocText) as Record<string, unknown>; } catch {}
    const jobId = typeof docJson.job_id === "string" ? docJson.job_id : null;
    const initialState = typeof docJson.job_state === "string"
      ? docJson.job_state
      : typeof docJson.status === "string"
        ? docJson.status
        : null;
    evidence.push({
      step: "doc_ai_upload",
      status: uploadRes.status,
      latencyMs: Date.now() - tDoc,
      jobId,
      initialState,
      responseKeys: Object.keys(docJson).slice(0, 10),
    });
    if (uploadRes.ok && jobId && initialState !== "Completed" && initialState !== "completed") {
      // Bounded polling (max 2 polls so we stay strictly within 15 total HTTP requests)
      for (let p = 0; p < 2 && httpRequestCount < HARD_MAX_HTTP_REQUESTS - 3; p += 1) {
        await new Promise((r) => setTimeout(r, 2500));
        const pollRes = await guardedFetch(`https://api.sarvam.ai/doc-ai/v1/job/${jobId}`, {
          method: "GET",
          headers: { "api-subscription-key": apiKey },
        });
        const pollText = await pollRes.text();
        let pollJson: Record<string, unknown> = {};
        try { pollJson = JSON.parse(pollText) as Record<string, unknown>; } catch {}
        const state = String(pollJson.job_state ?? pollJson.status ?? "unknown");
        evidence.push({
          step: `doc_ai_poll_${p + 1}`,
          status: pollRes.status,
          state,
          hasOutput: Boolean(pollJson.markdown || pollJson.output_url || pollJson.download_url),
        });
        if (state.toLowerCase() === "completed" || state.toLowerCase() === "failed") break;
      }
    }
  } else {
    evidence.push({ step: "doc_ai_skipped", reason: "No SMOKE_DOC_PDF provided." });
  }

  // 5. Sarvam 105B lesson generation check (1 call)
  const chatRes = await guardedFetch(SARVAM_ENDPOINTS.chat, {
    method: "POST",
    headers: { "Content-Type": "application/json", "api-subscription-key": apiKey },
    body: JSON.stringify({
      model: SARVAM_MODELS.chat,
      temperature: 0.2,
      max_tokens: 400,
      messages: [
        { role: "system", content: "Summarize the note in 2 short bullet points with [Note §1] citation." },
        { role: "user", content: "[§1] Secret keys use chmod 600; team configs use chmod 640." },
      ],
    }),
  });
  evidence.push({ step: "sarvam_105b_grounded", status: chatRes.status });

  // 6. Supporting utilities: LID + Transliteration (2 calls)
  const lid = await identifyLanguageWithSarvam("தமிழ் పాఠం नमस्ते", {
    fetchFn: guardedFetch,
    apiKeyOverride: apiKey,
    liveEnabledOverride: true,
  });
  evidence.push({ step: "util_lid", isLive: lid.isLive, detected: lid.languageCode, script: lid.scriptCode });

  const tr = await transliterateWithSarvam(
    { text: "namaste dost", sourceLanguage: "en", targetLanguage: "hi" },
    { fetchFn: guardedFetch, apiKeyOverride: apiKey, liveEnabledOverride: true }
  );
  evidence.push({ step: "util_transliterate", isLive: tr.isLive, requestId: tr.requestId ?? null });

  console.log(JSON.stringify({ totalHttpRequestsUsed: httpRequestCount, hardCap: HARD_MAX_HTTP_REQUESTS, evidence }, null, 2));
}

main().catch((err) => {
  console.error("v2 smoke test failed:", err instanceof Error ? err.message : "unknown error");
  process.exit(1);
});
