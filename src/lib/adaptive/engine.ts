import { getAdaptiveBank, type AdaptiveQuestion } from "@/lib/adaptive/question-bank";
import { scheduleReview, type ReviewBand } from "@/lib/review";

export interface AdaptiveCheckResult {
  lessonId: string;
  stage: "diagnostic" | "transfer";
  total: number;
  correct: number;
  scorePercent: number;
  masteredConceptIds: string[];
  gapConceptIds: string[];
  questionResults: Array<{
    questionId: string;
    conceptId: string;
    linkedSectionId: string;
    status: "correct" | "incorrect" | "missing" | "unknown_choice";
    selectedOptionId: string | null;
    correctOptionId: string;
  }>;
}

export function gradeAdaptiveCheck(
  questions: readonly AdaptiveQuestion[],
  answers: Record<string, string | undefined>
): AdaptiveCheckResult {
  const first = questions[0];
  const lessonId = first?.lessonId ?? "";
  const stage = first?.stage ?? "diagnostic";

  const masteredConceptIds: string[] = [];
  const gapConceptIds: string[] = [];
  let correct = 0;

  const questionResults = questions.map((q) => {
    const raw = answers[q.id];
    const validIds = new Set(q.options.map((o) => o.id));
    let status: "correct" | "incorrect" | "missing" | "unknown_choice";
    let selectedOptionId: string | null = null;

    if (!raw || raw.trim().length === 0) {
      status = "missing";
    } else if (!validIds.has(raw)) {
      status = "unknown_choice";
      selectedOptionId = raw;
    } else if (raw === q.correctOptionId) {
      status = "correct";
      selectedOptionId = raw;
      correct += 1;
    } else {
      status = "incorrect";
      selectedOptionId = raw;
    }

    if (status === "correct") {
      if (!masteredConceptIds.includes(q.conceptId)) masteredConceptIds.push(q.conceptId);
    } else if (!gapConceptIds.includes(q.conceptId)) {
      gapConceptIds.push(q.conceptId);
    }

    return {
      questionId: q.id,
      conceptId: q.conceptId,
      linkedSectionId: q.linkedSectionId,
      status,
      selectedOptionId,
      correctOptionId: q.correctOptionId,
    };
  });

  const total = questions.length;
  const scorePercent = total === 0 ? 0 : Math.round((correct / total) * 100);

  return {
    lessonId,
    stage,
    total,
    correct,
    scorePercent,
    masteredConceptIds,
    gapConceptIds,
    questionResults,
  };
}

export interface AdaptiveLessonPlan {
  lessonId: string;
  hasDiagnostic: boolean;
  priorityConceptIds: string[];
  prioritySectionIds: string[];
  familiarConceptIds: string[];
  summary: string;
}

export function buildAdaptivePlan(
  lessonId: string,
  diagnostic: { masteredConceptIds: string[]; gapConceptIds: string[]; scorePercent: number } | null | undefined
): AdaptiveLessonPlan {
  const bank = getAdaptiveBank(lessonId);
  if (!diagnostic || !bank) {
    return {
      lessonId,
      hasDiagnostic: false,
      priorityConceptIds: [],
      prioritySectionIds: [],
      familiarConceptIds: [],
      summary: "Take the quick 3-question diagnostic first to personalize lesson highlights.",
    };
  }

  const prioritySectionIds = bank.diagnostic
    .filter((q) => diagnostic.gapConceptIds.includes(q.conceptId))
    .map((q) => q.linkedSectionId);

  const uniqueSections = Array.from(new Set(prioritySectionIds));

  const summary =
    diagnostic.gapConceptIds.length === 0
      ? `Diagnostic ${diagnostic.scorePercent}/100 — all 3 core concepts look familiar. Skim the highlights and jump to the lab & transfer check.`
      : `Diagnostic ${diagnostic.scorePercent}/100 — focus first on the ${diagnostic.gapConceptIds.length} highlighted concept(s) below before Teach-Back.`;

  return {
    lessonId,
    hasDiagnostic: true,
    priorityConceptIds: diagnostic.gapConceptIds,
    prioritySectionIds: uniqueSections,
    familiarConceptIds: diagnostic.masteredConceptIds,
    summary,
  };
}

import type {
  AdaptiveHistoryEntry,
  AdaptiveProgressRecord,
  LessonProgressRecord,
  LocalizedText,
  MisconceptionState,
} from "@/lib/types";

export type AdaptiveSessionRecord = AdaptiveProgressRecord;

