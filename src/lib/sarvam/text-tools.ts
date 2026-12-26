import { z } from "zod";
import { toSarvamLanguageCode, type PlatformLanguage } from "@/lib/languages";
import {
  getSarvamApiKey,
  getSarvamConfigStatus,
  SARVAM_ENDPOINTS,
  SARVAM_LIMITS,
} from "@/lib/sarvam/config";
import { isKillSwitchActive } from "@/lib/sarvam/demo-auth";

/**
 * Supporting text utilities for SkillSathi 2.0:
 * - Language Identification (POST /text-lid)
 * - Transliteration (POST /transliterate)
 * NOTE: Treated strictly as supporting utilities, NOT counted as separate
 * verified hackathon leaderboard products.
 */

export interface LidResult {
  ok: boolean;
  mode: "demo" | "live";
  isLive: boolean;
  languageCode: string;
  scriptCode: string;
  latencyMs?: number;
  requestId?: string;
  message: string;
}

const LidResponseSchema = z.object({
  request_id: z.string().optional(),
  language_code: z.string().min(1),
  script_code: z.string().optional(),
});

const SCRIPT_RANGES: Array<{ regex: RegExp; scriptCode: string; languageCode: string }> = [
  { regex: /[\u0C00-\u0C7F]/, scriptCode: "Telu", languageCode: "te-IN" },
  { regex: /[\u0B80-\u0BFF]/, scriptCode: "Taml", languageCode: "ta-IN" },
  { regex: /[\u0C80-\u0CFF]/, scriptCode: "Knda", languageCode: "kn-IN" },
  { regex: /[\u0D00-\u0D7F]/, scriptCode: "Mlym", languageCode: "ml-IN" },
  { regex: /[\u0980-\u09FF]/, scriptCode: "Beng", languageCode: "bn-IN" },
  { regex: /[\u0A80-\u0AFF]/, scriptCode: "Gujr", languageCode: "gu-IN" },
  { regex: /[\u0A00-\u0A7F]/, scriptCode: "Guru", languageCode: "pa-IN" },
  { regex: /[\u0B00-\u0B7F]/, scriptCode: "Orya", languageCode: "od-IN" },
  { regex: /[\u0900-\u097F]/, scriptCode: "Deva", languageCode: "hi-IN" },
];

export function detectScriptOffline(text: string): { scriptCode: string; languageCode: string } {
  for (const entry of SCRIPT_RANGES) {
    if (entry.regex.test(text)) {
      return { scriptCode: entry.scriptCode, languageCode: entry.languageCode };
    }
  }
  return { scriptCode: "Latn", languageCode: "en-IN" };
}

export interface TextToolOptions {
  fetchFn?: typeof fetch;
  signal?: AbortSignal;
  apiKeyOverride?: string | null;
  liveEnabledOverride?: boolean;
}

export async function identifyLanguageWithSarvam(
  text: string,
  options: TextToolOptions = {}
): Promise<LidResult> {
  const trimmed = text.trim();
  if (!trimmed || trimmed.length > SARVAM_LIMITS.textLidMaxChars) {
    return {
      ok: false,
      mode: "demo",
      isLive: false,
      languageCode: "unknown",
      scriptCode: "Unknown",
      message: `Text must be 1-${SARVAM_LIMITS.textLidMaxChars} characters.`,
    };
  }

  const offline = detectScriptOffline(trimmed);
  const status = getSarvamConfigStatus();
  const apiKey =
    options.apiKeyOverride !== undefined ? options.apiKeyOverride : getSarvamApiKey();
  const liveReady =
    options.liveEnabledOverride !== undefined
      ? options.liveEnabledOverride && Boolean(apiKey) && !isKillSwitchActive()
      : status.liveReady && !isKillSwitchActive();

  if (!liveReady || !apiKey) {
    return {
      ok: true,
      mode: "demo",
      isLive: false,
      languageCode: offline.languageCode,
      scriptCode: offline.scriptCode,
      message: "Detected locally by Unicode script range (demo mode).",
    };
  }

  const fetchFn = options.fetchFn ?? fetch;
  const startedAt = Date.now();
  try {
    const response = await fetchFn(SARVAM_ENDPOINTS.lid, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "api-subscription-key": apiKey,
      },
      body: JSON.stringify({ input: trimmed }),
      signal: options.signal,
    });
    if (!response.ok) {
      return {
        ok: true,
        mode: "demo",
        isLive: false,
        languageCode: offline.languageCode,
        scriptCode: offline.scriptCode,
        message: `Sarvam LID returned HTTP ${response.status}; used local script detection.`,
      };
    }
    const raw: unknown = await response.json();
    const parsed = LidResponseSchema.safeParse(raw);
    if (!parsed.success) {
      return {
        ok: true,
        mode: "demo",
        isLive: false,
        languageCode: offline.languageCode,
        scriptCode: offline.scriptCode,
        message: "Malformed LID response; used local script detection.",
      };
    }
    return {
      ok: true,
      mode: "live",
      isLive: true,
      languageCode: parsed.data.language_code,
      scriptCode: parsed.data.script_code ?? offline.scriptCode,
      latencyMs: Date.now() - startedAt,
      requestId: parsed.data.request_id,
      message: "Identified with Sarvam Text LID.",
    };
  } catch {
    return {
      ok: true,
      mode: "demo",
      isLive: false,
      languageCode: offline.languageCode,
      scriptCode: offline.scriptCode,
      message: "Sarvam LID unavailable; used local script detection.",
    };
  }
}

