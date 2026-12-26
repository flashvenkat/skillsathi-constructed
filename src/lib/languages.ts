import { z } from "zod";

/**
 * Full 11-language platform registry (10 Indian languages + English).
 * Core interactive lessons/quizzes are fully verified in EN/HI/TE;
 * the 8 additional Indic languages are wired for Sarvam Translate,
 * typography, STT/TTS code mapping (note Odia -> od-IN), and upcoming packs.
 */

export const PlatformLanguageSchema = z.enum([
  "en",
  "hi",
  "te",
  "ta",
  "kn",
  "ml",
  "mr",
  "bn",
  "gu",
  "pa",
  "or",
]);

export type PlatformLanguage = z.infer<typeof PlatformLanguageSchema>;

export interface LanguageMetadata {
  code: PlatformLanguage;
  nameEn: string;
  nativeName: string;
  sarvamCode: string;
  scriptCode: string;
  fontClass: string;
  lessonStatus: "verified" | "sarvam_translated";
  mayuraSupported: boolean;
}

export const LANGUAGE_REGISTRY: readonly LanguageMetadata[] = [
  {
    code: "en",
    nameEn: "English",
    nativeName: "English",
    sarvamCode: "en-IN",
    scriptCode: "Latn",
    fontClass: "font-sans",
    lessonStatus: "verified",
    mayuraSupported: true,
  },
  {
    code: "hi",
    nameEn: "Hindi",
    nativeName: "हिन्दी",
    sarvamCode: "hi-IN",
    scriptCode: "Deva",
    fontClass: "font-devanagari",
    lessonStatus: "verified",
    mayuraSupported: true,
  },
  {
    code: "te",
    nameEn: "Telugu",
    nativeName: "తెలుగు",
    sarvamCode: "te-IN",
    scriptCode: "Telu",
    fontClass: "font-telugu",
    lessonStatus: "verified",
    mayuraSupported: true,
  },
  {
    code: "ta",
    nameEn: "Tamil",
    nativeName: "தமிழ்",
    sarvamCode: "ta-IN",
    scriptCode: "Taml",
    fontClass: "font-tamil",
    lessonStatus: "sarvam_translated",
    mayuraSupported: true,
  },
  {
    code: "kn",
    nameEn: "Kannada",
    nativeName: "ಕನ್ನಡ",
    sarvamCode: "kn-IN",
    scriptCode: "Knda",
    fontClass: "font-kannada",
    lessonStatus: "sarvam_translated",
    mayuraSupported: true,
  },
  {
    code: "ml",
    nameEn: "Malayalam",
    nativeName: "മലയാളം",
    sarvamCode: "ml-IN",
    scriptCode: "Mlym",
    fontClass: "font-malayalam",
    lessonStatus: "sarvam_translated",
    mayuraSupported: true,
  },
  {
    code: "mr",
    nameEn: "Marathi",
    nativeName: "मराठी",
    sarvamCode: "mr-IN",
    scriptCode: "Deva",
    fontClass: "font-devanagari",
    lessonStatus: "sarvam_translated",
    mayuraSupported: true,
  },
  {
    code: "bn",
    nameEn: "Bengali",
    nativeName: "বাংলা",
    sarvamCode: "bn-IN",
    scriptCode: "Beng",
    fontClass: "font-bengali",
    lessonStatus: "sarvam_translated",
    mayuraSupported: true,
  },
  {
    code: "gu",
    nameEn: "Gujarati",
    nativeName: "ગુજરાતી",
    sarvamCode: "gu-IN",
    scriptCode: "Gujr",
    fontClass: "font-gujarati",
    lessonStatus: "sarvam_translated",
    mayuraSupported: true,
  },
  {
    code: "pa",
    nameEn: "Punjabi",
    nativeName: "ਪੰਜਾਬੀ",
    sarvamCode: "pa-IN",
    scriptCode: "Guru",
    fontClass: "font-gurmukhi",
    lessonStatus: "sarvam_translated",
    mayuraSupported: true,
  },
  {
    code: "or",
    nameEn: "Odia",
    nativeName: "ଓଡ଼ିଆ",
    sarvamCode: "od-IN",
    scriptCode: "Orya",
    fontClass: "font-oriya",
    lessonStatus: "sarvam_translated",
    mayuraSupported: false,
  },
] as const;

export const LANGUAGE_BY_CODE: Record<PlatformLanguage, LanguageMetadata> =
  Object.fromEntries(LANGUAGE_REGISTRY.map((l) => [l.code, l])) as Record<
    PlatformLanguage,
    LanguageMetadata
  >;

export function toSarvamLanguageCode(code: PlatformLanguage): string {
  return LANGUAGE_BY_CODE[code].sarvamCode;
}
