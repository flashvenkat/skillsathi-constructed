import { z } from "zod";
import { toSarvamLanguageCode, type PlatformLanguage } from "@/lib/languages";
import {
  getSarvamApiKey,
  getSarvamConfigStatus,
  SARVAM_ENDPOINTS,
  SARVAM_LIMITS,
  SARVAM_MODELS,
} from "@/lib/sarvam/config";
import { isKillSwitchActive } from "@/lib/sarvam/demo-auth";

/**
 * Sarvam Dictate API adapter (`POST https://api.sarvam.ai/v2/dictate`).
 * Distinct from Saaras STT: combines ASR + filler removal + punctuation +
 * custom technical vocabulary + structured study-note cleanup in one call.
 * Pricing (official docs, excl. GST): ₹0.50 / minute of audio.
 * Never persists raw audio or learner transcripts.
 */

export const ALLOWED_DICTATE_MIME_TYPES = new Set([
  "audio/wav",
  "audio/x-wav",
  "audio/mpeg",
  "audio/mp3",
  "audio/mp4",
  "audio/m4a",
  "audio/aac",
  "audio/ogg",
  "audio/opus",
  "audio/flac",
  "audio/webm",
  "audio/aiff",
  "audio/amr",
]);

export const DictateApiResponseSchema = z.object({
  request_id: z.string().min(1),
  model: z.string().min(1),
  transcript: z.string(),
  text: z.string(),
  language_code: z.string().nullable().optional(),
});

export const DEFAULT_STUDY_VOCABULARY: readonly string[] = [
  "chmod",
  "rwx",
  "octal",
  "symbolic",
  "sudo",
  "ValueError",
  "json.loads",
  "eval()",
  "allowlist",
  "blocklist",
  "typosquatting",
  "subdomain",
  "HTTPS",
  "userinfo",
  "least privilege",
];

export const DICTATE_STYLE_RULES = {
  preset: "clean",
} as const;

export interface DictateRequestInput {
  audioBytes: Uint8Array;
  mimeType: string;
  fileName: string;
  durationSeconds: number;
  language?: PlatformLanguage;
  vocabulary?: string[];
  outputRules?: string;
}

export interface DictateResult {
  ok: boolean;
  mode: "demo" | "live";
  isLive: boolean;
  requestId?: string;
  model: string;
  rawTranscript: string | null;
  cleanedText: string | null;
  languageCode: string | null;
  estimatedCostInr: number;
  message: string;
}

export interface DictateAdapterOptions {
  fetchFn?: typeof fetch;
  signal?: AbortSignal;
  apiKeyOverride?: string | null;
  liveEnabledOverride?: boolean;
}

export function estimateDictateCostInr(durationSeconds: number): number {
  const safeSeconds = Math.max(0, Math.min(SARVAM_LIMITS.dictateMaxDurationSeconds, durationSeconds));
  return Number(((safeSeconds / 60) * 0.5).toFixed(4));
}

export function normalizeDictateMime(rawMime: string): string {
  return rawMime.split(";")[0]?.trim().toLowerCase() ?? "";
}

export function validateDictateUpload(input: {
  mimeType: string;
  byteLength: number;
  durationSeconds: number;
  vocabulary?: string[];
}): { valid: boolean; reason?: string } {
  const mime = normalizeDictateMime(input.mimeType);
  if (!ALLOWED_DICTATE_MIME_TYPES.has(mime)) {
    return {
      valid: false,
      reason: `Unsupported audio format "${mime || "unknown"}" for Sarvam Dictate.`,
    };
  }
  if (input.byteLength <= 0) {
    return { valid: false, reason: "Uploaded audio file is empty." };
  }
  if (input.byteLength > SARVAM_LIMITS.dictateMaxBytes) {
    return {
      valid: false,
      reason: "Audio file exceeds the 10 MB Sarvam Dictate limit.",
    };
  }
  if (
    !Number.isFinite(input.durationSeconds) ||
    input.durationSeconds <= 0 ||
    input.durationSeconds > SARVAM_LIMITS.dictateMaxDurationSeconds
  ) {
    return {
      valid: false,
      reason: `Recording duration must be between 1 and ${SARVAM_LIMITS.dictateMaxDurationSeconds} seconds.`,
    };
  }
  if (input.vocabulary && input.vocabulary.length > SARVAM_LIMITS.dictateMaxVocabTerms) {
    return {
      valid: false,
      reason: `Custom vocabulary cannot exceed ${SARVAM_LIMITS.dictateMaxVocabTerms} terms.`,
    };
  }
  return { valid: true };
}

/**
 * Pure local text cleanup helper for typed/demo study notes (zero fabricated transcripts!).
 * Removes common spoken filler words and formats neat bullet lines without inventing content.
 */
