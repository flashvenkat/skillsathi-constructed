import { describe, expect, it } from "vitest";
import { linuxPermissions01 } from "@/lib/lessons/linux-permissions-01";
import { validateLesson } from "@/lib/lessons/schema";

describe("linuxPermissions01 lesson integrity", () => {
  it("passes LessonSchema and referential integrity validation", () => {
    const result = validateLesson(linuxPermissions01);
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
  });

  it("includes 5 quiz questions and a 3-part teach-back rubric", () => {
    expect(linuxPermissions01.quiz.questions).toHaveLength(5);
    expect(linuxPermissions01.rubric).toHaveLength(3);
  });

  it("rejects invalid lesson payloads with missing localized fields or bad answer keys", () => {
    const broken = {
      ...linuxPermissions01,
      quiz: {
        id: "broken-quiz",
        questions: linuxPermissions01.quiz.questions.map((q, idx) =>
          idx === 0 ? { ...q, correctOptionId: "non-existent-option" } : q
        ),
      },
    };
    const result = validateLesson(broken);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes("correctOptionId"))).toBe(true);
  });
});
