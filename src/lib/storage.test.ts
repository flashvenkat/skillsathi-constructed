import { describe, expect, it } from "vitest";
import {
  loadProgress,
  resetProgress,
  upsertLessonProgress,
  type StorageLike,
} from "@/lib/storage";
import type { LessonProgressRecord } from "@/lib/types";

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

describe("local progress storage", () => {
  it("persists and reloads numeric progress without raw transcripts", () => {
    const storage = createMemoryStorage();
    const record: LessonProgressRecord = {
      lessonId: "linux-permissions-01",
      lastTeachBackScore: 100,
      lastQuizResult: {
        correctCount: 5,
        totalQuestions: 5,
        allCorrect: true,
      },
      review: {
        lessonId: "linux-permissions-01",
        band: "mastered",
        step: 0,
        lastScore: 100,
        lastQuizCorrect: true,
        reviewedAt: "2026-12-25T10:00:00.000Z",
        dueAt: "2026-12-30T10:00:00.000Z",
      },
      updatedAt: "2026-12-25T10:00:00.000Z",
    };

    upsertLessonProgress(record, "te", storage);
    const loaded = loadProgress(storage);

    expect(loaded.language).toBe("te");
    expect(loaded.lessons["linux-permissions-01"]?.review.band).toBe(
      "mastered"
    );
  });

  it("resets corrupted storage to defaults and clears on resetProgress", () => {
    const storage = createMemoryStorage();
    storage.setItem("skillsathi.progress.v1", "{bad-json");

    const fallback = loadProgress(storage);
    expect(fallback.lessons).toEqual({});

    const cleared = resetProgress(storage);
    expect(cleared.lessons).toEqual({});
  });
});
