"use client";

import { useState } from "react";
import { gradeQuiz } from "@/lib/grading";
import type { PlatformLanguage } from "@/lib/languages";
import { getPlatformUiStrings } from "@/lib/locales/platform-ui";
import type { LocalizedLessonView } from "@/lib/locales/types";
import type { QuizGradeResult } from "@/lib/types";

function renderInlineCode(text: string) {
  const parts = text.split(/(`[^`]+`)/g);
  return parts.map((part, idx) =>
    part.startsWith("`") && part.endsWith("`") && part.length > 2 ? (
      <code
        key={idx}
        className="rounded bg-paper-muted px-1.5 py-0.5 font-mono text-[0.9em] text-ink"
      >
        {part.slice(1, -1)}
      </code>
    ) : (
      <span key={idx}>{part}</span>
    )
  );
}

interface QuizPanelProps {
  lessonView: LocalizedLessonView;
  language: PlatformLanguage;
  gradeResult: QuizGradeResult | null;
  onGraded: (result: QuizGradeResult) => void;
  onViewProgress: () => void;
  onTakeTransfer?: () => void;
}

export function QuizPanel({
  lessonView,
  language,
  gradeResult,
  onGraded,
  onViewProgress,
  onTakeTransfer,
}: QuizPanelProps) {
  const fullUi = getPlatformUiStrings(language);
  const ui = fullUi.quiz;
  const [answers, setAnswers] = useState<Record<string, string>>({});

  const answeredCount = lessonView.quizQuestions.filter(
    (q) => Boolean(answers[q.id])
  ).length;
  const totalCount = lessonView.quizQuestions.length;
  const progressPct = Math.round((answeredCount / totalCount) * 100);

  function handleSelect(questionId: string, optionId: string) {
    setAnswers((prev) => ({ ...prev, [questionId]: optionId }));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const result = gradeQuiz(lessonView.rawLesson, answers);
    onGraded(result);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <header className="rounded-xl border border-paper-border bg-paper-card p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-bold text-ink">{ui.heading}</h2>
            {lessonView.isAiTranslated && (
              <span className="rounded-full border border-ochre-border bg-ochre-soft px-2 py-0.5 text-[11px] font-semibold text-ochre">
                {fullUi.aiTranslatedBadge}
              </span>
            )}
          </div>
          <span className="font-mono text-xs font-semibold text-ink-muted">
            {answeredCount}/{totalCount}
          </span>
        </div>
        <p className="mt-1.5 text-sm text-ink-muted">{ui.instructions}</p>

        <div
          role="progressbar"
          aria-valuenow={answeredCount}
          aria-valuemin={0}
          aria-valuemax={totalCount}
          aria-label="Quiz completion"
          className="mt-4 h-2 w-full overflow-hidden rounded-full bg-paper-muted"
        >
          <div
            data-testid="quiz-progress-fill"
            className="h-full rounded-full bg-terracotta"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </header>

      <div className="space-y-4">
        {lessonView.quizQuestions.map((question, index) => {
          const qResult = gradeResult?.questionResults.find(
            (r) => r.questionId === question.id
          );

          return (
            <fieldset
              key={question.id}
              className="rounded-xl border border-paper-border bg-paper-card p-6 shadow-sm"
            >
              <legend className="text-base font-semibold text-ink">
                {index + 1}. {renderInlineCode(question.prompt)}
              </legend>

              <div className="mt-4 space-y-2.5">
                {question.options.map((option) => {
                  const selected = answers[question.id] === option.id;
                  return (
                    <label
                      key={option.id}
                      className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3.5 text-sm transition-colors ${
                        selected
                          ? "border-terracotta bg-terracotta-soft/60 text-ink"
                          : "border-paper-border bg-paper hover:bg-paper-muted/60"
                      }`}
                    >
                      <input
                        type="radio"
                        name={question.id}
                        value={option.id}
                        checked={selected}
                        onChange={() => handleSelect(question.id, option.id)}
                        className="mt-0.5 h-4 w-4 accent-[#C24E2D]"
                      />
                      <span className="leading-relaxed">{renderInlineCode(option.text)}</span>
                    </label>
                  );
                })}
              </div>

              {qResult && (
                <div
                  className={`mt-4 rounded-lg border px-4 py-3 text-sm ${
                    qResult.status === "correct"
                      ? "border-forest-border bg-forest-soft/70 text-forest"
                      : "border-terracotta-border bg-terracotta-soft/70 text-terracotta"
                  }`}
                >
                  <p className="font-semibold">
                    {ui.statusLabels[qResult.status]}
                  </p>
                  <p className="mt-1 text-ink-muted">{renderInlineCode(question.explanation)}</p>
                </div>
              )}
            </fieldset>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        {gradeResult ? (
          <div className="rounded-lg border border-paper-border bg-paper-card px-4 py-2.5 text-sm font-semibold text-ink">
            {ui.resultHeading}:{" "}
            {ui.scoreSummary(
              gradeResult.correctCount,
              gradeResult.totalQuestions
            )}
          </div>
        ) : (
          <div />
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            className="rounded-lg border border-terracotta bg-paper-card px-5 py-2.5 text-sm font-semibold text-terracotta transition-colors hover:bg-terracotta-soft"
          >
            {ui.submitButton}
          </button>

          {gradeResult && (
            <>
              {onTakeTransfer && (
                <button
                  type="button"
                  data-testid="quiz-to-transfer-btn"
                  onClick={onTakeTransfer}
                  className="rounded-lg border border-forest bg-forest-soft px-4 py-2.5 text-sm font-semibold text-forest transition-colors hover:bg-forest hover:text-white"
                >
                  Take Transfer Check →
                </button>
              )}
              <button
                type="button"
                onClick={onViewProgress}
                className="rounded-lg bg-terracotta px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-terracotta-hover"
              >
                {ui.viewProgress}
              </button>
            </>
          )}
        </div>
      </div>
    </form>
  );
}