export interface TransliterateInput {
  text: string;
  sourceLanguage: PlatformLanguage;
  targetLanguage: PlatformLanguage;
}

export interface TransliterateResult {
  ok: boolean;
  mode: "demo" | "live";
  isLive: boolean;
  transliteratedText: string | null;
  sourceLanguageCode: string;
  targetLanguageCode: string;
  latencyMs?: number;
  requestId?: string;
  message: string;
}

const TransliterateResponseSchema = z.object({
  request_id: z.string().optional(),
  transliterated_text: z.string().min(1),
});

export async function transliterateWithSarvam(
  input: TransliterateInput,
  options: TextToolOptions = {}
): Promise<TransliterateResult> {
  const sourceCode = toSarvamLanguageCode(input.sourceLanguage);
  const targetCode = toSarvamLanguageCode(input.targetLanguage);
  const trimmed = input.text.trim();

  if (!trimmed || trimmed.length > SARVAM_LIMITS.transliterateMaxChars) {
    return {
      ok: false,
      mode: "demo",
      isLive: false,
      transliteratedText: null,
      sourceLanguageCode: sourceCode,
      targetLanguageCode: targetCode,
      message: `Text must be 1-${SARVAM_LIMITS.transliterateMaxChars} characters.`,
    };
  }

  const status = getSarvamConfigStatus();
  const apiKey =
    options.apiKeyOverride !== undefined ? options.apiKeyOverride : getSarvamApiKey();
  const liveReady =
    options.liveEnabledOverride !== undefined
      ? options.liveEnabledOverride && Boolean(apiKey) && !isKillSwitchActive()
      : status.liveReady && !isKillSwitchActive();

  if (!liveReady || !apiKey) {
    return {
      ok: true,
      mode: "demo",
      isLive: false,
      transliteratedText: null,
      sourceLanguageCode: sourceCode,
      targetLanguageCode: targetCode,
      message:
        "Sarvam Transliteration is in demo mode (no fake transliteration generated).",
    };
  }

  const fetchFn = options.fetchFn ?? fetch;
  const startedAt = Date.now();
  try {
    const response = await fetchFn(SARVAM_ENDPOINTS.transliterate, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "api-subscription-key": apiKey,
      },
      body: JSON.stringify({
        input: trimmed,
        source_language_code: sourceCode,
        target_language_code: targetCode,
      }),
      signal: options.signal,
    });
    if (!response.ok) {
      return {
        ok: false,
        mode: "demo",
        isLive: false,
        transliteratedText: null,
        sourceLanguageCode: sourceCode,
        targetLanguageCode: targetCode,
        message: `Sarvam Transliterate returned HTTP ${response.status}.`,
      };
    }
    const raw: unknown = await response.json();
    const parsed = TransliterateResponseSchema.safeParse(raw);
    if (!parsed.success) {
      return {
        ok: false,
        mode: "demo",
        isLive: false,
        transliteratedText: null,
        sourceLanguageCode: sourceCode,
        targetLanguageCode: targetCode,
        message: "Malformed transliteration response.",
      };
    }
    return {
      ok: true,
      mode: "live",
      isLive: true,
      transliteratedText: parsed.data.transliterated_text,
      sourceLanguageCode: sourceCode,
      targetLanguageCode: targetCode,
      latencyMs: Date.now() - startedAt,
      requestId: parsed.data.request_id,
      message: "Transliterated with Sarvam.",
    };
  } catch {
    return {
      ok: false,
      mode: "demo",
      isLive: false,
      transliteratedText: null,
      sourceLanguageCode: sourceCode,
      targetLanguageCode: targetCode,
      message: "Sarvam Transliterate timed out or failed.",
    };
  }
}
