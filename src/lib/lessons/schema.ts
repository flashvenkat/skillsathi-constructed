import { LessonSchema, type Lesson } from "@/lib/types";

export interface LessonValidationResult {
  valid: boolean;
  lesson?: Lesson;
  errors: string[];
}

/**
 * Validates a lesson object against LessonSchema and checks referential integrity
 * (unique question IDs, unique option IDs per question, valid correctOptionId).
 */
export function validateLesson(input: unknown): LessonValidationResult {
  const parsed = LessonSchema.safeParse(input);
  if (!parsed.success) {
    return {
      valid: false,
      errors: parsed.error.issues.map(
        (issue) => `${issue.path.join(".") || "root"}: ${issue.message}`
      ),
    };
  }

  const lesson = parsed.data;
  const errors: string[] = [];

  const questionIds = new Set<string>();
  for (const question of lesson.quiz.questions) {
    if (questionIds.has(question.id)) {
      errors.push(`Duplicate quiz question id: ${question.id}`);
    }
    questionIds.add(question.id);

    const optionIds = new Set<string>();
    for (const option of question.options) {
      if (optionIds.has(option.id)) {
        errors.push(
          `Duplicate option id "${option.id}" in question "${question.id}"`
        );
      }
      optionIds.add(option.id);
    }

    if (!optionIds.has(question.correctOptionId)) {
      errors.push(
        `Question "${question.id}" correctOptionId "${question.correctOptionId}" does not match any option`
      );
    }
  }

  const rubricIds = new Set<string>();
  for (const item of lesson.rubric) {
    if (rubricIds.has(item.id)) {
      errors.push(`Duplicate rubric id: ${item.id}`);
    }
    rubricIds.add(item.id);
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return { valid: true, lesson, errors: [] };
}
