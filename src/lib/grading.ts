import type {
  Lesson,
  QuizAnswerStatus,
  QuizGradeResult,
  QuizQuestionResult,
} from "@/lib/types";

/**
 * Deterministically grades a learner's quiz answers against the lesson's answer key.
 * Distinguishes between correct, incorrect, missing, and unknown_choice responses.
 */
export function gradeQuiz(
  lesson: Lesson,
  answers: Record<string, string | undefined>
): QuizGradeResult {
  const questions = lesson.quiz.questions;
  const questionResults: QuizQuestionResult[] = [];
  let correctCount = 0;

  for (const question of questions) {
    const rawSelection = answers[question.id];
    const trimmedSelection =
      typeof rawSelection === "string" ? rawSelection.trim() : "";

    let status: QuizAnswerStatus;
    let selectedOptionId: string | null = null;

    if (trimmedSelection.length === 0) {
      status = "missing";
    } else {
      selectedOptionId = trimmedSelection;
      const optionExists = question.options.some(
        (opt) => opt.id === trimmedSelection
      );
      if (!optionExists) {
        status = "unknown_choice";
      } else if (trimmedSelection === question.correctOptionId) {
        status = "correct";
        correctCount += 1;
      } else {
        status = "incorrect";
      }
    }

    questionResults.push({
      questionId: question.id,
      selectedOptionId,
      correctOptionId: question.correctOptionId,
      status,
    });
  }

  const totalQuestions = questions.length;
  const allCorrect = totalQuestions > 0 && correctCount === totalQuestions;
  const scorePercent =
    totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

  return {
    lessonId: lesson.id,
    totalQuestions,
    correctCount,
    allCorrect,
    scorePercent,
    questionResults,
  };
}
