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
import { recordProviderOutcome } from "@/lib/sarvam/rate-limit";

/**
 * Sarvam Translate (POST /translate) adapter with pure-TS technical token masking
 * so shell commands, Python identifiers, backticked code, and fictional URLs are
 * preserved verbatim across all 10 Indian languages + English.
 */

export interface MaskedText {
  masked: string;
  tokens: string[];
}

const TECHNICAL_TOKEN_REGEX =
  /(`[^`]+`|https?:\/\/[^\s)]+|\bchmod\s+[0-7ugo+\-=,rwx]+\s*\S*|\b(?:ValueError|TypeError|eval|exec|int|float|strip|json\.loads|rwx|ugo)\(\)?|\b(?:chmod|chown|sudo)\b)/g;

export function maskTechnicalTokens(text: string): MaskedText {
  const tokens: string[] = [];
  const masked = text.replace(TECHNICAL_TOKEN_REGEX, (match) => {
    const idx = tokens.length;
    tokens.push(match);
    return `__CODE_${idx}__`;
  });
  return { masked, tokens };
}

export function unmaskTechnicalTokens(text: string, tokens: string[]): string {
  return text.replace(/__CODE_(\d+)__/g, (full, idxStr: string) => {
    const idx = Number(idxStr);
    return Number.isInteger(idx) && tokens[idx] !== undefined ? tokens[idx]! : full;
  });
}

export function verifyPreservedTokens(
  translated: string,
  expectedTokens: string[]
): { ok: boolean; missing: string[] } {
  const missing = expectedTokens.filter((tok) => !translated.includes(tok));
  return { ok: missing.length === 0, missing };
}

const TranslateResponseSchema = z.object({
  request_id: z.string().optional(),
  translated_text: z.string().min(1),
  source_language_code: z.string().optional(),
});

export interface TranslateInput {
  text: string;
  sourceLanguage: PlatformLanguage;
  targetLanguage: PlatformLanguage;
  model?: "sarvam-translate:v1" | "mayura:v1";
  maskCode?: boolean;
}

export interface TranslateResult {
  ok: boolean;
  mode: "demo" | "live";
  isLive: boolean;
  translatedText: string | null;
  sourceLanguageCode: string;
  targetLanguageCode: string;
  preservedTokensOk: boolean;
  missingTokens: string[];
  latencyMs?: number;
  requestId?: string;
  errorCode?: "auth_error" | "quota_exhausted" | "timeout" | "cancelled" | "invalid_response" | "http_error";
  message: string;
}

export interface TranslateOptions {
  fetchFn?: typeof fetch;
  signal?: AbortSignal;
  apiKeyOverride?: string | null;
  liveEnabledOverride?: boolean;
}

export async function translateWithSarvam(
  input: TranslateInput,
  options: TranslateOptions = {}
): Promise<TranslateResult> {
  const model = input.model ?? SARVAM_MODELS.translate;
  const maxChars =
    model === "mayura:v1" ? SARVAM_LIMITS.mayuraMaxChars : SARVAM_LIMITS.translateMaxChars;
  const sourceCode = toSarvamLanguageCode(input.sourceLanguage);
  const targetCode = toSarvamLanguageCode(input.targetLanguage);
  const trimmed = input.text.trim();

  if (!trimmed || trimmed.length > maxChars) {
    return {
      ok: false,
      mode: "demo",
      isLive: false,
      translatedText: null,
      sourceLanguageCode: sourceCode,
      targetLanguageCode: targetCode,
      preservedTokensOk: true,
      missingTokens: [],
      message: `Text must be between 1 and ${maxChars} characters for ${model}.`,
    };
  }

  if (input.sourceLanguage === input.targetLanguage) {
    return {
      ok: true,
      mode: "demo",
      isLive: false,
      translatedText: trimmed,
      sourceLanguageCode: sourceCode,
      targetLanguageCode: targetCode,
      preservedTokensOk: true,
      missingTokens: [],
      message: "Source and target languages are identical; returned unchanged.",
    };
  }

  const maskCode = input.maskCode !== false;
  const maskedPayload = maskCode ? maskTechnicalTokens(trimmed) : { masked: trimmed, tokens: [] };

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
      translatedText: null,
      sourceLanguageCode: sourceCode,
      targetLanguageCode: targetCode,
      preservedTokensOk: true,
      missingTokens: [],
      message:
        "Sarvam Translate is in demo mode (request validated; no fake translation generated).",
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort(new DOMException("Translate request timed out", "TimeoutError"));
  }, SARVAM_LIMITS.translateTimeoutMs);
  const onAbort = () =>
    controller.abort(options.signal?.reason ?? new DOMException("Cancelled", "AbortError"));
  if (options.signal) {
    if (options.signal.aborted) onAbort();
    else options.signal.addEventListener("abort", onAbort, { once: true });
  }

  const fetchFn = options.fetchFn ?? fetch;
  const startedAt = Date.now();

  try {
    const response = await fetchFn(SARVAM_ENDPOINTS.translate, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "api-subscription-key": apiKey,
      },
      body: JSON.stringify({
        input: maskedPayload.masked,
        source_language_code: sourceCode,
        target_language_code: targetCode,
        model,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const errorCode =
        response.status === 401 || response.status === 403
          ? "auth_error"
          : response.status === 429
            ? "quota_exhausted"
            : "http_error";
      if (errorCode === "auth_error") recordProviderOutcome("auth_error");
      if (errorCode === "quota_exhausted") recordProviderOutcome("quota_exhausted");
      return {
        ok: false,
        mode: "demo",
        isLive: false,
        translatedText: null,
        sourceLanguageCode: sourceCode,
        targetLanguageCode: targetCode,
        preservedTokensOk: true,
        missingTokens: [],
        errorCode,
        message: `Sarvam Translate returned HTTP ${response.status}.`,
      };
    }

    const raw: unknown = await response.json();
    const parsed = TranslateResponseSchema.safeParse(raw);
    if (!parsed.success) {
      return {
        ok: false,
        mode: "demo",
        isLive: false,
        translatedText: null,
        sourceLanguageCode: sourceCode,
        targetLanguageCode: targetCode,
        preservedTokensOk: true,
        missingTokens: [],
        errorCode: "invalid_response",
        message: "Received an unexpected response from Sarvam Translate.",
      };
    }

    const unmasked = maskCode
      ? unmaskTechnicalTokens(parsed.data.translated_text, maskedPayload.tokens)
      : parsed.data.translated_text;
    const tokenCheck = maskCode
      ? verifyPreservedTokens(unmasked, maskedPayload.tokens)
      : { ok: true, missing: [] };

    return {
      ok: true,
      mode: "live",
      isLive: true,
      translatedText: unmasked,
      sourceLanguageCode: parsed.data.source_language_code ?? sourceCode,
      targetLanguageCode: targetCode,
      preservedTokensOk: tokenCheck.ok,
      missingTokens: tokenCheck.missing,
      latencyMs: Date.now() - startedAt,
      requestId: parsed.data.request_id,
      message: tokenCheck.ok
        ? "Translated with Sarvam Translate (technical tokens preserved)."
        : "Translated with Sarvam Translate; please verify code tokens.",
    };
  } catch (err) {
    const errorCode =
      err instanceof DOMException && err.name === "TimeoutError"
        ? "timeout"
        : err instanceof DOMException && err.name === "AbortError"
          ? "cancelled"
          : "http_error";
    return {
      ok: false,
      mode: "demo",
      isLive: false,
      translatedText: null,
      sourceLanguageCode: sourceCode,
      targetLanguageCode: targetCode,
      preservedTokensOk: true,
      missingTokens: [],
      errorCode,
      message:
        errorCode === "cancelled"
          ? "Translation request cancelled."
          : "Sarvam Translate timed out or failed.",
    };
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener("abort", onAbort);
  }
}
