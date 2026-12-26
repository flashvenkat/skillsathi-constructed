import { z } from "zod";
import { PlatformLanguageSchema, type PlatformLanguage } from "@/lib/languages";
import {
  LanguageSchema,
  ReviewStateSchema,
  type AdaptiveProgressRecord,
  type Language,
  type LessonProgressRecord,
  type LocalProgressStore,
} from "@/lib/types";

export const STORAGE_KEY = "skillsathi.progress.v1";

const MisconceptionStateSchema = z.object({
  code: z.string().min(1).max(80),
  label: z.string().min(1).max(160),
  linkedRubricId: z.string().min(1).max(80),
  status: z.enum(["active", "corrected"]),
  detectedAt: z.string().datetime(),
  correctedAt: z.string().datetime().optional(),
  evidenceType: z.enum(["teach_back_rubric", "transfer_check"]).optional(),
  repeatCount: z.number().int().min(1).max(999),
});

const AdaptiveHistoryEntrySchema = z.object({
  sessionId: z.string().min(1).max(80),
  completedAt: z.string().datetime(),
  diagnosticScore: z.number().finite().min(0).max(100).nullable(),
  transferScore: z.number().finite().min(0).max(100).nullable(),
  deltaPoints: z.number().finite().min(-100).max(100).nullable(),
  hintsUsed: z.number().int().min(0).max(999),
});

const AdaptiveProgressRecordSchema = z.object({
  lessonId: z.string().min(1),
  sessionId: z.string().min(1).max(80).optional(),
  sessionStartedAt: z.string().datetime().optional(),
  diagnosticScore: z.number().finite().min(0).max(100).nullable(),
  diagnosticMasteredConcepts: z.array(z.string().min(1)).max(12),
  diagnosticGapConcepts: z.array(z.string().min(1)).max(12),
  transferScore: z.number().finite().min(0).max(100).nullable(),
  transferMasteredConcepts: z.array(z.string().min(1)).max(12),
  transferGapConcepts: z.array(z.string().min(1)).max(12),
  misconceptionsDetected: z.array(z.string().min(1).max(160)).max(12),
  misconceptionsCorrected: z.array(z.string().min(1).max(160)).max(12),
  misconceptionStates: z.array(MisconceptionStateSchema).max(20).optional(),
  hintsUsed: z.number().int().min(0).max(999).optional(),
  attempts: z.number().int().min(0).max(999).optional(),
  history: z.array(AdaptiveHistoryEntrySchema).max(20).optional(),
  updatedAt: z.string().datetime(),
});

const LessonProgressRecordSchema = z.object({
  lessonId: z.string().min(1),
  lastTeachBackScore: z.number().finite().min(0).max(100).nullable(),
  evaluationMode: z.enum(["demo", "live"]).nullable().optional(),
  evaluationTrust: z.enum(["verified_builtin", "custom_untrusted"]).nullable().optional(),
  lastQuizResult: z
    .object({
      correctCount: z.number().int().min(0),
      totalQuestions: z.number().int().positive(),
      allCorrect: z.boolean(),
    })
    .nullable(),
  review: ReviewStateSchema,
  updatedAt: z.string().datetime(),
});

const LocalProgressStoreSchema = z.object({
  version: z.literal(1),
  language: LanguageSchema,
  platformLanguage: PlatformLanguageSchema.optional(),
  lessons: z.record(z.string(), LessonProgressRecordSchema),
  adaptive: z.record(z.string(), AdaptiveProgressRecordSchema).optional(),
});

export function createDefaultProgressStore(
  language: Language = "en",
  platformLanguage?: PlatformLanguage
): LocalProgressStore {
  return {
    version: 1,
    language,
    platformLanguage: platformLanguage ?? language,
    lessons: {},
  };
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function resolveStorage(customStorage?: StorageLike): StorageLike | null {
  if (customStorage) return customStorage;
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/**
 * Loads non-sensitive numeric progress and review dates from LocalStorage.
 * Never stores raw learner transcripts or audio recordings.
 */
export function loadProgress(customStorage?: StorageLike): LocalProgressStore {
  const storage = resolveStorage(customStorage);
  if (!storage) return createDefaultProgressStore();

  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultProgressStore();
    const parsedJson: unknown = JSON.parse(raw);
    const validated = LocalProgressStoreSchema.safeParse(parsedJson);
    if (!validated.success) {
      return createDefaultProgressStore();
    }
    return validated.data;
  } catch {
    return createDefaultProgressStore();
  }
}

export function saveProgress(
  store: LocalProgressStore,
  customStorage?: StorageLike
): boolean {
  const storage = resolveStorage(customStorage);
  if (!storage) return false;

  const validated = LocalProgressStoreSchema.safeParse(store);
  if (!validated.success) return false;

  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(validated.data));
    return true;
  } catch {
    return false;
  }
}

export function upsertLessonProgress(
  record: LessonProgressRecord,
  language?: Language,
  customStorage?: StorageLike,
  platformLanguage?: PlatformLanguage
): LocalProgressStore {
  const current = loadProgress(customStorage);
  const next: LocalProgressStore = {
    version: 1,
    language: language ?? current.language,
    platformLanguage: platformLanguage ?? current.platformLanguage ?? language ?? current.language,
    lessons: {
      ...current.lessons,
      [record.lessonId]: record,
    },
    ...(current.adaptive ? { adaptive: current.adaptive } : {}),
  };
  saveProgress(next, customStorage);
  return next;
}

export function upsertAdaptiveProgress(
  record: AdaptiveProgressRecord,
  customStorage?: StorageLike
): LocalProgressStore {
  const current = loadProgress(customStorage);
  const next: LocalProgressStore = {
    ...current,
    adaptive: {
      ...(current.adaptive ?? {}),
      [record.lessonId]: record,
    },
  };
  saveProgress(next, customStorage);
  return next;
}

export function resetProgress(customStorage?: StorageLike): LocalProgressStore {
  const storage = resolveStorage(customStorage);
  if (storage) {
    try {
      storage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors on reset
    }
  }
  return createDefaultProgressStore();
}
