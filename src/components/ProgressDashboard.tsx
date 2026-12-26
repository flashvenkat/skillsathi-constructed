"use client";

import { useState } from "react";
import {
  buildLearningImpactReport,
  ILLUSTRATIVE_SAMPLE_IMPACT,
  type MasteryTier,
} from "@/lib/adaptive/engine";
import {
  buildSevenDayRevisionPlan,
  formatRevisionPlanMarkdown,
} from "@/lib/adaptive/revision-planner";
import { ExplainableLearningPanel } from "@/components/ExplainableLearningPanel";

const MASTERY_TIER_META: Record<MasteryTier, { label: string; style: string }> = {
  not_started: { label: "Not Started", style: "border-paper-border bg-paper-muted text-ink-muted" },
  lesson_viewed: { label: "Diagnosed · Studying", style: "border-ochre-border bg-ochre-soft text-ochre" },
  developing: { label: "Developing", style: "border-ochre-border bg-ochre-soft text-ochre" },
  assisted_correct: { label: "Assisted (Hints Used)", style: "border-terracotta-border bg-terracotta-soft text-terracotta" },
  independent_mastery: { label: "Independent Mastery", style: "border-forest-border bg-forest-soft text-forest" },
  retained_scheduled: { label: "Retained (Scheduled)", style: "border-forest bg-forest text-white" },
};
import type { PlatformLanguage } from "@/lib/languages";
import { getPlatformUiStrings, toIntlLocale } from "@/lib/locales/platform-ui";
import { computeVerifiedMasterySummary, isCustomLessonId } from "@/lib/mastery-utils";
import type {
  Lesson,
  LessonProgressRecord,
  LocalProgressStore,
} from "@/lib/types";

interface ProgressDashboardProps {
  language: PlatformLanguage;
  lessons: Lesson[];
  store: LocalProgressStore;
  record: LessonProgressRecord | undefined;
  activeLessonId: string;
  resolveTitle: (lesson: Lesson) => string;
  onReset: () => void;
  resetNotice: boolean;
  onActionNavigate?: (
    tab: "diagnostic" | "learn" | "teachBack" | "quiz" | "transfer",
    lessonId?: string
  ) => void;
}

