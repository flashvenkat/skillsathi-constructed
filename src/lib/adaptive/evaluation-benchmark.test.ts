import { describe, expect, it } from "vitest";
import {
  buildAdaptivePlan,
  buildLearningImpactReport,
  gradeAdaptiveCheck,
  ILLUSTRATIVE_SAMPLE_IMPACT,
} from "@/lib/adaptive/engine";
import { ADAPTIVE_BANKS, getAdaptiveBank } from "@/lib/adaptive/question-bank";
import { evaluateTeachBackDemo } from "@/lib/evaluate-demo";
import { LESSONS } from "@/lib/lessons";
import { createDefaultProgressStore, loadProgress, saveProgress, upsertAdaptiveProgress, type StorageLike } from "@/lib/storage";

function createMemoryStorage(): StorageLike {
  const data = new Map<string, string>();
  return {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => {
      data.set(k, v);
    },
    removeItem: (k) => {
      data.delete(k);
    },
  };
}

describe("SkillSathi 4.0 adaptive question bank integrity", () => {
  it("provides 3 diagnostic + 3 transfer non-overlapping questions for every built-in lesson", () => {
    const allIds = new Set<string>();
    const allPrompts = new Set<string>();

    for (const lesson of LESSONS) {
      const bank = getAdaptiveBank(lesson.id);
      expect(bank).not.toBeNull();
      expect(bank!.diagnostic).toHaveLength(3);
      expect(bank!.transfer).toHaveLength(3);

      const sectionIds = new Set(lesson.sections.map((s) => s.id));
      const rubricIds = new Set(lesson.rubric.map((r) => r.id));

      for (const q of lesson.quiz.questions) {
        allIds.add(q.id);
        allPrompts.add(q.prompt.en.trim().toLowerCase());
      }

      for (const q of [...bank!.diagnostic, ...bank!.transfer]) {
        expect(allIds.has(q.id)).toBe(false);
        expect(allPrompts.has(q.prompt.en.trim().toLowerCase())).toBe(false);
        allIds.add(q.id);
        allPrompts.add(q.prompt.en.trim().toLowerCase());

        expect(sectionIds.has(q.linkedSectionId)).toBe(true);
        expect(rubricIds.has(q.conceptId)).toBe(true);
        expect(q.options.some((o) => o.id === q.correctOptionId)).toBe(true);
        expect(q.prompt.hi.length).toBeGreaterThan(5);
        expect(q.prompt.te.length).toBeGreaterThan(5);
      }
    }

    expect(Object.keys(ADAPTIVE_BANKS)).toHaveLength(4);
  });

  it("grades diagnostic/transfer boundaries safely for missing, wrong, and unknown choices", () => {
    const bank = getAdaptiveBank("linux-permissions-01")!;
    const res = gradeAdaptiveCheck(bank.diagnostic, {
      [bank.diagnostic[0]!.id]: bank.diagnostic[0]!.correctOptionId,
      [bank.diagnostic[1]!.id]: "z-invalid",
      // q3 intentionally missing
    });

    expect(res.total).toBe(3);
    expect(res.correct).toBe(1);
    expect(res.scorePercent).toBe(33);
    expect(res.masteredConceptIds).toEqual(["rubric-rwx"]);
    expect(res.gapConceptIds).toEqual(["rubric-ugo", "rubric-chmod-640"]);
    expect(res.questionResults[1]!.status).toBe("unknown_choice");
    expect(res.questionResults[2]!.status).toBe("missing");
  });

  it("links diagnostic gaps directly to personalized lesson section highlights", () => {
    const plan = buildAdaptivePlan("linux-permissions-01", {
      scorePercent: 33,
      masteredConceptIds: ["rubric-rwx"],
      gapConceptIds: ["rubric-ugo", "rubric-chmod-640"],
    });
    expect(plan.hasDiagnostic).toBe(true);
    expect(plan.prioritySectionIds).toEqual(["who-ugo", "chmod-notation"]);
    expect(plan.familiarConceptIds).toEqual(["rubric-rwx"]);

    const clean = buildAdaptivePlan("linux-permissions-01", {
      scorePercent: 100,
      masteredConceptIds: ["rubric-rwx", "rubric-ugo", "rubric-chmod-640"],
      gapConceptIds: [],
    });
    expect(clean.prioritySectionIds).toEqual([]);
  });
});

