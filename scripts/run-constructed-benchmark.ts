import fs from "node:fs";
import path from "node:path";
import { computeOhmsLaw } from "../src/components/playgrounds/OhmsLawCircuitLab";
import { buildAdaptivePlan } from "../src/lib/adaptive/engine";
import { buildExplainableRecommendations } from "../src/lib/adaptive/concept-graph";
import { evaluateTeachBackDemo } from "../src/lib/evaluate-demo";
import { getLessonById } from "../src/lib/lessons";
import { evaluateWithPrism } from "../src/lib/sarvam/prism";

interface TeachBackCase {
  id: string;
  lessonId: string;
  category: string;
  input: string;
  expectedScoreMin: number;
  expectedScoreMax: number;
  expectedMisconception: string;
  expectedStuffed: boolean;
}

interface MathCircuitCase {
  id: string;
  voltage: number;
  resistance: number;
  expectValid: boolean;
  expectShort: boolean;
  expectedCurrentAmps: number | null;
  expectedOverWattage: boolean;
}

interface TransferRecCase {
  id: string;
  lessonId: string;
  dxMissedConcept: string;
  expectedSectionId: string;
  expectedRecTarget: string;
}

/**
 * Naive keyword-overlap baseline (no anti-stuffing, no contradiction/misconception guard).
 */
function naiveBaselineScore(lessonId: string, input: string): number {
  const lesson = getLessonById(lessonId);
  if (!lesson) return 0;
  const lower = input.toLowerCase();
  let hits = 0;
  for (const r of lesson.rubric) {
    if (r.conceptStems.some((s) => s.length > 1 && lower.includes(s.toLowerCase()))) {
      hits += 1;
    }
  }
  if (hits === 0) return 0;
  if (hits === 1) return 33;
  if (hits === 2) return 67;
  return 100;
}

async function main() {
  const raw = fs.readFileSync(
    path.join(process.cwd(), "CONSTRUCTED_2026", "benchmark_cases.json"),
    "utf-8"
  );
  const data = JSON.parse(raw) as {
    teachBackCases: TeachBackCase[];
    mathCircuitCases: MathCircuitCase[];
    transferAndRecommendationCases: TransferRecCase[];
  };

  const t0 = performance.now();

  let tbPassed = 0;
  let baselinePassed = 0;
  let misconceptionTP = 0;
  let misconceptionFP = 0;
  let misconceptionFN = 0;
  let stuffingRejected = 0;
  let stuffingTotal = 0;
  let baselineStuffingRejected = 0;

  for (const tc of data.teachBackCases) {
    const lesson = getLessonById(tc.lessonId)!;
    const evalRes = evaluateTeachBackDemo(lesson, tc.input);
    const prismRes = await evaluateWithPrism(lesson, "en", tc.input, {
      liveEnabledOverride: false,
    });
    const baseScore = naiveBaselineScore(tc.lessonId, tc.input);

    const scoreOk =
      evalRes.score >= tc.expectedScoreMin && evalRes.score <= tc.expectedScoreMax;
    const miscOk = prismRes.diagnostic.misconception.code === tc.expectedMisconception;

    if (scoreOk && miscOk) tbPassed += 1;
    if (
      baseScore >= tc.expectedScoreMin &&
      baseScore <= tc.expectedScoreMax &&
      tc.expectedMisconception === "none"
    ) {
      baselinePassed += 1;
    }

    if (tc.expectedMisconception !== "none") {
      if (prismRes.diagnostic.misconception.code === tc.expectedMisconception) {
        misconceptionTP += 1;
      } else {
        misconceptionFN += 1;
      }
    } else if (prismRes.diagnostic.misconception.code !== "none") {
      misconceptionFP += 1;
    }

    if (tc.expectedStuffed) {
      stuffingTotal += 1;
      if (evalRes.score === 0) stuffingRejected += 1;
      if (baseScore === 0) baselineStuffingRejected += 1;
    }
  }

  let mathPassed = 0;
  for (const mc of data.mathCircuitCases) {
    const res = computeOhmsLaw(mc.voltage, mc.resistance);
    const currentOk =
      mc.expectedCurrentAmps === null
        ? res.currentAmps === null
        : res.currentAmps !== null && Math.abs(res.currentAmps - mc.expectedCurrentAmps) < 1e-4;
    if (
      res.valid === mc.expectValid &&
      res.isShortCircuit === mc.expectShort &&
      res.overWattage === mc.expectedOverWattage &&
      currentOk
    ) {
      mathPassed += 1;
    }
  }

  let recPassed = 0;
  for (const rc of data.transferAndRecommendationCases) {
    const plan = buildAdaptivePlan(rc.lessonId, {
      scorePercent: 67,
      masteredConceptIds: [],
      gapConceptIds: [rc.dxMissedConcept],
    });
    const recs = buildExplainableRecommendations(
      rc.lessonId,
      {
        lessonId: rc.lessonId,
        sessionId: "bench-sess",
        sessionStartedAt: "2026-12-26T00:00:00.000Z",
        diagnosticScore: 67,
        diagnosticMasteredConcepts: [],
        diagnosticGapConcepts: [rc.dxMissedConcept],
        transferScore: null,
        transferMasteredConcepts: [],
        transferGapConcepts: [],
        misconceptionsDetected: [],
        misconceptionsCorrected: [],
        misconceptionStates: [],
        hintsUsed: 0,
        attempts: 1,
        history: [],
        updatedAt: "2026-12-26T00:00:00.000Z",
      },
      null
    );
    const sectionOk = plan.prioritySectionIds.includes(rc.expectedSectionId);
    const recOk = recs.some((r) => r.targetTab === rc.expectedRecTarget);
    if (sectionOk && recOk) recPassed += 1;
  }

  const elapsedMs = (performance.now() - t0).toFixed(2);
  const totalCases =
    data.teachBackCases.length +
    data.mathCircuitCases.length +
    data.transferAndRecommendationCases.length;
  const totalPassed = tbPassed + mathPassed + recPassed;

  console.log(
    JSON.stringify(
      {
        totalCases,
        totalPassed,
        teachBack: { total: data.teachBackCases.length, proposedPassed: tbPassed, baselinePassed },
        misconceptions: { tp: misconceptionTP, fp: misconceptionFP, fn: misconceptionFN },
        antiStuffing: { total: stuffingTotal, proposedRejected: stuffingRejected, baselineRejected: baselineStuffingRejected },
        mathCircuit: { total: data.mathCircuitCases.length, passed: mathPassed },
        recommendations: { total: data.transferAndRecommendationCases.length, passed: recPassed },
        elapsedMs: Number(elapsedMs),
      },
      null,
      2
    )
  );

  if (totalPassed !== totalCases) {
    process.exitCode = 1;
  }
}

main();