export function ProgressDashboard({
  language,
  lessons,
  store,
  record,
  activeLessonId,
  resolveTitle,
  onReset,
  resetNotice,
  onActionNavigate,
}: ProgressDashboardProps) {
  const fullUi = getPlatformUiStrings(language);
  const ui = fullUi.progress;
  const ml = fullUi.masteryBreakdown;
  const summary = computeVerifiedMasterySummary(store);
  const [showSampleFixture, setShowSampleFixture] = useState(false);

  const realImpact = buildLearningImpactReport({
    lessonId: activeLessonId,
    adaptive: store.adaptive?.[activeLessonId] ?? null,
    progress: record ?? null,
    isIllustrativeFixture: false,
  });
  const impact = showSampleFixture ? ILLUSTRATIVE_SAMPLE_IMPACT : realImpact;
  const revisionPlan = buildSevenDayRevisionPlan({
    lessonId: activeLessonId,
    adaptive: store.adaptive?.[activeLessonId] ?? null,
    progress: record ?? null,
  });
  const [showRevisionPlan, setShowRevisionPlan] = useState(false);
  const tierMeta = MASTERY_TIER_META[impact.masteryTier];
  const sessionHistory = showSampleFixture ? [] : (store.adaptive?.[activeLessonId]?.history ?? []);

  function handleDownloadJsonPlan() {
    const payload = JSON.stringify(revisionPlan, null, 2);
    const blob = new Blob([payload], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `skillsathi-7day-plan-${activeLessonId}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleDownloadMarkdownPlan() {
    const md = formatRevisionPlanMarkdown(revisionPlan);
    const blob = new Blob([md], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `skillsathi-7day-plan-${activeLessonId}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function formatDue(rec: LessonProgressRecord): string {
    if (rec.review.band === "relearn") return ui.immediateReview;
    return new Date(rec.review.dueAt).toLocaleDateString(toIntlLocale(language), {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  }

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-paper-border bg-paper-card p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold text-ink">{ui.heading}</h2>
          <button
            type="button"
            onClick={onReset}
            className="rounded-lg border border-paper-border bg-paper px-3.5 py-2 text-xs font-semibold text-ink-muted transition-colors hover:border-terracotta hover:text-terracotta"
          >
            {ui.resetButton}
          </button>
        </div>

        <p className="mt-2 text-xs font-medium text-ink-muted">
          {fullUi.dashboard.statsMastered}:{" "}
          <strong className="text-forest">
            {summary.builtinMastered}/{summary.builtinTotal}
          </strong>
          {summary.customCount > 0 ? ` • ${fullUi.customExcludedNote}` : ""}
        </p>

        {resetNotice && (
          <p
            role="status"
            className="mt-3 rounded-lg border border-forest-border bg-forest-soft px-3.5 py-2 text-xs font-medium text-forest"
          >
            {ui.resetConfirm}
          </p>
        )}

        {!record ? (
          <p className="mt-4 text-sm text-ink-muted">{ui.noProgress}</p>
        ) : (
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="rounded-lg border border-paper-border bg-paper p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-medium uppercase tracking-wide text-ink-subtle">
                  {ui.bandLabel}
                </p>
                <span className="rounded-full border border-ochre-border bg-ochre-soft px-2 py-0.5 text-[11px] font-semibold text-ochre">
                  {record.evaluationTrust === "custom_untrusted" || isCustomLessonId(record.lessonId)
                    ? fullUi.customUnverifiedBadge
                    : record.evaluationMode === "live"
                      ? ml.liveEvaluated
                      : ml.demoDerived}
                </span>
              </div>
              <p className="mt-1 text-base font-bold text-ink">
                {ui.bands[record.review.band]}
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                {ui.stepLabel(record.review.step)}
              </p>
            </div>

            <div className="rounded-lg border border-paper-border bg-paper p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-ink-subtle">
                {ui.nextReviewLabel}
              </p>
              <p className="mt-1 text-base font-bold text-terracotta">
                {formatDue(record)}
              </p>
            </div>

            <div className="rounded-lg border border-paper-border bg-paper p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-ink-subtle">
                {ui.lastScoreLabel}
              </p>
              <p className="mt-1 text-base font-bold text-ink">
                {record.review.lastScore}/100
              </p>
            </div>

            <div className="rounded-lg border border-paper-border bg-paper p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-ink-subtle">
                {ui.quizScoreLabel}
              </p>
              <p className="mt-1 text-base font-bold text-ink">
                {record.lastQuizResult
                  ? `${record.lastQuizResult.correctCount}/${record.lastQuizResult.totalQuestions}`
                  : "—"}
              </p>
            </div>
          </div>
        )}

        {/* Actionable Personalized Revision Recommendations */}
        {record && onActionNavigate && (
          <div
            data-testid="revision-actions-panel"
            className="mt-5 rounded-xl border border-terracotta-border bg-terracotta-soft/40 p-4"
          >
            <p className="text-xs font-bold uppercase tracking-wide text-terracotta">
              Recommended Next Action
            </p>
            <p className="mt-1 text-sm text-ink">
              {record.review.band === "relearn"
                ? "Immediate review recommended — revisit the lesson or retry the step where points were missed."
                : record.review.band === "consolidate"
                  ? "Good progress! Strengthen your explanation and aim for 5/5 on the quiz to reach Mastered."
                  : "Mastered! Revisit before your scheduled review date to lock in long-term retention."}
              {record.lastQuizResult &&
                record.lastQuizResult.correctCount < record.lastQuizResult.totalQuestions && (
                  <span className="ml-1 font-semibold">
                    ({record.lastQuizResult.totalQuestions - record.lastQuizResult.correctCount} quiz question(s) to revisit.)
                  </span>
                )}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onActionNavigate("learn", record.lessonId)}
                className="rounded-lg border border-paper-border bg-paper-card px-3.5 py-2 text-xs font-semibold text-ink hover:border-terracotta hover:text-terracotta"
              >
                Review Micro-Lesson
              </button>
              <button
                type="button"
                onClick={() => onActionNavigate("teachBack", record.lessonId)}
                className="rounded-lg border border-terracotta bg-paper-card px-3.5 py-2 text-xs font-semibold text-terracotta hover:bg-terracotta-soft"
              >
                Retry Teach-Back
              </button>
              <button
                type="button"
                onClick={() => onActionNavigate("quiz", record.lessonId)}
                className="rounded-lg bg-terracotta px-3.5 py-2 text-xs font-semibold text-white hover:bg-terracotta-hover"
              >
                Retake Quiz
              </button>
            </div>
          </div>
        )}

        {/* Explainable Recommendations & Prerequisite Concept Graph */}
        <div className="mt-6">
          <ExplainableLearningPanel
            lessonId={activeLessonId}
            adaptive={store.adaptive?.[activeLessonId] ?? null}
            progress={record ?? null}
            onActionNavigate={onActionNavigate}
          />
        </div>

        {/* Learning Impact Report (SkillSathi 4.0) */}
        <section
          data-testid="learning-impact-report"
          aria-label="Learning Impact Report"
          className="mt-6 rounded-xl border border-paper-border bg-paper p-4 sm:p-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-bold text-ink">Learning Impact Report</h3>
                <span
                  data-testid="impact-source-badge"
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                    impact.isIllustrativeFixture
                      ? "border-ochre-border bg-ochre-soft text-ochre"
                      : "border-forest-border bg-forest-soft text-forest"
                  }`}
                >
                  {impact.isIllustrativeFixture
                    ? "Illustrative Sample — Not Real Learner Data"
                    : "Your Local Session"}
                </span>
                <span
                  data-testid="mastery-tier-badge"
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${tierMeta.style}`}
                >
                  {tierMeta.label}
                </span>
              </div>
              <p className="mt-1 text-xs text-ink-muted">
                Compares your pre-instruction diagnostic against post-instruction quiz, teach-back, and new transfer scenarios in the same session.
              </p>
              {!impact.isIllustrativeFixture && (impact.attempts > 0 || impact.hintsUsed > 0) && (
                <p className="mt-1 text-[11px] text-ink-subtle">
                  Attempts: <strong className="text-ink">{impact.attempts}</strong> · Hints used:{" "}
                  <strong className="text-ink">{impact.hintsUsed}</strong>
                  {impact.sessionDurationSeconds !== null && (
                    <>
                      {" "}· Session: <strong className="text-ink">{impact.sessionDurationSeconds}s</strong>
                    </>
                  )}
                </p>
              )}
            </div>
            <button
              type="button"
              data-testid="toggle-sample-impact-btn"
              onClick={() => setShowSampleFixture((prev) => !prev)}
              className="rounded-lg border border-paper-border bg-paper-card px-3 py-1.5 text-xs font-semibold text-ink-muted hover:border-ochre hover:text-ochre"
            >
              {showSampleFixture ? "Back to My Session" : "Preview Illustrative Sample"}
            </button>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-lg border border-paper-border bg-paper-card p-3">
              <p className="text-[11px] font-medium text-ink-subtle">Diagnostic (Pre)</p>
              <p className="mt-1 font-mono text-lg font-bold text-ink">
                {impact.diagnosticScore !== null ? `${impact.diagnosticScore}%` : "—"}
              </p>
            </div>
            <div className="rounded-lg border border-paper-border bg-paper-card p-3">
              <p className="text-[11px] font-medium text-ink-subtle">Teach-Back</p>
              <p className="mt-1 font-mono text-lg font-bold text-ink">
                {impact.teachBackScore !== null ? `${impact.teachBackScore}%` : "—"}
              </p>
            </div>
            <div className="rounded-lg border border-paper-border bg-paper-card p-3">
              <p className="text-[11px] font-medium text-ink-subtle">5-Q Quiz</p>
              <p className="mt-1 font-mono text-lg font-bold text-ink">
                {impact.lessonQuizScore !== null ? `${impact.lessonQuizScore}%` : "—"}
              </p>
            </div>
            <div className="rounded-lg border border-paper-border bg-paper-card p-3">
              <p className="text-[11px] font-medium text-ink-subtle">Transfer (Post)</p>
              <p className="mt-1 font-mono text-lg font-bold text-forest">
                {impact.transferScore !== null ? `${impact.transferScore}%` : "—"}
                {impact.deltaPoints !== null && (
                  <span
                    data-testid="impact-delta-badge"
                    className={`ml-1.5 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                      impact.deltaPoints > 0
                        ? "bg-forest-soft text-forest"
                        : impact.deltaPoints < 0
                          ? "bg-terracotta-soft text-terracotta"
                          : "bg-paper-muted text-ink-muted"
                    }`}
                  >
                    {impact.deltaPoints >= 0 ? `+${impact.deltaPoints}` : impact.deltaPoints} pts
                  </span>
                )}
              </p>
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg border border-forest-border bg-forest-soft/30 p-3">
              <p className="text-[11px] font-bold uppercase tracking-wide text-forest">
                Concepts Mastered
              </p>
              {impact.conceptsMastered.length > 0 ? (
                <ul className="mt-1.5 space-y-1 text-xs text-ink">
                  {impact.conceptsMastered.map((c) => (
                    <li key={c}>✓ {c}</li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1.5 text-xs text-ink-muted">Complete Diagnostic or Transfer Check to populate.</p>
              )}
            </div>

            <div className="rounded-lg border border-terracotta-border bg-terracotta-soft/25 p-3">
              <p className="text-[11px] font-bold uppercase tracking-wide text-terracotta">
                Misconceptions Corrected
              </p>
              {impact.misconceptionsCorrected.length > 0 ? (
                <ul className="mt-1.5 space-y-1 text-xs text-ink">
                  {impact.misconceptionsCorrected.map((m) => (
                    <li key={m}>✓ {m}</li>
                  ))}
                </ul>
              ) : impact.activeMisconceptions.length > 0 ? (
                <p className="mt-1.5 text-xs text-terracotta">
                  Active: {impact.activeMisconceptions.join(", ")} — retry Teach-Back or Transfer for the linked concept to clear.
                </p>
              ) : (
                <p className="mt-1.5 text-xs text-ink-muted">None flagged yet (try Prism Check with chmod 777).</p>
              )}
            </div>

            <div className="rounded-lg border border-paper-border bg-paper-card p-3">
              <p className="text-[11px] font-bold uppercase tracking-wide text-ink-muted">
                Remaining Gaps
              </p>
              {impact.remainingGaps.length > 0 ? (
                <ul className="mt-1.5 space-y-1 text-xs text-ink">
                  {impact.remainingGaps.map((g) => (
                    <li key={g}>○ {g}</li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1.5 text-xs text-ink-muted">No open gaps recorded for this view.</p>
              )}
            </div>
          </div>

          {!showSampleFixture && onActionNavigate && (
            <div className="mt-3 flex flex-wrap gap-2">
              {realImpact.diagnosticScore === null && (
                <button
                  type="button"
                  onClick={() => onActionNavigate("diagnostic", activeLessonId)}
                  className="rounded-lg border border-terracotta-border bg-paper-card px-3 py-1.5 text-xs font-semibold text-terracotta hover:bg-terracotta-soft"
                >
                  Take Diagnostic Pre-Check →
                </button>
              )}
              {realImpact.transferScore === null && (
                <button
                  type="button"
                  onClick={() => onActionNavigate("transfer", activeLessonId)}
                  className="rounded-lg bg-forest px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                >
                  Take Transfer Assessment →
                </button>
              )}
            </div>
          )}

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              data-testid="toggle-revision-plan-btn"
              onClick={() => setShowRevisionPlan((prev) => !prev)}
              className="rounded-lg border border-forest-border bg-forest-soft px-3 py-1.5 text-xs font-semibold text-forest hover:border-forest"
            >
              {showRevisionPlan ? "Hide 7-Day Revision Plan" : "Open 7-Day Revision Plan"}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="rounded-lg border border-paper-border bg-paper-card px-3 py-1.5 text-xs font-semibold text-ink hover:border-terracotta hover:text-terracotta"
            >
              Print / Save PDF Report
            </button>
            <button
              type="button"
              onClick={handleDownloadJsonPlan}
              className="rounded-lg border border-paper-border bg-paper-card px-3 py-1.5 text-xs font-semibold text-ink-muted hover:text-ink"
            >
              Export Anonymized JSON Plan
            </button>
            <button
              type="button"
              onClick={handleDownloadMarkdownPlan}
              className="rounded-lg border border-paper-border bg-paper-card px-3 py-1.5 text-xs font-semibold text-ink-muted hover:text-ink"
            >
              Export Markdown Plan
            </button>
          </div>

          {showRevisionPlan && (
            <div
              data-testid="seven-day-revision-plan"
              className="mt-4 rounded-xl border border-forest-border bg-paper-card p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-ink">
                  Personal 7-Day Revision Plan (Local Only)
                </h4>
                <span className="rounded-full border border-paper-border bg-paper-muted px-2.5 py-0.5 text-[10px] font-semibold text-ink-muted">
                  Zero PII · External Cowork connector disabled/unclaimed
                </span>
              </div>
              <p className="mt-1 text-xs text-ink-muted">{revisionPlan.milestone}</p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {revisionPlan.days.map((d) => (
                  <div
                    key={d.day}
                    className="rounded-lg border border-paper-border bg-paper p-3 text-xs"
                  >
                    <p className="font-bold text-terracotta">
                      Day {d.day}: {d.title}
                    </p>
                    <p className="mt-1 font-semibold text-ink">{d.focusConcept}</p>
                    <p className="mt-1 text-ink-muted">{d.activity}</p>
                    <p className="mt-1 text-[11px] text-forest">Goal: {d.goal}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {sessionHistory.length > 0 && (
            <div
              data-testid="session-history-panel"
              className="mt-4 rounded-lg border border-paper-border bg-paper-card p-3"
            >
              <p className="text-[11px] font-bold uppercase tracking-wide text-ink-subtle">
                Previous Session History ({sessionHistory.length})
              </p>
              <ul className="mt-1.5 space-y-1 text-xs text-ink-muted">
                {sessionHistory.slice(0, 5).map((h) => (
                  <li key={h.sessionId} className="flex flex-wrap justify-between gap-2">
                    <span>
                      {new Date(h.completedAt).toLocaleDateString(toIntlLocale(language), {
                        month: "short",
                        day: "numeric",
                      })}{" "}
                      · Pre {h.diagnosticScore !== null ? `${h.diagnosticScore}%` : "—"} → Post{" "}
                      {h.transferScore !== null ? `${h.transferScore}%` : "—"}
                    </span>
                    <span className="font-mono text-ink">
                      {h.deltaPoints !== null
                        ? `${h.deltaPoints >= 0 ? "+" : ""}${h.deltaPoints} pts`
                        : "incomplete"}{" "}
                      · {h.hintsUsed} hint(s)
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <p className="mt-3 border-t border-paper-border pt-2.5 text-[11px] leading-relaxed text-ink-subtle">
            <strong className="text-ink-muted">Transparent rule:</strong> {impact.scoringFormula}
          </p>
          <p className="mt-1 text-[11px] leading-relaxed text-ink-subtle">
            <strong className="text-ink-muted">Disclosure:</strong> {impact.honestCaveat}
          </p>
        </section>

        {/* All-skills mastery overview with real visual progress bars */}
        <div className="mt-6 border-t border-paper-border pt-5">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-ink-muted">
            {ml.skillOverview}
          </h3>
          <div className="mt-3 space-y-3">
            {lessons.map((lesson) => {
              const rec = store.lessons[lesson.id];
              const pct = rec ? rec.review.lastScore : 0;
              const isCustom = isCustomLessonId(lesson.id);
              return (
                <div
                  key={lesson.id}
                  className="rounded-lg border border-paper-border bg-paper px-4 py-3 text-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium text-ink">
                      {resolveTitle(lesson)}{" "}
                      {isCustom && (
                        <span className="ml-1 rounded-full border border-ochre-border bg-ochre-soft px-2 py-0.5 text-[10px] font-semibold text-ochre">
                          {fullUi.customUnverifiedBadge}
                        </span>
                      )}
                    </span>
                    {rec ? (
                      <span className="text-xs font-semibold text-terracotta">
                        {ui.bands[rec.review.band]} • {rec.review.lastScore}/100 •{" "}
                        {formatDue(rec)}
                      </span>
                    ) : (
                      <span className="text-xs text-ink-subtle">
                        {ml.notStarted}
                      </span>
                    )}
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-paper-muted">
                    <div
                      className={`h-full rounded-full ${
                        isCustom
                          ? "bg-ochre"
                          : rec?.review.band === "mastered"
                            ? "bg-forest"
                            : "bg-terracotta"
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  {rec && (
                    <p className="mt-2 text-[11px] text-ink-subtle">
                      Explainable rule: Teach-Back{" "}
                      <strong>
                        {rec.lastTeachBackScore !== null ? `${rec.lastTeachBackScore}/100` : "skipped"}
                      </strong>{" "}
                      + Quiz{" "}
                      <strong>
                        {rec.lastQuizResult
                          ? `${rec.lastQuizResult.correctCount}/${rec.lastQuizResult.totalQuestions}`
                          : "—"}
                      </strong>{" "}
                      →{" "}
                      {rec.review.band === "relearn"
                        ? "Immediate review (<50 combined or any wrong quiz answer)."
                        : rec.review.band === "consolidate"
                          ? "1→3→7 day schedule (50–79.99 combined with 5/5 quiz)."
                          : "5→14→30 day schedule (80–100 combined with 5/5 quiz)."}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <p className="mt-5 rounded-lg border border-paper-border bg-paper-muted px-3.5 py-2.5 text-xs text-ink-muted">
          {ui.defaultIntervalsNote}
        </p>
      </section>
    </div>
  );
}
