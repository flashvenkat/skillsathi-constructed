export interface BinaryRubricEntry {
  criterionId: string;
  met: boolean;
}

export type RubricValidationResult =
  | {
      valid: true;
      score: number;
      metCount: number;
    }
  | {
      valid: false;
      reason: string;
    };

/**
 * Deterministically validates rubric coverage and computes a 0-100 mastery score
 * from equally weighted binary criteria (for 3 criteria: 0, 33, 67, or 100).
 * Rejects missing, duplicate, or unknown rubric IDs.
 */
export function validateAndScoreRubric(
  expectedIds: readonly string[],
  results: readonly BinaryRubricEntry[]
): RubricValidationResult {
  if (expectedIds.length === 0) {
    return { valid: false, reason: "Lesson has no rubric criteria." };
  }

  const expectedSet = new Set(expectedIds);
  const seen = new Set<string>();

  for (const item of results) {
    if (!expectedSet.has(item.criterionId)) {
      return {
        valid: false,
        reason: `Unknown rubric criterionId: ${item.criterionId}`,
      };
    }
    if (seen.has(item.criterionId)) {
      return {
        valid: false,
        reason: `Duplicate rubric criterionId: ${item.criterionId}`,
      };
    }
    seen.add(item.criterionId);
  }

  if (seen.size !== expectedSet.size) {
    const missing = expectedIds.filter((id) => !seen.has(id));
    return {
      valid: false,
      reason: `Missing rubric criterionId(s): ${missing.join(", ")}`,
    };
  }

  const metCount = results.filter((r) => r.met).length;
  const score = Math.round((metCount / expectedIds.length) * 100);

  return {
    valid: true,
    score,
    metCount,
  };
}