export type MasteryTier =
  | "not_started"
  | "lesson_viewed"
  | "developing"
  | "assisted_correct"
  | "independent_mastery"
  | "retained_scheduled";

export function createSessionId(now: Date = new Date()): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `sess-${now.getTime()}-${rand}`;
}

export function mapMisconceptionToRubric(code: string, lessonId: string): string {
  if (code === "chmod_777_overprivilege" || code === "secrets_group_readable") {
    return "rubric-chmod-640";
  }
  if (code === "directory_x_missing") {
    return "rubric-rwx";
  }
  if (code === "python_eval_safe" || code === "eval_unsafe") {
    return "rubric-py-no-eval";
  }
  if (code === "phishing_https_myth" || code === "https_guarantee" || code === "https_means_safe") {
    return "rubric-phish-https";
  }
  if (code === "ohms_resistance_increases_current" || code === "ohms_current_consumed") {
    return "rubric-ohms-causality";
  }
  if (code === "ohms_voltage_current_confused") {
    return "rubric-ohms-formula";
  }
  if (code === "ohms_unit_mismatch") {
    return "rubric-ohms-units-power";
  }
  if (lessonId === "python-validation-01") return "rubric-py-no-eval";
  if (lessonId === "phishing-urls-01") return "rubric-phish-https";
  if (lessonId === "ohms-law-01") return "rubric-ohms-causality";
  return "rubric-chmod-640";
}

export function startNewDiagnosticSession(
  prev: AdaptiveProgressRecord | null,
  lessonId: string,
  diagnostic: AdaptiveCheckResult,
  now: Date = new Date()
): AdaptiveProgressRecord {
  const iso = now.toISOString();
  const prevHistory: AdaptiveHistoryEntry[] = prev?.history ? [...prev.history] : [];

  // Archive previous session if it had a diagnostic or transfer score (never fake deltas across sessions)
  if (prev && (prev.diagnosticScore !== null || prev.transferScore !== null)) {
    prevHistory.unshift({
      sessionId: prev.sessionId ?? createSessionId(new Date(prev.updatedAt)),
      completedAt: prev.updatedAt,
      diagnosticScore: prev.diagnosticScore,
      transferScore: prev.transferScore,
      deltaPoints:
        prev.diagnosticScore !== null && prev.transferScore !== null
          ? prev.transferScore - prev.diagnosticScore
          : null,
      hintsUsed: prev.hintsUsed ?? 0,
    });
  }

  const activeStates = (prev?.misconceptionStates ?? []).filter((m) => m.status === "active");

  return {
    lessonId,
    sessionId: createSessionId(now),
    sessionStartedAt: iso,
    diagnosticScore: diagnostic.scorePercent,
    diagnosticMasteredConcepts: diagnostic.masteredConceptIds,
    diagnosticGapConcepts: diagnostic.gapConceptIds,
    // CRITICAL FIX: starting a new diagnostic invalidates any stale prior transfer assessment!
    transferScore: null,
    transferMasteredConcepts: [],
    transferGapConcepts: [],
    misconceptionsDetected: activeStates.map((m) => m.label),
    misconceptionsCorrected: (prev?.misconceptionStates ?? [])
      .filter((m) => m.status === "corrected")
      .map((m) => m.label),
    misconceptionStates: prev?.misconceptionStates ?? [],
    hintsUsed: 0,
    attempts: (prev?.attempts ?? 0) + 1,
    history: prevHistory.slice(0, 20),
    updatedAt: iso,
  };
}

/**
 * STRICT selective misconception state transition:
 * - Flagging a misconception records it as "active" (increments repeatCount if already present).
 * - Clearing a misconception NEVER wipes unrelated misconceptions!
 * - Clearing requires meaningful evidence: non-empty explanation (>= 20 chars),
 *   score >= 33 (not stuffed/contradictory), AND the misconception's linked rubric ID
 *   is explicitly present in `metRubricIds`.
 */
