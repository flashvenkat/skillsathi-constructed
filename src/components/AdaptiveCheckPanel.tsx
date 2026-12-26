"use client";

import { useState } from "react";
import { ArrowRight, CheckCircle2, Compass, RotateCcw, Target } from "lucide-react";
import {
  getAdaptiveStageCopy,
  gradeAdaptiveCheck,
  type AdaptiveCheckResult,
} from "@/lib/adaptive/engine";
import {
  getAdaptiveBank,
  getLocalizedAdaptiveText,
  type AdaptiveStageMode,
} from "@/lib/adaptive/question-bank";
import type { PlatformLanguage } from "@/lib/languages";
import { isAiTranslatedLanguage, toCoreLanguage } from "@/lib/locales/platform-ui";

interface AdaptiveCheckPanelProps {
  lessonId: string;
  stage: AdaptiveStageMode;
  language: PlatformLanguage;
  existingResult: AdaptiveCheckResult | null;
  onComplete: (result: AdaptiveCheckResult) => void;
  onContinue: () => void;
  onHintUsed?: () => void;
  continueLabel: string;
}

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

const DIFFICULTY_STYLES = {
  foundational: "border-paper-border bg-paper-muted text-ink-muted",
  applied: "border-ochre-border bg-ochre-soft text-ochre",
  transfer: "border-terracotta-border bg-terracotta-soft text-terracotta",
} as const;

