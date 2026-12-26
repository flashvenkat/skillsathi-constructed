import { LANGUAGE_REGISTRY, type PlatformLanguage } from "@/lib/languages";

/**
 * Honest localized metadata for all 11 platform languages (10 Indian languages + English).
 * Core interactive lesson bodies are human-verified in EN, HI, and TE.
 * The remaining 8 Indic languages carry complete 146-string packs translated via
 * Sarvam Translate (sarvam-translate:v1) and are explicitly labeled as AI-translated.
 */

export interface PlatformLocaleSummary {
  code: PlatformLanguage;
  nativeName: string;
  nameEn: string;
  sarvamCode: string;
  status: "verified" | "sarvam_translated";
  statusLabel: string;
}

export const PLATFORM_LOCALE_SUMMARIES: readonly PlatformLocaleSummary[] =
  LANGUAGE_REGISTRY.map((lang) => ({
    code: lang.code,
    nativeName: lang.nativeName,
    nameEn: lang.nameEn,
    sarvamCode: lang.sarvamCode,
    status: lang.lessonStatus,
    statusLabel:
      lang.lessonStatus === "verified"
        ? "Verified full lesson"
        : "AI-translated (Sarvam Translate)",
  }));
