import { describe, expect, it } from "vitest";
import { gradeQuiz } from "@/lib/grading";
import { linuxPermissions01 } from "@/lib/lessons/linux-permissions-01";

describe("gradeQuiz", () => {
  it("grades all 5 correct answers as 100% and allCorrect=true", () => {
    const answers: Record<string, string> = {};
    for (const q of linuxPermissions01.quiz.questions) {
      answers[q.id] = q.correctOptionId;
    }

    const result = gradeQuiz(linuxPermissions01, answers);
    expect(result.lessonId).toBe("linux-permissions-01");
    expect(result.totalQuestions).toBe(5);
    expect(result.correctCount).toBe(5);
    expect(result.allCorrect).toBe(true);
    expect(result.scorePercent).toBe(100);
    expect(result.questionResults.every((r) => r.status === "correct")).toBe(
      true
    );
  });

  it("marks wrong options as incorrect and sets allCorrect=false", () => {
    const answers: Record<string, string> = {};
    for (const [idx, q] of linuxPermissions01.quiz.questions.entries()) {
      if (idx === 0) {
        const wrong = q.options.find((o) => o.id !== q.correctOptionId);
        answers[q.id] = wrong?.id ?? "b";
      } else {
        answers[q.id] = q.correctOptionId;
      }
    }

    const result = gradeQuiz(linuxPermissions01, answers);
    expect(result.correctCount).toBe(4);
    expect(result.allCorrect).toBe(false);
    expect(result.scorePercent).toBe(80);
    expect(result.questionResults[0]?.status).toBe("incorrect");
  });

  it("marks omitted or whitespace-only answers as missing", () => {
    const q0 = linuxPermissions01.quiz.questions[0];
    const q1 = linuxPermissions01.quiz.questions[1];
    expect(q0).toBeDefined();
    expect(q1).toBeDefined();

    const result = gradeQuiz(linuxPermissions01, {
      [q0!.id]: q0!.correctOptionId,
      [q1!.id]: "   ",
    });

    expect(result.correctCount).toBe(1);
    expect(result.allCorrect).toBe(false);
    expect(result.questionResults[0]?.status).toBe("correct");
    expect(result.questionResults[1]?.status).toBe("missing");
    expect(result.questionResults[2]?.status).toBe("missing");
  });

  it("marks unrecognized option IDs as unknown_choice", () => {
    const answers: Record<string, string> = {};
    for (const [idx, q] of linuxPermissions01.quiz.questions.entries()) {
      answers[q.id] = idx === 2 ? "z-invalid" : q.correctOptionId;
    }

    const result = gradeQuiz(linuxPermissions01, answers);
    expect(result.correctCount).toBe(4);
    expect(result.allCorrect).toBe(false);
    expect(result.questionResults[2]?.status).toBe("unknown_choice");
    expect(result.questionResults[2]?.selectedOptionId).toBe("z-invalid");
  });
});
