import type { Language } from "@/lib/types";

export const SARVAM_ENDPOINTS = {
  stt: "https://api.sarvam.ai/speech-to-text",
  dictate: "https://api.sarvam.ai/v2/dictate",
  tts: "https://api.sarvam.ai/text-to-speech",
  chat: "https://api.sarvam.ai/v2/chat/completions",
  prism: "https://api.sarvam.ai/v2/systemone",
  translate: "https://api.sarvam.ai/translate",
  lid: "https://api.sarvam.ai/text-lid",
  transliterate: "https://api.sarvam.ai/transliterate",
  docAiParse: "https://api.sarvam.ai/doc-ai/v1/job/parse",
  docAiExtract: "https://api.sarvam.ai/doc-ai/v1/job/extract",
  embeddings: "https://api.sarvam.ai/v2/embeddings",
  dubbingJobs: "https://api.sarvam.ai/dubbing/jobs",
  voiceAgentsAnalytics: "https://api.sarvam.ai/api/analytics/v1",
} as const;

export const SARVAM_MODELS = {
  stt: "saaras:v4",
  dictate: "dictate-v1",
  tts: "bulbul:v4-flash",
  chat: "sarvam-105b-conversations",
  prism: "sarvam-prism",
  translate: "sarvam-translate:v1",
  translateMayura: "mayura:v1",
  embeddings: "embeddinggemma-2",
} as const;

export const SARVAM_LIMITS = {
  sttMaxBytes: 5 * 1024 * 1024, // 5 MB
  sttMaxDurationSeconds: 30, // Sarvam REST STT limit
  dictateMaxBytes: 10 * 1024 * 1024, // 10 MB official Dictate REST limit
  dictateMaxDurationSeconds: 30,
  dictateMaxVocabTerms: 1000,
  ttsMaxChars: 500, // Per-request TTS cap
  evaluateMaxChars: 4000,
  translateMaxChars: 2000, // sarvam-translate:v1
  mayuraMaxChars: 1000, // mayura:v1
  textLidMaxChars: 1000,
  transliterateMaxChars: 1000,
  docAiMaxBytes: 5 * 1024 * 1024,
  docAiMaxPages: 5,
  docAiMaxPolls: 5,
  docAiMaxZipBytes: 10 * 1024 * 1024, // Zip-bomb safety cap
  dubbingMaxDurationSeconds: 180, // Bound educational micro-videos to <= 3 min
  dubbingMaxTargetLangs: 5, // Per-job credit safety cap
  voiceAgentMaxSessionSeconds: 180,
  sttTimeoutMs: 15_000,
  dictateTimeoutMs: 20_000,
  ttsTimeoutMs: 90_000, // Required 90s timeout for Sarvam's latest TTS model
  evaluateTimeoutMs: 20_000,
  prismTimeoutMs: 30_000,
  translateTimeoutMs: 15_000,
  dubbingTimeoutMs: 20_000,
  voiceAgentTimeoutMs: 15_000,
} as const;

export const SARVAM_LANGUAGE_CODES: Record<Language, string> = {
  en: "en-IN",
  hi: "hi-IN",
  te: "te-IN",
};

export interface SarvamConfigStatus {
  keyConfigured: boolean;
  liveRequested: boolean;
  liveReady: boolean;
}

export function getSarvamConfigStatus(): SarvamConfigStatus {
  const key = process.env.SARVAM_API_KEY?.trim() ?? "";
  const keyConfigured = key.length > 0;
  const liveRequested = process.env.SARVAM_LIVE_ENABLED === "true";
  return {
    keyConfigured,
    liveRequested,
    liveReady: keyConfigured && liveRequested,
  };
}

export function getSarvamApiKey(): string | null {
  const key = process.env.SARVAM_API_KEY?.trim() ?? "";
  return key.length > 0 ? key : null;
}
