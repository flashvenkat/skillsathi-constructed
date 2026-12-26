import { describe, expect, it } from "vitest";
import { gradeQuiz } from "@/lib/grading";
import { LESSONS } from "@/lib/lessons";
import { validateLesson } from "@/lib/lessons/schema";

describe("all SkillSathi lessons", () => {
  it("contains 4 valid lessons (Linux, Python, Phishing, Ohm's Law)", () => {
    expect(LESSONS).toHaveLength(4);
    for (const lesson of LESSONS) {
      const validation = validateLesson(lesson);
      expect(validation.valid).toBe(true);
      expect(validation.errors).toEqual([]);
    }
  });

  it("grades all 5 questions deterministically across every lesson", () => {
    for (const lesson of LESSONS) {
      const answers: Record<string, string> = {};
      for (const q of lesson.quiz.questions) {
        answers[q.id] = q.correctOptionId;
      }
      const result = gradeQuiz(lesson, answers);
      expect(result.lessonId).toBe(lesson.id);
      expect(result.totalQuestions).toBe(5);
      expect(result.correctCount).toBe(5);
      expect(result.allCorrect).toBe(true);
      expect(result.scorePercent).toBe(100);
    }
  });
});