export function applyMisconceptionEvaluation(
  prev: AdaptiveProgressRecord,
  event: {
    activeCode: string | null;
    activeLabel?: string;
    explanationLength: number;
    evaluationScore: number;
    metRubricIds: string[];
    now?: Date;
  }
): AdaptiveProgressRecord {
  const nowIso = (event.now ?? new Date()).toISOString();
  const states: MisconceptionState[] = (prev.misconceptionStates ?? []).map((s) => ({ ...s }));

  // 1. Flag newly detected / repeated misconception
  if (event.activeCode && event.activeCode !== "none") {
    const label = event.activeLabel?.trim() || event.activeCode.replace(/_/g, " ");
    const existing = states.find((s) => s.code === event.activeCode);
    if (existing) {
      existing.status = "active";
      existing.repeatCount += 1;
      existing.detectedAt = nowIso;
    } else {
      states.push({
        code: event.activeCode,
        label,
        linkedRubricId: mapMisconceptionToRubric(event.activeCode, prev.lessonId),
        status: "active",
        detectedAt: nowIso,
        repeatCount: 1,
      });
    }
  } else {
    // 2. Selective clearing ONLY when meaningful evidence meets the linked rubric criterion
    const hasMeaningfulEvidence =
      event.explanationLength >= 20 &&
      event.evaluationScore >= 33 &&
      event.metRubricIds.length > 0;

    if (hasMeaningfulEvidence) {
      const metSet = new Set(event.metRubricIds);
      for (const st of states) {
        if (st.status === "active" && metSet.has(st.linkedRubricId)) {
          st.status = "corrected";
          st.correctedAt = nowIso;
          st.evidenceType = "teach_back_rubric";
        }
      }
    }
  }

  return {
    ...prev,
    misconceptionStates: states,
    misconceptionsDetected: states.map((s) => s.label),
    misconceptionsCorrected: states.filter((s) => s.status === "corrected").map((s) => s.label),
    updatedAt: nowIso,
  };
}

export function clearMisconceptionsByTransfer(
  prev: AdaptiveProgressRecord,
  masteredConceptIds: string[],
  now: Date = new Date()
): AdaptiveProgressRecord {
  const mastered = new Set(masteredConceptIds);
  const nowIso = now.toISOString();
  const states: MisconceptionState[] = (prev.misconceptionStates ?? []).map((st) => {
    if (st.status === "active" && mastered.has(st.linkedRubricId)) {
      return {
        ...st,
        status: "corrected" as const,
        correctedAt: nowIso,
        evidenceType: "transfer_check" as const,
      };
    }
    return st;
  });

  return {
    ...prev,
    misconceptionStates: states,
    misconceptionsDetected: states.map((s) => s.label),
    misconceptionsCorrected: states.filter((s) => s.status === "corrected").map((s) => s.label),
    updatedAt: nowIso,
  };
}

export function computeMasteryTier(input: {
  diagnosticScore: number | null;
  transferScore: number | null;
  lessonQuizAllCorrect: boolean;
  hintsUsed: number;
  activeMisconceptionCount: number;
  reviewBand: ReviewBand | null;
}): MasteryTier {
  if (input.reviewBand === "mastered" && input.activeMisconceptionCount === 0 && input.transferScore === 100 && input.hintsUsed === 0) {
    return "retained_scheduled";
  }
  if (input.transferScore === 100 && input.activeMisconceptionCount === 0) {
    return input.hintsUsed > 0 ? "assisted_correct" : "independent_mastery";
  }
  if (input.transferScore !== null || input.lessonQuizAllCorrect) {
    return "developing";
  }
  if (input.diagnosticScore !== null) {
    return "lesson_viewed";
  }
  return "not_started";
}

export interface LearningImpactReport {
  lessonId: string;
  sessionId: string | null;
  isIllustrativeFixture: boolean;
  diagnosticScore: number | null;
  lessonQuizScore: number | null;
  teachBackScore: number | null;
  transferScore: number | null;
  deltaPoints: number | null;
  hintsUsed: number;
  attempts: number;
  masteryTier: MasteryTier;
  sessionDurationSeconds: number | null;
  historyCount: number;
  conceptsMastered: string[];
  misconceptionsDetected: string[];
  activeMisconceptions: string[];
  misconceptionsCorrected: string[];
  remainingGaps: string[];
  recommendedBand: ReviewBand | null;
  recommendedIntervalLabel: string;
  scoringFormula: string;
  honestCaveat: string;
}

const CONCEPT_LABELS: Record<string, string> = {
  "rubric-rwx": "Read / Write / Execute bits",
  "rubric-ugo": "Owner / Group / Others scope",
  "rubric-chmod-640": "Least-privilege chmod choice",
  "rubric-py-parse": "Safe type parsing & range checks",
  "rubric-py-allowlist": "Allowlist over blocklist",
  "rubric-py-no-eval": "Rejecting eval() on untrusted input",
  "rubric-phish-domain": "Reading the real registrable domain",
  "rubric-phish-https": "HTTPS padlock myth & lookalikes",
  "rubric-phish-tricks": "Urgency cues & shortened URLs",
};

export function labelConcept(id: string): string {
  return CONCEPT_LABELS[id] ?? id;
}

