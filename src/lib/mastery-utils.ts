import { LESSONS } from "@/lib/lessons";
import type { LessonProgressRecord, LocalProgressStore } from "@/lib/types";

const BUILTIN_LESSON_IDS = new Set(LESSONS.map((l) => l.id));

/**
 * Determines whether a stored progress record belongs to a trusted built-in SkillSathi
 * lesson. Client-supplied custom Study Studio lessons/rubrics are strictly isolated so
 * they can never inflate or contaminate verified built-in mastery counts.
 */
export function isTrustedBuiltinRecord(record: LessonProgressRecord): boolean {
  if (!BUILTIN_LESSON_IDS.has(record.lessonId)) return false;
  if (record.lessonId.startsWith("custom-")) return false;
  if (record.evaluationTrust === "custom_untrusted") return false;
  return true;
}

export function isCustomLessonId(lessonId: string): boolean {
  return lessonId.startsWith("custom-") || !BUILTIN_LESSON_IDS.has(lessonId);
}

export interface VerifiedMasterySummary {
  builtinTotal: number;
  builtinStarted: number;
  builtinMastered: number;
  customCount: number;
}

export function computeVerifiedMasterySummary(
  store: LocalProgressStore
): VerifiedMasterySummary {
  let builtinStarted = 0;
  let builtinMastered = 0;
  let customCount = 0;

  for (const record of Object.values(store.lessons)) {
    if (isTrustedBuiltinRecord(record)) {
      builtinStarted += 1;
      if (record.review.band === "mastered") {
        builtinMastered += 1;
      }
    } else {
      customCount += 1;
    }
  }

  return {
    builtinTotal: LESSONS.length,
    builtinStarted,
    builtinMastered,
    customCount,
  };
}