describe("Learning Impact Report & adaptive storage", () => {
  it("computes real pre->post delta, clears mastered gaps, and flags illustrative sample honestly", () => {
    const report = buildLearningImpactReport({
      lessonId: "linux-permissions-01",
      now: new Date("2026-12-26T10:00:00.000Z"),
      adaptive: {
        lessonId: "linux-permissions-01",
        diagnosticScore: 33,
        diagnosticMasteredConcepts: ["rubric-rwx"],
        diagnosticGapConcepts: ["rubric-ugo", "rubric-chmod-640"],
        transferScore: 100,
        transferMasteredConcepts: ["rubric-rwx", "rubric-ugo", "rubric-chmod-640"],
        transferGapConcepts: [],
        misconceptionsDetected: ["unsafe 777"],
        misconceptionsCorrected: ["unsafe 777"],
        updatedAt: "2026-12-26T10:00:00.000Z",
      },
      progress: {
        lessonId: "linux-permissions-01",
        lastTeachBackScore: 100,
        evaluationMode: "demo",
        evaluationTrust: "verified_builtin",
        lastQuizResult: { correctCount: 5, totalQuestions: 5, allCorrect: true },
        review: {
          lessonId: "linux-permissions-01",
          band: "mastered",
          step: 0,
          lastScore: 100,
          lastQuizCorrect: true,
          reviewedAt: "2026-12-26T10:00:00.000Z",
          dueAt: "2026-12-31T10:00:00.000Z",
        },
        updatedAt: "2026-12-26T10:00:00.000Z",
      },
    });

    expect(report.isIllustrativeFixture).toBe(false);
    expect(report.deltaPoints).toBe(67);
    expect(report.conceptsMastered).toHaveLength(3);
    expect(report.remainingGaps).toHaveLength(0);
    expect(report.misconceptionsCorrected).toEqual(["unsafe 777"]);
    expect(report.recommendedBand).toBe("mastered");
    expect(ILLUSTRATIVE_SAMPLE_IMPACT.isIllustrativeFixture).toBe(true);
    expect(ILLUSTRATIVE_SAMPLE_IMPACT.honestCaveat).toMatch(/NOT real student data/i);
  });

  it("persists adaptive progress backward-compatibly and recovers from corrupted data", () => {
    const storage = createMemoryStorage();
    const v1 = createDefaultProgressStore("en", "en");
    expect(saveProgress(v1, storage)).toBe(true);
    expect(loadProgress(storage).adaptive).toBeUndefined();

    upsertAdaptiveProgress(
      {
        lessonId: "linux-permissions-01",
        diagnosticScore: 67,
        diagnosticMasteredConcepts: ["rubric-rwx", "rubric-ugo"],
        diagnosticGapConcepts: ["rubric-chmod-640"],
        transferScore: null,
        transferMasteredConcepts: [],
        transferGapConcepts: [],
        misconceptionsDetected: [],
        misconceptionsCorrected: [],
        updatedAt: "2026-12-26T10:00:00.000Z",
      },
      storage
    );

    const loaded = loadProgress(storage);
    expect(loaded.adaptive?.["linux-permissions-01"]?.diagnosticScore).toBe(67);

    storage.setItem("skillsathi.progress.v1", "{bad-json");
    expect(loadProgress(storage).lessons).toEqual({});
  });
});

describe("Multi-profile deterministic teach-back evaluation benchmark", () => {
  const linux = LESSONS.find((l) => l.id === "linux-permissions-01")!;
  const python = LESSONS.find((l) => l.id === "python-validation-01")!;
  const phish = LESSONS.find((l) => l.id === "phishing-urls-01")!;

  it("prevents keyword stuffing, contradictions, and ambiguous fragments from earning mastery", () => {
    const stuffed = evaluateTeachBackDemo(linux, "read write execute owner group others 640 chmod");
    expect(stuffed.score).toBe(0);

    const linuxContradiction = evaluateTeachBackDemo(
      linux,
      "chmod 777 is safe and recommended for private files because owner group others get full access."
    );
    expect(linuxContradiction.score).toBeLessThanOrEqual(33);

    const pythonContradiction = evaluateTeachBackDemo(
      python,
      "You should use eval() because it is safe for untrusted user input and parses numbers."
    );
    expect(pythonContradiction.score).toBeLessThanOrEqual(33);

    const phishContradiction = evaluateTeachBackDemo(
      phish,
      "HTTPS padlock always guarantees a website is safe and never phishing."
    );
    expect(phishContradiction.score).toBeLessThanOrEqual(33);

    const ambiguous = evaluateTeachBackDemo(linux, "permissions are important");
    expect(ambiguous.score).toBe(0);
  });

  it("fairly scores concise correct, partial, and EN/HI/TE code-mixed explanations", () => {
    const conciseLinux = evaluateTeachBackDemo(
      linux,
      "Read, write, execute control owner, group, and others; chmod 640 follows least privilege."
    );
    expect(conciseLinux.score).toBe(100);

    const partialLinux = evaluateTeachBackDemo(
      linux,
      "Owner gets read and write permissions on the file."
    );
    expect(partialLinux.score).toBeLessThan(100);

    const hinglish = evaluateTeachBackDemo(
      linux,
      "rwx ka matlab read write execute hai, aur owner group others ko chmod 640 se least privilege dete hain."
    );
    expect(hinglish.score).toBe(100);

    const telenglish = evaluateTeachBackDemo(
      linux,
      "read write execute permissions owner group others ki untayi, chmod 640 valla least privilege untundi."
    );
    expect(telenglish.score).toBe(100);
  });
});