export function buildLearningImpactReport(input: {
  lessonId: string;
  adaptive?: AdaptiveSessionRecord | null;
  progress?: LessonProgressRecord | null;
  isIllustrativeFixture?: boolean;
  now?: Date;
}): LearningImpactReport {
  const { lessonId, adaptive, progress, isIllustrativeFixture = false, now = new Date() } = input;

  const diagnosticScore = adaptive?.diagnosticScore ?? null;
  const transferScore = adaptive?.transferScore ?? null;
  const teachBackScore = progress?.lastTeachBackScore ?? null;
  const lessonQuizScore =
    progress?.lastQuizResult && progress.lastQuizResult.totalQuestions > 0
      ? Math.round((progress.lastQuizResult.correctCount / progress.lastQuizResult.totalQuestions) * 100)
      : null;

  const deltaPoints =
    diagnosticScore !== null && transferScore !== null
      ? transferScore - diagnosticScore
      : null;

  const masteredSet = new Set<string>([
    ...(adaptive?.transferMasteredConcepts ?? []),
    ...(transferScore === null ? adaptive?.diagnosticMasteredConcepts ?? [] : []),
  ]);

  const remainingGapSet = new Set<string>(
    adaptive?.transferScore !== null && adaptive?.transferScore !== undefined
      ? adaptive.transferGapConcepts
      : adaptive?.diagnosticGapConcepts ?? []
  );

  // If a concept is mastered in transfer, remove it from remaining gaps.
  for (const id of masteredSet) {
    remainingGapSet.delete(id);
  }

  const states = adaptive?.misconceptionStates;
  const activeMisconceptions = states
    ? states.filter((s) => s.status === "active").map((s) => s.label)
    : (adaptive?.misconceptionsDetected ?? []).filter(
        (m) => !(adaptive?.misconceptionsCorrected ?? []).includes(m)
      );
  const misconceptionsCorrected = states
    ? states.filter((s) => s.status === "corrected").map((s) => s.label)
    : adaptive?.misconceptionsCorrected ?? [];

  const hintsUsed = adaptive?.hintsUsed ?? 0;
  const attempts = adaptive?.attempts ?? (diagnosticScore !== null || transferScore !== null ? 1 : 0);
  const historyCount = adaptive?.history?.length ?? 0;

  let sessionDurationSeconds: number | null = null;
  if (adaptive?.sessionStartedAt && adaptive.updatedAt) {
    const startMs = Date.parse(adaptive.sessionStartedAt);
    const endMs = Date.parse(adaptive.updatedAt);
    if (Number.isFinite(startMs) && Number.isFinite(endMs) && endMs >= startMs) {
      sessionDurationSeconds = Math.round((endMs - startMs) / 1000);
    }
  }

  const evidenceScores = [teachBackScore, lessonQuizScore, transferScore].filter(
    (v): v is number => v !== null
  );
  const combinedEvidence =
    evidenceScores.length > 0
      ? Math.round(evidenceScores.reduce((a, b) => a + b, 0) / evidenceScores.length)
      : null;

  const allQuizCorrect = progress?.lastQuizResult?.allCorrect ?? false;
  let recommendedBand: ReviewBand | null = null;
  let recommendedIntervalLabel = "Complete Quiz or Transfer Check to schedule revision.";

  if (combinedEvidence !== null) {
    const hasPostCheck = lessonQuizScore !== null || transferScore !== null;
    const quizOkForBand = progress?.lastQuizResult ? allQuizCorrect : (transferScore ?? 0) === 100;
    const scheduled = scheduleReview({
      lessonId,
      score: combinedEvidence,
      quizCorrect: hasPostCheck ? quizOkForBand : false,
      previous: progress?.review ?? null,
      now,
    });
    recommendedBand = scheduled.band;
    recommendedIntervalLabel =
      scheduled.band === "relearn"
        ? "Immediate review (0 days) — address gaps and retry."
        : scheduled.band === "consolidate"
          ? "Consolidate schedule (1 → 3 → 7 days, product default)."
          : "Mastered schedule (5 → 14 → 30 days, product default).";
  }

  const masteryTier = computeMasteryTier({
    diagnosticScore,
    transferScore,
    lessonQuizAllCorrect: allQuizCorrect,
    hintsUsed,
    activeMisconceptionCount: activeMisconceptions.length,
    reviewBand: recommendedBand,
  });

  return {
    lessonId,
    sessionId: adaptive?.sessionId ?? null,
    isIllustrativeFixture,
    diagnosticScore,
    lessonQuizScore,
    teachBackScore,
    transferScore,
    deltaPoints,
    hintsUsed,
    attempts,
    masteryTier,
    sessionDurationSeconds,
    historyCount,
    conceptsMastered: Array.from(masteredSet).map(labelConcept),
    misconceptionsDetected: adaptive?.misconceptionsDetected ?? [],
    activeMisconceptions,
    misconceptionsCorrected,
    remainingGaps: Array.from(remainingGapSet).map(labelConcept),
    recommendedBand,
    recommendedIntervalLabel,
    scoringFormula:
      "Diagnostic and Transfer use 3 deterministic questions each (33/67/100%) within the same sessionId. Retaking Diagnostic starts a new session and clears stale Transfer scores. Misconceptions clear ONLY when the linked rubric criterion or Transfer concept is passed with meaningful evidence.",
    honestCaveat: isIllustrativeFixture
      ? "Illustrative demonstration fixture only — NOT real student data or a scientific study."
      : "Based strictly on your local browser session. Deterministic rules and review intervals (0d / 1-3-7d / 5-14-30d) are proposed product defaults, not scientifically validated learning-outcome claims.",
  };
}

