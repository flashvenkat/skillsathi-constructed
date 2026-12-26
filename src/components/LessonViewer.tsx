"use client";

import { useState } from "react";
import { Loader2, Mic, Volume2 } from "lucide-react";
import { LinuxPermissionPlayground } from "@/components/playgrounds/LinuxPermissionPlayground";
import { OhmsLawCircuitLab } from "@/components/playgrounds/OhmsLawCircuitLab";
import { PhishingUrlLab } from "@/components/playgrounds/PhishingUrlLab";
import { PythonValidationSimulator } from "@/components/playgrounds/PythonValidationSimulator";
import type { AdaptiveLessonPlan } from "@/lib/adaptive/engine";
import type { PlatformLanguage } from "@/lib/languages";
import { getPlatformUiStrings, toCoreLanguage } from "@/lib/locales/platform-ui";
import type { LocalizedLessonView } from "@/lib/locales/types";

interface LessonViewerProps {
  lessonView: LocalizedLessonView;
  language: PlatformLanguage;
  onContinue: () => void;
  remediationNote?: string | null;
  onDismissRemediation?: () => void;
  adaptivePlan?: AdaptiveLessonPlan | null;
  onOpenDiagnostic?: () => void;
}

export function LessonViewer({
  lessonView,
  language,
  onContinue,
  remediationNote,
  onDismissRemediation,
  adaptivePlan,
  onOpenDiagnostic,
}: LessonViewerProps) {
  const fullUi = getPlatformUiStrings(language);
  const ui = fullUi.lesson;
  const voiceUi = fullUi.lessonVoice;
  const coreLang = toCoreLanguage(language);

  const [isTtsLoading, setIsTtsLoading] = useState(false);
  const [ttsStatus, setTtsStatus] = useState<string | null>(null);
  const [ttsAudioUrl, setTtsAudioUrl] = useState<string | null>(null);

  async function handleListen() {
    setIsTtsLoading(true);
    setTtsStatus(null);
    try {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          language: coreLang,
          text: lessonView.summary.slice(0, 500),
        }),
      });
      const data = (await res.json()) as {
        isLive?: boolean;
        audioBase64?: string | null;
        mimeType?: string | null;
        message?: string;
      };
      if (data.isLive && data.audioBase64) {
        const bin = atob(data.audioBase64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
        setTtsAudioUrl(
          URL.createObjectURL(
            new Blob([bytes], { type: data.mimeType ?? "audio/wav" })
          )
        );
      }
      setTtsStatus(data.message ?? voiceUi.demoTtsNote);
    } catch {
      setTtsStatus(voiceUi.demoTtsNote);
    } finally {
      setIsTtsLoading(false);
    }
  }

  return (
    <article className="space-y-6">
      {remediationNote && (
        <div
          role="status"
          data-testid="remediation-focus-banner"
          className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-terracotta-border bg-terracotta-soft/70 p-4 text-sm text-ink"
        >
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-terracotta">
              Focused Remediation From Teach-Back
            </p>
            <p className="mt-1">{remediationNote}</p>
          </div>
          {onDismissRemediation && (
            <button
              type="button"
              onClick={onDismissRemediation}
              className="rounded-lg border border-terracotta-border bg-paper-card px-2.5 py-1 text-xs font-semibold text-terracotta hover:bg-paper"
            >
              Dismiss
            </button>
          )}
        </div>
      )}
      <header className="rounded-xl border border-paper-border bg-paper-card p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-ink-muted">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-paper-muted px-3 py-1 text-ink">
              {lessonView.topic}
            </span>
            {lessonView.isAiTranslated && (
              <span
                data-testid="ai-translated-badge"
                className="rounded-full border border-ochre-border bg-ochre-soft px-2.5 py-0.5 text-[11px] font-semibold text-ochre"
              >
                {fullUi.aiTranslatedBadge}
              </span>
            )}
          </div>
          <span>{ui.estimatedMinutes(lessonView.estimatedMinutes)}</span>
        </div>
        <h2
          data-testid="lesson-title-heading"
          className="mt-3 text-2xl font-bold tracking-tight text-ink sm:text-3xl"
        >
          {lessonView.title}
        </h2>
        <p className="mt-2 text-base leading-relaxed text-ink-muted">
          {lessonView.summary}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleListen}
            disabled={isTtsLoading}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-terracotta bg-terracotta-soft px-4 py-2 text-xs font-semibold text-terracotta transition-colors hover:bg-terracotta hover:text-white disabled:opacity-50"
          >
            {isTtsLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Volume2 className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{voiceUi.listenBtn}</span>
          </button>

          <button
            type="button"
            onClick={onContinue}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-paper-border bg-paper px-4 py-2 text-xs font-semibold text-ink transition-colors hover:border-terracotta hover:text-terracotta"
          >
            <Mic className="h-4 w-4 text-terracotta" aria-hidden="true" />
            <span>{voiceUi.explainVoiceBtn}</span>
          </button>
        </div>

        {ttsStatus && (
          <p role="status" className="mt-2.5 text-xs font-medium text-ochre">
            {ttsStatus}
          </p>
        )}
        {ttsAudioUrl && (
          <audio controls src={ttsAudioUrl} className="mt-2.5 w-full" />
        )}

        <p className="mt-4 rounded-lg border border-ochre-border bg-ochre-soft px-3.5 py-2.5 text-xs font-medium text-ochre">
          {ui.displayOnlyNote}
        </p>
      </header>

      {adaptivePlan?.hasDiagnostic ? (
        <div
          role="status"
          data-testid="adaptive-lesson-plan-banner"
          className="rounded-xl border border-forest-border bg-forest-soft/50 p-4 text-sm text-ink"
        >
          <p className="text-xs font-bold uppercase tracking-wide text-forest">
            Personalized From Your Diagnostic Pre-Check
          </p>
          <p className="mt-1 text-xs leading-relaxed text-ink">{adaptivePlan.summary}</p>
        </div>
      ) : (
        onOpenDiagnostic && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-paper-border bg-paper-card px-4 py-3 text-xs text-ink-muted">
            <span>Want this lesson to highlight the exact concepts you need most?</span>
            <button
              type="button"
              onClick={onOpenDiagnostic}
              className="rounded-lg border border-terracotta-border bg-terracotta-soft px-3 py-1.5 font-semibold text-terracotta hover:bg-paper-muted"
            >
              Take 3-Q Diagnostic →
            </button>
          </div>
        )
      )}

      <div className="space-y-4">
        {lessonView.sections.map((section) => {
          const isPriority = Boolean(
            adaptivePlan?.hasDiagnostic && adaptivePlan.prioritySectionIds.includes(section.id)
          );
          const isFamiliar = Boolean(
            adaptivePlan?.hasDiagnostic &&
              !isPriority &&
              adaptivePlan.prioritySectionIds.length > 0
          );
          return (
          <section
            key={section.id}
            data-diagnostic-focus={isPriority ? "priority" : isFamiliar ? "familiar" : "none"}
            className={`rounded-xl border p-5 shadow-sm sm:p-6 ${
              isPriority
                ? "border-terracotta bg-terracotta-soft/20"
                : "border-paper-border bg-paper-card"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-semibold text-ink">
                {section.title}
              </h3>
              {isPriority && (
                <span className="rounded-full border border-terracotta-border bg-terracotta-soft px-2.5 py-0.5 text-[11px] font-bold text-terracotta">
                  Focus First (Diagnostic Gap)
                </span>
              )}
              {isFamiliar && (
                <span className="rounded-full border border-forest-border bg-forest-soft px-2.5 py-0.5 text-[11px] font-semibold text-forest">
                  Looks Familiar ✓
                </span>
              )}
            </div>
            <p className="mt-2 text-base leading-relaxed text-ink-muted">
              {section.body}
            </p>
            {section.codeExample && (
              <div className="mt-4 overflow-hidden rounded-lg border border-paper-border bg-[#231F1C] text-[#FAF6EE]">
                <pre className="overflow-x-auto whitespace-pre-wrap break-words p-4 font-mono text-xs leading-relaxed sm:text-sm">
                  <code>{section.codeExample}</code>
                </pre>
                {section.codeCaption && (
                  <p className="border-t border-[#3A342F] bg-[#2B2622] px-4 py-2 text-xs text-[#DFD5C8]">
                    {section.codeCaption}
                  </p>
                )}
              </div>
            )}
          </section>
          );
        })}
      </div>

      {/* Interactive Playground per Lesson */}
      <div id="interactive-playground">
        {lessonView.id === "linux-permissions-01" && (
          <LinuxPermissionPlayground language={language} />
        )}
        {lessonView.id === "python-validation-01" && (
          <PythonValidationSimulator language={language} />
        )}
        {lessonView.id === "phishing-urls-01" && (
          <PhishingUrlLab language={language} />
        )}
        {lessonView.id === "ohms-law-01" && (
          <OhmsLawCircuitLab />
        )}
      </div>

      {/* Inline Genuine Historical Sarvam Audio/Video Evidence */}
      <section
        data-testid="lesson-inline-sarvam-proof"
        aria-label="Recorded live Sarvam evidence"
        className="rounded-xl border border-forest-border bg-forest-soft/40 p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-forest">
              Hear Genuine Historical Live Sarvam Output
            </p>
            <p className="mt-0.5 text-xs text-ink-muted">
              Prerecorded under strict API limits prior to public freeze — plays at ₹0 inside this lesson.
            </p>
          </div>
          <span className="rounded-full border border-forest-border bg-paper-card px-2.5 py-0.5 text-[10px] font-bold text-forest">
            Recorded Live Evidence
          </span>
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-paper-border bg-paper-card p-3">
            <p className="text-xs font-semibold text-ink">
              Content Studio Dubbing · EN → HI (15s)
            </p>
            <video
              controls
              preload="metadata"
              src="/evidence/dubbing-15s-hi.mp4"
              className="mt-2 aspect-video w-full rounded border border-paper-border bg-black"
            />
          </div>
          <div className="rounded-lg border border-paper-border bg-paper-card p-3">
            <p className="text-xs font-semibold text-ink">
              Samvaad v3 Voice Agent · EN → HI Reply (11.55s)
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-ink-muted">
              &ldquo;देखिए, Mod 600 बेहतर है क्योंकि इससे सिर्फ owner को ही file read और write करने का access मिलता है।&rdquo;
            </p>
            <audio
              controls
              preload="metadata"
              src="/evidence/samvaad-v3-hindi-turn.mp3"
              className="mt-2 w-full"
            />
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-paper-border bg-paper-card p-5 shadow-sm sm:p-6">
        <h3 className="text-lg font-semibold text-ink">
          {ui.practicalExamples}
        </h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-1">
          {lessonView.practicalExamples.map((ex) => (
            <div
              key={ex.id}
              className="rounded-lg border border-paper-border bg-paper p-4"
            >
              <p className="text-sm font-semibold text-ink">{ex.title}</p>
              <pre className="mt-2 overflow-x-auto whitespace-pre-wrap break-words rounded bg-[#231F1C] px-3 py-2 font-mono text-xs text-[#FAF6EE] sm:text-sm">
                <code>{ex.command}</code>
              </pre>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                {ex.explanation}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-paper-border bg-paper-card p-5 shadow-sm sm:p-6">
        <h3 className="text-lg font-semibold text-ink">{ui.commonMistakes}</h3>
        <div className="mt-4 space-y-3">
          {lessonView.commonMistakes.map((item) => (
            <div
              key={item.id}
              className="rounded-lg border border-terracotta-border bg-terracotta-soft/50 p-4"
            >
              <p className="text-sm font-semibold text-ink">{item.mistake}</p>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                <span className="font-semibold text-forest">{ui.fixLabel} </span>
                {item.fix}
              </p>
            </div>
          ))}
        </div>
      </section>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={onContinue}
          className="rounded-lg bg-terracotta px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-terracotta-hover"
        >
          {ui.nextToTeachBack}
        </button>
      </div>
    </article>
  );
}
