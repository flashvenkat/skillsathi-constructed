import { describe, expect, it } from "vitest";
import {
  applyMisconceptionEvaluation,
  buildLearningImpactReport,
  clearMisconceptionsByTransfer,
  startNewDiagnosticSession,
} from "@/lib/adaptive/engine";
import {
  buildSevenDayRevisionPlan,
  formatRevisionPlanMarkdown,
} from "@/lib/adaptive/revision-planner";
import type { AdaptiveProgressRecord } from "@/lib/types";

const BASE_RECORD: AdaptiveProgressRecord = {
  lessonId: "linux-permissions-01",
  sessionId: "sess-1",
  sessionStartedAt: "2026-12-26T10:00:00.000Z",
  diagnosticScore: 33,
  diagnosticMasteredConcepts: ["rubric-rwx"],
  diagnosticGapConcepts: ["rubric-ugo", "rubric-chmod-640"],
  transferScore: null,
  transferMasteredConcepts: [],
  transferGapConcepts: [],
  misconceptionsDetected: [],
  misconceptionsCorrected: [],
  misconceptionStates: [],
  hintsUsed: 0,
  attempts: 1,
  history: [],
  updatedAt: "2026-12-26T10:00:00.000Z",
};

describe("SkillSathi 5.0 selective misconception lifecycle", () => {
  it("never clears unrelated misconceptions or clears on empty/irrelevant answers", () => {
    // 1. Flag two distinct misconceptions mapped to different rubric criteria
    let rec = applyMisconceptionEvaluation(BASE_RECORD, {
      activeCode: "chmod_777_overprivilege",
      explanationLength: 40,
      evaluationScore: 0,
      metRubricIds: [],
    });
    rec = applyMisconceptionEvaluation(rec, {
      activeCode: "directory_x_missing",
      explanationLength: 40,
      evaluationScore: 0,
      metRubricIds: [],
    });
    expect(rec.misconceptionStates).toHaveLength(2);
    expect(rec.misconceptionStates?.every((m) => m.status === "active")).toBe(true);

    // 2. Empty or short answer CANNOT clear either misconception
    rec = applyMisconceptionEvaluation(rec, {
      activeCode: null,
      explanationLength: 8,
      evaluationScore: 0,
      metRubricIds: ["rubric-chmod-640", "rubric-rwx"],
    });
    expect(rec.misconceptionStates?.every((m) => m.status === "active")).toBe(true);

    // 3. Meaningful explanation meeting ONLY rubric-chmod-640 clears chmod_777_overprivilege
    // while keeping directory_x_missing STRICTLY ACTIVE!
    rec = applyMisconceptionEvaluation(rec, {
      activeCode: null,
      explanationLength: 80,
      evaluationScore: 67,
      metRubricIds: ["rubric-chmod-640"],
    });
    const m777 = rec.misconceptionStates?.find((m) => m.code === "chmod_777_overprivilege");
    const mDirX = rec.misconceptionStates?.find((m) => m.code === "directory_x_missing");
    expect(m777?.status).toBe("corrected");
    expect(m777?.evidenceType).toBe("teach_back_rubric");
    expect(mDirX?.status).toBe("active");

    // 4. Passing rubric-rwx on Transfer Assessment clears directory_x_missing specifically
    rec = clearMisconceptionsByTransfer(rec, ["rubric-rwx"]);
    expect(
      rec.misconceptionStates?.find((m) => m.code === "directory_x_missing")?.status
    ).toBe("corrected");
    expect(
      rec.misconceptionStates?.find((m) => m.code === "directory_x_missing")?.evidenceType
    ).toBe("transfer_check");
  });

  it("increments repeatCount when the same misconception repeats", () => {
    let rec = applyMisconceptionEvaluation(BASE_RECORD, {
      activeCode: "chmod_777_overprivilege",
      explanationLength: 30,
      evaluationScore: 0,
      metRubricIds: [],
    });
    rec = applyMisconceptionEvaluation(rec, {
      activeCode: "chmod_777_overprivilege",
      explanationLength: 35,
      evaluationScore: 0,
      metRubricIds: [],
    });
    expect(rec.misconceptionStates?.[0]?.repeatCount).toBe(2);
    expect(rec.misconceptionStates?.[0]?.status).toBe("active");
  });
});

describe("SkillSathi 5.0 session isolation & stale transfer prevention", () => {
  it("invalidates stale transfer score and archives previous session when diagnostic restarts", () => {
    const completedPrior: AdaptiveProgressRecord = {
      ...BASE_RECORD,
      transferScore: 100,
      transferMasteredConcepts: ["rubric-rwx", "rubric-ugo", "rubric-chmod-640"],
      hintsUsed: 1,
    };

    const next = startNewDiagnosticSession(
      completedPrior,
      "linux-permissions-01",
      {
        lessonId: "linux-permissions-01",
        stage: "diagnostic",
        total: 3,
        correct: 2,
        scorePercent: 67,
        masteredConceptIds: ["rubric-rwx", "rubric-chmod-640"],
        gapConceptIds: ["rubric-ugo"],
        questionResults: [],
      },
      new Date("2026-12-26T12:00:00.000Z")
    );

    expect(next.sessionId).not.toBe(completedPrior.sessionId);
    expect(next.transferScore).toBeNull();
    expect(next.transferMasteredConcepts).toEqual([]);
    expect(next.hintsUsed).toBe(0);
    expect(next.attempts).toBe(2);
    expect(next.history).toHaveLength(1);
    expect(next.history?.[0]?.deltaPoints).toBe(67);

    const impact = buildLearningImpactReport({
      lessonId: "linux-permissions-01",
      adaptive: next,
    });
    expect(impact.deltaPoints).toBeNull();
    expect(impact.historyCount).toBe(1);
  });

  it("distinguishes assisted mastery (hints used) from independent mastery", () => {
    const assisted = buildLearningImpactReport({
      lessonId: "linux-permissions-01",
      adaptive: {
        ...BASE_RECORD,
        transferScore: 100,
        transferMasteredConcepts: ["rubric-rwx", "rubric-ugo", "rubric-chmod-640"],
        hintsUsed: 2,
      },
    });
    expect(assisted.masteryTier).toBe("assisted_correct");

    const independent = buildLearningImpactReport({
      lessonId: "linux-permissions-01",
      adaptive: {
        ...BASE_RECORD,
        transferScore: 100,
        transferMasteredConcepts: ["rubric-rwx", "rubric-ugo", "rubric-chmod-640"],
        hintsUsed: 0,
      },
    });
    expect(independent.masteryTier).toBe("retained_scheduled");
  });
});

describe("SkillSathi 5.0 7-Day Personal Revision Planner (Cowork-unclaimed local)", () => {
  it("generates a privacy-preserving 7-day plan referencing actual weak concepts", () => {
    const plan = buildSevenDayRevisionPlan({
      lessonId: "linux-permissions-01",
      adaptive: BASE_RECORD,
      now: new Date("2026-12-26T12:00:00.000Z"),
    });
    expect(plan.days).toHaveLength(7);
    expect(plan.coworkStatus).toBe("disabled_unclaimed");
    expect(plan.source).toBe("local_deterministic");
    expect(plan.weakConcepts).toContain("Owner / Group / Others scope");
    const md = formatRevisionPlanMarkdown(plan);
    expect(md).toContain("Day 1:");
    expect(md).toContain("Day 7:");
    expect(md).toContain("unclaimed/disabled");
  });
});