export function AdaptiveCheckPanel({
  lessonId,
  stage,
  language,
  existingResult,
  onComplete,
  onContinue,
  onHintUsed,
  continueLabel,
}: AdaptiveCheckPanelProps) {
  const coreLang = toCoreLanguage(language);
  const bank = getAdaptiveBank(lessonId);
  const questions = bank ? bank[stage] : [];
  const copy = getAdaptiveStageCopy(stage);
  const showIndicNotice = isAiTranslatedLanguage(language);

  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<AdaptiveCheckResult | null>(existingResult);
  const [revealedHints, setRevealedHints] = useState<Record<string, boolean>>({});

  function handleRevealHint(qId: string) {
    if (!revealedHints[qId]) {
      setRevealedHints((prev) => ({ ...prev, [qId]: true }));
      onHintUsed?.();
    }
  }

  if (!bank || questions.length === 0) {
    return (
      <section className="rounded-xl border border-paper-border bg-paper-card p-6 shadow-sm">
        <p className="text-sm text-ink-muted">
          Adaptive {stage} questions are currently available for the 3 built-in core lessons (Linux Permissions, Python Validation, Phishing URLs).
        </p>
        <button
          type="button"
          onClick={onContinue}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-terracotta px-4 py-2 text-sm font-semibold text-white hover:bg-terracotta-hover"
        >
          <span>{continueLabel}</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </section>
    );
  }

  const answeredCount = questions.filter((q) => Boolean(answers[q.id])).length;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const graded = gradeAdaptiveCheck(questions, answers);
    setResult(graded);
    onComplete(graded);
  }

  function handleRetry() {
    setAnswers({});
    setResult(null);
  }

  return (
    <section
      data-testid={`adaptive-${stage}-panel`}
      className="rounded-xl border border-paper-border bg-paper-card p-5 shadow-sm sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-terracotta-border bg-terracotta-soft px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-terracotta">
              {stage === "diagnostic" ? (
                <Compass className="h-3 w-3" aria-hidden="true" />
              ) : (
                <Target className="h-3 w-3" aria-hidden="true" />
              )}
              <span>{stage === "diagnostic" ? "Step 0 · Pre-Check" : "Step 5 · Transfer"}</span>
            </span>
            {showIndicNotice && (
              <span className="rounded-full border border-ochre-border bg-ochre-soft px-2 py-0.5 text-[11px] font-semibold text-ochre">
                Core EN/HI/TE bank (selected Indic pack pending native review)
              </span>
            )}
          </div>
          <h2 className="mt-2 text-xl font-bold text-ink">
            {getLocalizedAdaptiveText(copy.title, coreLang)}
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            {getLocalizedAdaptiveText(copy.subtitle, coreLang)}
          </p>
        </div>
        <span className="rounded-full border border-paper-border bg-paper px-3 py-1 font-mono text-xs font-semibold text-ink">
          {result ? `${result.correct}/${result.total}` : `${answeredCount}/${questions.length}`}
        </span>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        {questions.map((q, idx) => {
          const qr = result?.questionResults.find((r) => r.questionId === q.id);
          const isCorrect = qr?.status === "correct";

          return (
            <fieldset
              key={q.id}
              className={`rounded-xl border p-4 ${
                qr
                  ? isCorrect
                    ? "border-forest-border bg-forest-soft/40"
                    : "border-terracotta-border bg-terracotta-soft/30"
                  : "border-paper-border bg-paper"
              }`}
            >
              <legend className="flex flex-wrap items-center gap-2 px-1 text-xs font-semibold text-ink-subtle">
                <span>Q{idx + 1}</span>
                <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${DIFFICULTY_STYLES[q.difficulty]}`}>
                  {q.difficulty}
                </span>
                <span className="text-ink-muted">
                  {getLocalizedAdaptiveText(q.conceptLabel, coreLang)}
                </span>
              </legend>

              <p className="mt-2 text-sm font-semibold leading-relaxed text-ink">
                {renderInlineCode(getLocalizedAdaptiveText(q.prompt, coreLang))}
              </p>

              {!result && (
                <div className="mt-2">
                  {!revealedHints[q.id] ? (
                    <button
                      type="button"
                      data-testid={`hint-btn-${q.id}`}
                      onClick={() => handleRevealHint(q.id)}
                      className="rounded-md border border-ochre-border bg-ochre-soft/60 px-2.5 py-1 text-[11px] font-semibold text-ochre hover:bg-ochre-soft"
                    >
                      Show Concept Hint (tracked as assisted)
                    </button>
                  ) : (
                    <p
                      data-testid={`hint-text-${q.id}`}
                      className="rounded-md border border-ochre-border bg-ochre-soft/60 px-3 py-1.5 text-xs text-ink"
                    >
                      <strong>Hint:</strong>{" "}
                      {renderInlineCode(getLocalizedAdaptiveText(q.remediationHint, coreLang))}
                    </p>
                  )}
                </div>
              )}

              <div className="mt-3 space-y-2">
                {q.options.map((opt) => {
                  const checked = answers[q.id] === opt.id;
                  const isCorrectOpt = opt.id === q.correctOptionId;
                  return (
                    <label
                      key={opt.id}
                      className={`flex cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2 text-sm transition-colors ${
                        qr && isCorrectOpt
                          ? "border-forest bg-forest-soft/70 text-ink"
                          : checked
                            ? "border-terracotta bg-terracotta-soft/50 text-ink"
                            : "border-paper-border bg-paper-card text-ink hover:border-ink-subtle"
                      }`}
                    >
                      <input
                        type="radio"
                        name={q.id}
                        value={opt.id}
                        checked={checked}
                        disabled={Boolean(result)}
                        onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: opt.id }))}
                        className="mt-0.5 h-4 w-4 shrink-0 accent-[#C24E2D]"
                      />
                      <span className="break-words">
                        {renderInlineCode(getLocalizedAdaptiveText(opt.text, coreLang))}
                      </span>
                    </label>
                  );
                })}
              </div>

              {qr && (
                <div className="mt-3 rounded-lg border border-paper-border bg-paper-card p-3 text-xs leading-relaxed text-ink">
                  <p className={`font-bold ${isCorrect ? "text-forest" : "text-terracotta"}`}>
                    {isCorrect ? "✓ Correct" : "○ Review needed"}
                  </p>
                  <p className="mt-1">
                    {renderInlineCode(getLocalizedAdaptiveText(q.explanation, coreLang))}
                  </p>
                  {!isCorrect && (
                    <p className="mt-1 font-medium text-terracotta">
                      Next step: {renderInlineCode(getLocalizedAdaptiveText(q.remediationHint, coreLang))}
                    </p>
                  )}
                </div>
              )}
            </fieldset>
          );
        })}

        {!result ? (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={onContinue}
              className="rounded-lg border border-paper-border bg-paper px-4 py-2 text-xs font-semibold text-ink-muted hover:text-ink"
            >
              Skip for now →
            </button>
            <button
              type="submit"
              data-testid={`submit-${stage}-btn`}
              className="rounded-lg bg-terracotta px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-terracotta-hover"
            >
              {stage === "diagnostic" ? "Check My Starting Point" : "Grade Transfer Assessment"}
            </button>
          </div>
        ) : (
          <div
            role="status"
            data-testid={`${stage}-result-summary`}
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-forest-border bg-forest-soft/50 p-4"
          >
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-forest" aria-hidden="true" />
              <div>
                <p className="text-sm font-bold text-ink">
                  {stage === "diagnostic" ? "Diagnostic Score" : "Transfer Score"}:{" "}
                  <span className="font-mono">{result.scorePercent}%</span> ({result.correct}/{result.total})
                </p>
                <p className="mt-0.5 text-xs text-ink-muted">
                  {result.gapConceptIds.length === 0
                    ? "All 3 concepts demonstrated — ready for the next stage!"
                    : `${result.gapConceptIds.length} gap(s) flagged and linked to your personalized focus plan.`}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleRetry}
                className="inline-flex items-center gap-1 rounded-lg border border-paper-border bg-paper-card px-3 py-2 text-xs font-semibold text-ink hover:border-terracotta hover:text-terracotta"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Retry</span>
              </button>
              <button
                type="button"
                data-testid={`${stage}-continue-btn`}
                onClick={onContinue}
                className="inline-flex items-center gap-1.5 rounded-lg bg-terracotta px-4 py-2 text-xs font-semibold text-white hover:bg-terracotta-hover"
              >
                <span>{continueLabel}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </form>
    </section>
  );
}