export const ILLUSTRATIVE_SAMPLE_IMPACT: LearningImpactReport = buildLearningImpactReport({
  lessonId: "linux-permissions-01",
  isIllustrativeFixture: true,
  adaptive: {
    lessonId: "linux-permissions-01",
    sessionId: "illustrative-sample-only",
    sessionStartedAt: "2026-12-26T00:00:00.000Z",
    diagnosticScore: 33,
    diagnosticMasteredConcepts: ["rubric-rwx"],
    diagnosticGapConcepts: ["rubric-ugo", "rubric-chmod-640"],
    transferScore: 100,
    transferMasteredConcepts: ["rubric-rwx", "rubric-ugo", "rubric-chmod-640"],
    transferGapConcepts: [],
    misconceptionsDetected: ["chmod 777 is safe for private files"],
    misconceptionsCorrected: ["chmod 777 is safe for private files"],
    misconceptionStates: [
      {
        code: "chmod_777_overprivilege",
        label: "chmod 777 is safe for private files",
        linkedRubricId: "rubric-chmod-640",
        status: "corrected",
        detectedAt: "2026-12-26T00:01:00.000Z",
        correctedAt: "2026-12-26T00:04:00.000Z",
        evidenceType: "transfer_check",
        repeatCount: 1,
      },
    ],
    hintsUsed: 0,
    attempts: 1,
    history: [],
    updatedAt: "2026-12-26T00:05:00.000Z",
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
      reviewedAt: "2026-12-26T00:00:00.000Z",
      dueAt: "2026-12-31T00:00:00.000Z",
    },
    updatedAt: "2026-12-26T00:00:00.000Z",
  },
});

export function getAdaptiveStageCopy(stage: "diagnostic" | "transfer"): {
  title: LocalizedText;
  subtitle: LocalizedText;
} {
  if (stage === "diagnostic") {
    return {
      title: {
        en: "Quick Diagnostic Pre-Check (3 Questions)",
        hi: "त्वरित डायग्नोस्टिक जाँच (3 प्रश्न)",
        te: "త్వరిత డయాగ్నస్టిక్ పరీక్ష (3 ప్రశ్నలు)",
      },
      subtitle: {
        en: "Pinpoint what you already know so the lesson highlights the exact concepts you need most.",
        hi: "जानें कि आप पहले से क्या समझते हैं ताकि पाठ सही बिंदुओं को हाईलाइट कर सके।",
        te: "మీకు ఇప్పటికే తెలిసిన అంశాలను గుర్తించి, పాఠం అవసరమైన అంశాలను హైలైట్ చేస్తుంది.",
      },
    };
  }
  return {
    title: {
      en: "Transfer Post-Assessment (3 New Scenarios)",
      hi: "ट्रांसफ़र पोस्ट-असेसमेंट (3 नए परिदृश्य)",
      te: "ట్రాన్స్‌ఫర్ పోస్ట్-అసెస్‌మెంట్ (3 కొత్త దృశ్యాలు)",
    },
    subtitle: {
      en: "Different real-world scenarios from the diagnostic and quiz — tests true understanding, not memorization.",
      hi: "डायग्नोस्टिक और क्विज़ से अलग वास्तविक परिदृश्य — रटने की नहीं, असली समझ की जाँच।",
      te: "డయాగ్నస్టిక్, క్విజ్ కంటే భిన్నమైన నిజజీవిత ప్రశ్నలు — కంఠస్థం కాదు, నిజమైన అవగాహన పరీక్ష.",
    },
  };
}
