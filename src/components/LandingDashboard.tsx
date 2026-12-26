"use client";

import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import type { PlatformLanguage } from "@/lib/languages";
import { getPlatformUiStrings } from "@/lib/locales/platform-ui";
import { computeVerifiedMasterySummary, isCustomLessonId } from "@/lib/mastery-utils";
import type { Lesson, LocalProgressStore } from "@/lib/types";

interface LandingDashboardProps {
  lessons: Lesson[];
  language: PlatformLanguage;
  store: LocalProgressStore;
  resolveTitle: (lesson: Lesson) => string;
  resolveSummary: (lesson: Lesson) => string;
  onSelectLesson: (lessonId: string) => void;
  onOpenEvidence?: () => void;
  onOpenStudio?: () => void;
  onStartJudgeTour?: () => void;
}

function getRecommendedLesson(
  lessons: Lesson[],
  store: LocalProgressStore
): { lesson: Lesson; reason: "review_now" | "lowest_score" | "start_next" } | null {
  if (lessons.length === 0) return null;
  const builtin = lessons.filter((l) => !isCustomLessonId(l.id));
  const pool = builtin.length > 0 ? builtin : lessons;

  const needsReview = pool.find((l) => store.lessons[l.id]?.review.band === "relearn");
  if (needsReview) return { lesson: needsReview, reason: "review_now" };

  const unstarted = pool.find((l) => !store.lessons[l.id]);
  if (unstarted) return { lesson: unstarted, reason: "start_next" };

  const lowest = [...pool].sort(
    (a, b) => (store.lessons[a.id]?.review.lastScore ?? 100) - (store.lessons[b.id]?.review.lastScore ?? 100)
  )[0];
  return lowest ? { lesson: lowest, reason: "lowest_score" } : null;
}