export function cleanupTypedStudyNotesDemo(rawText: string): string {
  const trimmed = rawText.trim();
  if (!trimmed) return "";

  const cleaned = trimmed
    .replace(/,?\s*\b(um+|uh+|er+|ah+|like|you know|basically|kind of|sort of)\b\s*,?/gi, " ")
    .replace(/\s+,/g, ",")
    .replace(/,\s*,+/g, ",")
    .replace(/\s{2,}/g, " ")
    .replace(/^[\s,.;:]+/, "")
    .trim();

  const sentences = cleaned
    .split(/(?<=[.!?।])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (sentences.length <= 1) {
    return `- ${sentences[0] ?? cleaned}`;
  }
  return sentences.map((s) => `- ${s}`).join("\n");
}

function extensionForMime(mime: string): string {
  const map: Record<string, string> = {
    "audio/wav": "wav",
    "audio/x-wav": "wav",
    "audio/mpeg": "mp3",
    "audio/mp3": "mp3",
    "audio/mp4": "m4a",
    "audio/m4a": "m4a",
    "audio/aac": "aac",
    "audio/ogg": "ogg",
    "audio/opus": "opus",
    "audio/flac": "flac",
    "audio/webm": "webm",
    "audio/aiff": "aiff",
    "audio/amr": "amr",
  };
  return map[mime] ?? "wav";
}

export async function dictateStudyNotesWithSarvam(
  input: DictateRequestInput,
  options: DictateAdapterOptions = {}
): Promise<DictateResult> {
  const mime = normalizeDictateMime(input.mimeType);
  const validation = validateDictateUpload({
    mimeType: mime,
    byteLength: input.audioBytes.byteLength,
    durationSeconds: input.durationSeconds,
    vocabulary: input.vocabulary,
  });

  if (!validation.valid) {
    return {
      ok: false,
      mode: "demo",
      isLive: false,
      model: SARVAM_MODELS.dictate,
      rawTranscript: null,
      cleanedText: null,
      languageCode: input.language ? toSarvamLanguageCode(input.language) : null,
      estimatedCostInr: 0,
      message: validation.reason ?? "Invalid Dictate request.",
    };
  }

  const estCost = estimateDictateCostInr(input.durationSeconds);
  const status = getSarvamConfigStatus();
  const apiKey =
    options.apiKeyOverride !== undefined ? options.apiKeyOverride : getSarvamApiKey();
  const liveReady =
    options.liveEnabledOverride !== undefined
      ? options.liveEnabledOverride && Boolean(apiKey) && !isKillSwitchActive()
      : status.liveReady && !isKillSwitchActive();

  if (!liveReady || !apiKey) {
    return {
      ok: false,
      mode: "demo",
      isLive: false,
      model: SARVAM_MODELS.dictate,
      rawTranscript: null,
      cleanedText: null,
      languageCode: input.language ? toSarvamLanguageCode(input.language) : null,
      estimatedCostInr: estCost,
      message:
        "Sarvam Dictate live mode is disabled. Audio is never fabricated into transcripts — use the typed study-note cleaner below or enable protected live mode.",
    };
  }

  const vocab = (input.vocabulary && input.vocabulary.length > 0
    ? input.vocabulary
    : DEFAULT_STUDY_VOCABULARY
  ).slice(0, SARVAM_LIMITS.dictateMaxVocabTerms);

  const form = new FormData();
  const safeName = `dictate-note.${extensionForMime(mime)}`;
  form.append("file", new Blob([Buffer.from(input.audioBytes)], { type: mime }), safeName);
  form.append("model", SARVAM_MODELS.dictate);
  form.append("mode", "transcribe");
  if (input.language) {
    form.append("language_code", toSarvamLanguageCode(input.language));
  }
  form.append(
    "vocabulary",
    JSON.stringify(
      vocab.map((word) =>
        word.toLowerCase() === "linux"
          ? { word, sounds_like: ["links", "linnux"] }
          : { word }
      )
    )
  );
  form.append("style", JSON.stringify(DICTATE_STYLE_RULES));
  if (input.outputRules?.trim()) {
    form.append("output_rules", input.outputRules.trim().slice(0, 500));
  }

  const fetchFn = options.fetchFn ?? fetch;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), SARVAM_LIMITS.dictateTimeoutMs);
  const onParentAbort = () => controller.abort();
  options.signal?.addEventListener("abort", onParentAbort, { once: true });

  try {
    const res = await fetchFn(SARVAM_ENDPOINTS.dictate, {
      method: "POST",
      headers: { "api-subscription-key": apiKey },
      body: form,
      signal: controller.signal,
    });

    if (!res.ok) {
      return {
        ok: false,
        mode: "demo",
        isLive: false,
        model: SARVAM_MODELS.dictate,
        rawTranscript: null,
        cleanedText: null,
        languageCode: input.language ? toSarvamLanguageCode(input.language) : null,
        estimatedCostInr: estCost,
        message:
          res.status === 401 || res.status === 403
            ? "Sarvam Dictate authentication failed."
            : res.status === 429
              ? "Sarvam Dictate quota or rate limit reached."
              : `Sarvam Dictate returned HTTP ${res.status}.`,
      };
    }

    const rawJson: unknown = await res.json();
    const parsed = DictateApiResponseSchema.safeParse(rawJson);
    if (!parsed.success) {
      return {
        ok: false,
        mode: "demo",
        isLive: false,
        model: SARVAM_MODELS.dictate,
        rawTranscript: null,
        cleanedText: null,
        languageCode: input.language ? toSarvamLanguageCode(input.language) : null,
        estimatedCostInr: estCost,
        message: "Received an unexpected response format from Sarvam Dictate.",
      };
    }

    return {
      ok: true,
      mode: "live",
      isLive: true,
      requestId: parsed.data.request_id,
      model: parsed.data.model,
      rawTranscript: parsed.data.transcript,
      cleanedText: parsed.data.text,
      languageCode: parsed.data.language_code ?? null,
      estimatedCostInr: estCost,
      message: "Cleaned study note generated with Sarvam Dictate.",
    };
  } catch {
    return {
      ok: false,
      mode: "demo",
      isLive: false,
      model: SARVAM_MODELS.dictate,
      rawTranscript: null,
      cleanedText: null,
      languageCode: input.language ? toSarvamLanguageCode(input.language) : null,
      estimatedCostInr: estCost,
      message: "Sarvam Dictate request timed out or failed.",
    };
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener("abort", onParentAbort);
  }
}
