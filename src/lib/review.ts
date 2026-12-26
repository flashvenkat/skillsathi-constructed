import {
  ReviewStateSchema,
  type ReviewBand,
  type ReviewState,
} from "@/lib/types";

export type { ReviewBand, ReviewState };

/**
 * Proposed product-default review intervals (in days).
 * These intervals are product defaults, not scientifically validated learning outcomes.
 */
export const REVIEW_INTERVALS_DAYS: Record<ReviewBand, readonly number[]> = {
  relearn: [0],
  consolidate: [1, 3, 7],
  mastered: [5, 14, 30],
};

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export interface ScheduleReviewInput {
  lessonId: string;
  score: number;
  quizCorrect: boolean;
  previous?: ReviewState | null;
  now?: Date;
}

export function determineReviewBand(
  score: number,
  quizCorrect: boolean
): ReviewBand {
  if (!quizCorrect || score < 50) {
    return "relearn";
  }
  if (score < 80) {
    return "consolidate";
  }
  return "mastered";
}

/**
 * Computes the next adaptive review state deterministically using an injected Date.
 * - Score < 50 or any incorrect quiz answer -> immediate review (0 days)
 * - Score 50–79.99 with correct quiz -> 1, 3, 7 days
 * - Score 80–100 with correct quiz -> 5, 14, 30 days
 * - Resets step to 0 when lesson or mastery band changes; caps at the final step.
 */
export function scheduleReview(input: ScheduleReviewInput): ReviewState {
  const { lessonId, score, quizCorrect, previous, now = new Date() } = input;

  if (typeof lessonId !== "string" || lessonId.trim().length === 0) {
    throw new Error("Invalid lessonId: must be a non-empty string.");
  }

  if (typeof score !== "number" || !Number.isFinite(score) || score < 0 || score > 100) {
    throw new Error("Invalid score: must be a finite number between 0 and 100.");
  }

  if (!(now instanceof Date) || Number.isNaN(now.getTime())) {
    throw new Error("Invalid now date: must be a valid Date instance.");
  }

  if (previous !== undefined && previous !== null) {
    const parsedPrev = ReviewStateSchema.safeParse(previous);
    if (!parsedPrev.success) {
      throw new Error(
        `Invalid previous ReviewState: ${parsedPrev.error.issues
          .map((i) => i.message)
          .join("; ")}`
      );
    }
  }

  const band = determineReviewBand(score, quizCorrect);
  const intervals = REVIEW_INTERVALS_DAYS[band];
  const maxStep = intervals.length - 1;

  let step = 0;
  if (
    previous &&
    previous.lessonId === lessonId &&
    previous.band === band
  ) {
    step = Math.min(previous.step + 1, maxStep);
  }

  const intervalDays = intervals[step] ?? 0;
  const dueAt = new Date(now.getTime() + intervalDays * MS_PER_DAY);

  return {
    lessonId,
    band,
    step,
    lastScore: score,
    lastQuizCorrect: quizCorrect,
    reviewedAt: now.toISOString(),
    dueAt: dueAt.toISOString(),
  };
}