export function LandingDashboard({
  lessons,
  language,
  store,
  resolveTitle,
  resolveSummary,
  onSelectLesson,
  onOpenEvidence,
  onOpenStudio,
  onStartJudgeTour,
}: LandingDashboardProps) {
  const ui = getPlatformUiStrings(language);
  const copy = ui.dashboard;
  const summary = computeVerifiedMasterySummary(store);
  const recommended = getRecommendedLesson(lessons, store);

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-paper-border bg-paper-card p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              {copy.heroTitle}
            </h2>
            <p className="mt-2.5 text-base leading-relaxed text-ink-muted">
              {copy.heroSubtitle}
            </p>
          </div>
          {onOpenEvidence && (
            <button
              type="button"
              onClick={onOpenEvidence}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-forest-border bg-forest-soft px-3.5 py-1.5 text-xs font-semibold text-forest transition-colors hover:border-forest"
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>10/10 Sarvam Proof</span>
            </button>
          )}
        </div>

        {/* Guided 3-step learner onboarding strip */}
        <div
          aria-label="How SkillSathi works"
          className="mt-5 grid gap-2.5 rounded-xl border border-paper-border bg-paper p-3.5 sm:grid-cols-3"
        >
          <div className="flex items-start gap-2.5 text-xs">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-terracotta font-bold text-white">
              1
            </span>
            <div>
              <p className="font-semibold text-ink">Pick your language</p>
              <p className="text-ink-muted">EN, HI, TE + 8 Indic packs via Sarvam Translate</p>
            </div>
          </div>
          <div className="flex items-start gap-2.5 text-xs">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-terracotta font-bold text-white">
              2
            </span>
            <div>
              <p className="font-semibold text-ink">Practice in a safe lab</p>
              <p className="text-ink-muted">Zero shell execution; instant visual feedback</p>
            </div>
          </div>
          <div className="flex items-start gap-2.5 text-xs">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-terracotta font-bold text-white">
              3
            </span>
            <div>
              <p className="font-semibold text-ink">Teach back &amp; quiz</p>
              <p className="text-ink-muted">Spaced review dates tracked locally in your browser</p>
            </div>
          </div>
        </div>

        {/* Primary CTA + honest public Demo Mode note */}
        <div className="mt-4 flex flex-wrap items-center gap-3">
          {recommended && (
            <button
              type="button"
              data-testid="recommended-next-cta"
              onClick={() => onSelectLesson(recommended.lesson.id)}
              className="inline-flex items-center gap-2 rounded-lg bg-terracotta px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-terracotta-hover"
            >
              <Compass className="h-4 w-4" aria-hidden="true" />
              <span>
                {recommended.reason === "review_now"
                  ? `Review Now: ${resolveTitle(recommended.lesson)}`
                  : recommended.reason === "lowest_score"
                    ? `Strengthen: ${resolveTitle(recommended.lesson)}`
                    : `Start Here: ${resolveTitle(recommended.lesson)}`}
              </span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
          {onOpenStudio && (
            <button
              type="button"
              onClick={onOpenStudio}
              className="inline-flex items-center gap-1.5 rounded-lg border border-paper-border bg-paper-card px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-terracotta hover:text-terracotta"
            >
              <Sparkles className="h-4 w-4 text-terracotta" aria-hidden="true" />
              <span>Upload Study Notes</span>
            </button>
          )}
          {onStartJudgeTour && (
            <button
              type="button"
              data-testid="start-judge-tour-btn"
              onClick={onStartJudgeTour}
              className="inline-flex items-center gap-1.5 rounded-lg border border-forest-border bg-forest-soft px-4 py-2.5 text-sm font-semibold text-forest transition-colors hover:border-forest"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>Start 90s Judge Tour</span>
            </button>
          )}
        </div>
        <p className="mt-2.5 text-xs font-medium text-ink-muted">
          Adaptive loop:{" "}
          <span className="text-ink">
            Diagnostic → Focused Lesson → Interactive Lab → Teach-Back + Prism → 5-Q Quiz → Transfer Check → Impact Report
          </span>
        </p>
        <p className="mt-3 text-xs text-ink-subtle">
          Public Demo Mode runs all lessons, interactive labs, quizzes, and revision scheduling offline at ₹0. Live Sarvam API calls are disabled on this public URL to protect credits; play real recorded Dubbing &amp; Samvaad outputs inside{" "}
          {onOpenEvidence ? (
            <button
              type="button"
              onClick={onOpenEvidence}
              className="font-semibold text-terracotta underline underline-offset-2 hover:text-terracotta-hover"
            >
              AI Lab → 10-Product Proof
            </button>
          ) : (
            <span className="font-semibold text-ink-muted">AI Lab</span>
          )}
          .
        </p>

        <div className="mt-6 grid grid-cols-3 gap-3">
          <div className="rounded-xl border border-paper-border bg-paper p-3.5">
            <p className="text-xs font-medium text-ink-subtle">{copy.statsLessons}</p>
            <p className="mt-1 text-xl font-bold text-ink">{summary.builtinTotal}</p>
          </div>
          <div className="rounded-xl border border-paper-border bg-paper p-3.5">
            <p className="text-xs font-medium text-ink-subtle">{copy.statsStarted}</p>
            <p
              data-testid="verified-started-count"
              className="mt-1 text-xl font-bold text-terracotta"
            >
              {summary.builtinStarted}
            </p>
          </div>
          <div className="rounded-xl border border-paper-border bg-paper p-3.5">
            <p className="text-xs font-medium text-ink-subtle">{copy.statsMastered}</p>
            <p
              data-testid="verified-mastered-count"
              className="mt-1 text-xl font-bold text-forest"
            >
              {summary.builtinMastered}/{summary.builtinTotal}
            </p>
          </div>
        </div>
        {summary.customCount > 0 && (
          <p className="mt-3 text-xs text-ink-subtle">
            {ui.customExcludedNote} ({summary.customCount})
          </p>
        )}
      </section>

      <section aria-label={copy.statsLessons} className="grid gap-4 sm:grid-cols-3">
        {lessons.map((lesson) => {
          const record = store.lessons[lesson.id];
          const band = record?.review.band;
          const isCustom = isCustomLessonId(lesson.id);

          return (
            <article
              key={lesson.id}
              className="flex flex-col justify-between rounded-xl border border-paper-border bg-paper-card p-5 shadow-sm transition-colors hover:border-terracotta-border"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-ink-muted">
                  <span className="rounded-full bg-paper-muted px-2.5 py-0.5 text-ink">
                    {lesson.topic}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    {lesson.estimatedMinutes}m
                  </span>
                </div>

                {isCustom && (
                  <p className="mt-2 inline-flex items-center gap-1 rounded-full border border-ochre-border bg-ochre-soft px-2 py-0.5 text-[11px] font-semibold text-ochre">
                    <ShieldAlert className="h-3 w-3" aria-hidden="true" />
                    {ui.customUnverifiedBadge}
                  </p>
                )}

                <h3 className="mt-3 text-lg font-bold leading-snug text-ink">
                  {resolveTitle(lesson)}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                  {resolveSummary(lesson)}
                </p>
              </div>

              <div className="mt-5 border-t border-paper-border pt-4">
                <div className="mb-3 flex items-center justify-between text-xs">
                  {record && band ? (
                    <>
                      <span
                        className={`inline-flex items-center gap-1 font-semibold ${
                          band === "mastered"
                            ? "text-forest"
                            : band === "consolidate"
                              ? "text-ochre"
                              : "text-terracotta"
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        {copy.bands[band]}
                      </span>
                      <span className="font-mono font-semibold text-ink">
                        {copy.scorePrefix} {record.review.lastScore}/100
                      </span>
                    </>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-ink-subtle">
                      <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                      {copy.notStarted}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onSelectLesson(lesson.id)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-terracotta px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-terracotta-hover"
                >
                  <span>
                    {record ? copy.continueLesson : copy.startLesson}
                  </span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
