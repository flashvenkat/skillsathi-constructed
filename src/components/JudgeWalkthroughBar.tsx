"use client";

import { CheckCircle2, Compass, ShieldCheck, X } from "lucide-react";

export type WalkthroughStepId =
  | "diagnostic"
  | "learn"
  | "teachBack"
  | "quiz"
  | "transfer"
  | "progress"
  | "v3lab";

interface JudgeWalkthroughBarProps {
  currentTab: string;
  onJump: (step: WalkthroughStepId) => void;
  onClose: () => void;
}

const WALKTHROUGH_STEPS: Array<{
  id: WalkthroughStepId;
  label: string;
  sarvamRole: string;
  modeTag: string;
}> = [
  {
    id: "diagnostic",
    label: "1. Diagnostic",
    sarvamRole: "Sarvam Translate (11 languages) + deterministic pre-check",
    modeTag: "Offline Demo",
  },
  {
    id: "learn",
    label: "2. Focus Lab",
    sarvamRole: "Sarvam TTS (latest model) + Document AI / Embeddings (Study Studio)",
    modeTag: "Offline Demo · Live-Verified",
  },
  {
    id: "teachBack",
    label: "3. Teach-Back",
    sarvamRole: "Saaras STT + Sarvam 105B + Sarvam Prism misconception check + LID/Transliterate",
    modeTag: "Offline Demo · Live-Verified",
  },
  {
    id: "quiz",
    label: "4. Quiz",
    sarvamRole: "Deterministic 5-Q mastery check (no LLM hallucination in grading)",
    modeTag: "Deterministic",
  },
  {
    id: "transfer",
    label: "5. Transfer",
    sarvamRole: "Comparable new scenarios testing real transfer vs. memorization",
    modeTag: "Deterministic",
  },
  {
    id: "progress",
    label: "6. Impact Report",
    sarvamRole: "Pre→Post delta, misconceptions corrected & adaptive interval schedule",
    modeTag: "Local-Only",
  },
  {
    id: "v3lab",
    label: "7. 10/10 Proof",
    sarvamRole: "Playable Sarvam Dictate, Content Studio Dubbing MP4 & Samvaad v3 MP3",
    modeTag: "Recorded Live Evidence",
  },
];

export function JudgeWalkthroughBar({
  currentTab,
  onJump,
  onClose,
}: JudgeWalkthroughBarProps) {
  const activeIdx = WALKTHROUGH_STEPS.findIndex((s) => s.id === currentTab);
  const currentStep = activeIdx >= 0 ? WALKTHROUGH_STEPS[activeIdx] : WALKTHROUGH_STEPS[0];

  return (
    <aside
      aria-label="90-second judge walkthrough"
      data-testid="judge-walkthrough-bar"
      className="mb-4 rounded-xl border border-forest-border bg-forest-soft/50 p-3.5 shadow-sm"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-start gap-2">
          <Compass className="mt-0.5 h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-forest">
              90-Second Judge Walkthrough — Zero Sign-In · Zero API Keys · ₹0 Cost
            </p>
            {currentStep && (
              <p className="mt-0.5 text-xs text-ink">
                <strong className="text-ink">Sarvam in this step:</strong> {currentStep.sarvamRole}{" "}
                <span className="ml-1 inline-flex items-center gap-1 rounded-full border border-forest-border bg-paper-card px-2 py-0.5 text-[10px] font-semibold text-forest">
                  <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                  {currentStep.modeTag}
                </span>
              </p>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close judge walkthrough"
          className="rounded-md border border-paper-border bg-paper-card p-1 text-ink-muted hover:text-ink"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {WALKTHROUGH_STEPS.map((step, idx) => {
          const isCurrent = currentTab === step.id;
          const isDone = activeIdx > idx;
          return (
            <button
              key={step.id}
              type="button"
              onClick={() => onJump(step.id)}
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                isCurrent
                  ? "border-forest bg-forest text-white"
                  : isDone
                    ? "border-forest-border bg-paper-card text-forest hover:bg-forest-soft"
                    : "border-paper-border bg-paper-card text-ink-muted hover:border-forest hover:text-ink"
              }`}
            >
              {isDone && <CheckCircle2 className="h-3 w-3" aria-hidden="true" />}
              <span>{step.label}</span>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
