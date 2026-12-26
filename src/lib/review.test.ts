import { describe, expect, it } from "vitest";
import { scheduleReview, type ReviewState } from "@/lib/review";

const BASE_NOW = new Date("2026-12-25T10:00:00.000Z");

function addDaysIso(base: Date, days: number): string {
  return new Date(base.getTime() + days * 24 * 60 * 60 * 1000).toISOString();
}

describe("scheduleReview", () => {
  it("schedules immediate review (0 days) for score < 50 (boundary 49.99)", () => {
    const state = scheduleReview({
      lessonId: "linux-permissions-01",
      score: 49.99,
      quizCorrect: true,
      now: BASE_NOW,
    });
    expect(state.band).toBe("relearn");
    expect(state.step).toBe(0);
    expect(state.dueAt).toBe(addDaysIso(BASE_NOW, 0));
  });

  it("schedules immediate review when quizCorrect is false even if score is 100", () => {
    const state = scheduleReview({
      lessonId: "linux-permissions-01",
      score: 100,
      quizCorrect: false,
      now: BASE_NOW,
    });
    expect(state.band).toBe("relearn");
    expect(state.step).toBe(0);
    expect(state.dueAt).toBe(addDaysIso(BASE_NOW, 0));
  });

  it("schedules consolidate band (1, 3, 7 days) at boundaries 50 and 79.99", () => {
    const at50 = scheduleReview({
      lessonId: "linux-permissions-01",
      score: 50,
      quizCorrect: true,
      now: BASE_NOW,
    });
    expect(at50.band).toBe("consolidate");
    expect(at50.step).toBe(0);
    expect(at50.dueAt).toBe(addDaysIso(BASE_NOW, 1));

    const at79 = scheduleReview({
      lessonId: "linux-permissions-01",
      score: 79.99,
      quizCorrect: true,
      previous: at50,
      now: BASE_NOW,
    });
    expect(at79.band).toBe("consolidate");
    expect(at79.step).toBe(1);
    expect(at79.dueAt).toBe(addDaysIso(BASE_NOW, 3));

    const step3 = scheduleReview({
      lessonId: "linux-permissions-01",
      score: 75,
      quizCorrect: true,
      previous: at79,
      now: BASE_NOW,
    });
    expect(step3.step).toBe(2);
    expect(step3.dueAt).toBe(addDaysIso(BASE_NOW, 7));
  });

  it("schedules mastered band (5, 14, 30 days) at boundaries 80 and 100", () => {
    const step0 = scheduleReview({
      lessonId: "linux-permissions-01",
      score: 80,
      quizCorrect: true,
      now: BASE_NOW,
    });
    expect(step0.band).toBe("mastered");
    expect(step0.step).toBe(0);
    expect(step0.dueAt).toBe(addDaysIso(BASE_NOW, 5));

    const step1 = scheduleReview({
      lessonId: "linux-permissions-01",
      score: 90,
      quizCorrect: true,
      previous: step0,
      now: BASE_NOW,
    });
    expect(step1.step).toBe(1);
    expect(step1.dueAt).toBe(addDaysIso(BASE_NOW, 14));

    const step2 = scheduleReview({
      lessonId: "linux-permissions-01",
      score: 100,
      quizCorrect: true,
      previous: step1,
      now: BASE_NOW,
    });
    expect(step2.step).toBe(2);
    expect(step2.dueAt).toBe(addDaysIso(BASE_NOW, 30));
  });

  it("caps progression at the final step (including high prior step like 99)", () => {
    const highStepPrev: ReviewState = {
      lessonId: "linux-permissions-01",
      band: "mastered",
      step: 99,
      lastScore: 95,
      lastQuizCorrect: true,
      reviewedAt: BASE_NOW.toISOString(),
      dueAt: addDaysIso(BASE_NOW, 30),
    };

    const next = scheduleReview({
      lessonId: "linux-permissions-01",
      score: 95,
      quizCorrect: true,
      previous: highStepPrev,
      now: BASE_NOW,
    });
    expect(next.band).toBe("mastered");
    expect(next.step).toBe(2);
    expect(next.dueAt).toBe(addDaysIso(BASE_NOW, 30));
  });

  it("resets progression step to 0 when mastery band or lesson changes", () => {
    const consolidateStep2: ReviewState = {
      lessonId: "linux-permissions-01",
      band: "consolidate",
      step: 2,
      lastScore: 70,
      lastQuizCorrect: true,
      reviewedAt: BASE_NOW.toISOString(),
      dueAt: addDaysIso(BASE_NOW, 7),
    };

    const bandChanged = scheduleReview({
      lessonId: "linux-permissions-01",
      score: 85,
      quizCorrect: true,
      previous: consolidateStep2,
      now: BASE_NOW,
    });
    expect(bandChanged.band).toBe("mastered");
    expect(bandChanged.step).toBe(0);
    expect(bandChanged.dueAt).toBe(addDaysIso(BASE_NOW, 5));

    const lessonChanged = scheduleReview({
      lessonId: "python-input-validation-01",
      score: 70,
      quizCorrect: true,
      previous: consolidateStep2,
      now: BASE_NOW,
    });
    expect(lessonChanged.band).toBe("consolidate");
    expect(lessonChanged.step).toBe(0);
    expect(lessonChanged.dueAt).toBe(addDaysIso(BASE_NOW, 1));
  });

  it("throws on invalid scores and invalid dates", () => {
    expect(() =>
      scheduleReview({
        lessonId: "linux-permissions-01",
        score: -1,
        quizCorrect: true,
        now: BASE_NOW,
      })
    ).toThrow();

    expect(() =>
      scheduleReview({
        lessonId: "linux-permissions-01",
        score: 101,
        quizCorrect: true,
        now: BASE_NOW,
      })
    ).toThrow();

    expect(() =>
      scheduleReview({
        lessonId: "linux-permissions-01",
        score: Number.NaN,
        quizCorrect: true,
        now: BASE_NOW,
      })
    ).toThrow();

    expect(() =>
      scheduleReview({
        lessonId: "linux-permissions-01",
        score: 80,
        quizCorrect: true,
        now: new Date("invalid-date"),
      })
    ).toThrow();
  });
});
