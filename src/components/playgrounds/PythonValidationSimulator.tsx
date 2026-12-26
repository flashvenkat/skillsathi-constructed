"use client";

import { useState } from "react";
import { CheckCircle2, Code2, XCircle } from "lucide-react";
import type { PlatformLanguage } from "@/lib/languages";
import { getPlatformUiStrings } from "@/lib/locales/platform-ui";

interface PythonValidationSimulatorProps {
  language: PlatformLanguage;
}

interface SampleInput {
  id: string;
  label: string;
  rawValue: string;
}

const SAMPLES: SampleInput[] = [
  { id: "valid-25", label: '"25"', rawValue: "25" },
  { id: "padded-18", label: '"  18  "', rawValue: "  18  " },
  { id: "out-of-range", label: '"-5"', rawValue: "-5" },
  { id: "non-numeric", label: '"abc"', rawValue: "abc" },
  {
    id: "injection-attempt",
    label: '"__import__(\'os\')"',
    rawValue: "__import__('os')",
  },
];

interface TraceStep {
  step: string;
  passed: boolean;
  detail: string;
}

function simulateParseAge(raw: string): {
  accepted: boolean;
  parsedAge?: number;
  steps: TraceStep[];
} {
  const cleaned = raw.trim();
  const steps: TraceStep[] = [
    {
      step: "1. raw.strip()",
      passed: cleaned.length > 0,
      detail:
        cleaned.length > 0
          ? `Cleaned string: "${cleaned}"`
          : "Empty input rejected",
    },
  ];

  if (cleaned.length === 0) {
    return { accepted: false, steps };
  }

  const isStrictInt = /^-?\d+$/.test(cleaned);
  const num = Number(cleaned);
  if (!isStrictInt || !Number.isSafeInteger(num)) {
    steps.push({
      step: "2. int(cleaned)",
      passed: false,
      detail:
        "Raises ValueError — non-integer or code-like string safely rejected (no eval() used).",
    });
    return { accepted: false, steps };
  }

  steps.push({
    step: "2. int(cleaned)",
    passed: true,
    detail: `Parsed integer: ${num}`,
  });

  const inRange = num >= 1 && num <= 120;
  steps.push({
    step: "3. 1 <= age <= 120",
    passed: inRange,
    detail: inRange
      ? "Within valid domain bounds (1–120)"
      : "Raises ValueError — out of valid range (1–120)",
  });

  return {
    accepted: inRange,
    parsedAge: inRange ? num : undefined,
    steps,
  };
}

export function PythonValidationSimulator({
  language,
}: PythonValidationSimulatorProps) {
  const [selectedId, setSelectedId] = useState<string>(SAMPLES[0]!.id);
  const currentSample =
    SAMPLES.find((s) => s.id === selectedId) ?? SAMPLES[0]!;
  const trace = simulateParseAge(currentSample.rawValue);
  const p = getPlatformUiStrings(language).playgrounds;
  const t = { title: p.pythonTitle, subtitle: p.pythonSubtitle, badge: p.pythonBadge };

  return (
    <section
      aria-label={t.title}
      className="rounded-xl border border-paper-border bg-paper-card p-6 shadow-sm"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Code2 className="h-5 w-5 text-terracotta" aria-hidden="true" />
            <h3 className="text-lg font-bold text-ink">{t.title}</h3>
          </div>
          <p className="mt-1 text-sm text-ink-muted">{t.subtitle}</p>
        </div>
        <span className="rounded-full border border-ochre-border bg-ochre-soft px-3 py-1 text-xs font-medium text-ochre">
          {t.badge}
        </span>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {SAMPLES.map((sample) => {
          const active = sample.id === currentSample.id;
          return (
            <button
              key={sample.id}
              type="button"
              onClick={() => setSelectedId(sample.id)}
              aria-pressed={active}
              className={`rounded-lg border px-3 py-1.5 font-mono text-xs font-semibold transition-colors ${
                active
                  ? "border-terracotta bg-terracotta-soft text-terracotta"
                  : "border-paper-border bg-paper text-ink-muted hover:text-ink"
              }`}
            >
              {sample.label}
            </button>
          );
        })}
      </div>

      <div className="mt-5 space-y-2.5">
        {trace.steps.map((s) => (
          <div
            key={s.step}
            className={`flex items-start gap-3 rounded-lg border p-3.5 text-sm ${
              s.passed
                ? "border-forest-border bg-forest-soft/60"
                : "border-terracotta-border bg-terracotta-soft/60"
            }`}
          >
            {s.passed ? (
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-forest"
                aria-hidden="true"
              />
            ) : (
              <XCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-terracotta"
                aria-hidden="true"
              />
            )}
            <div>
              <p className="font-mono text-xs font-bold text-ink">{s.step}</p>
              <p className="mt-0.5 text-xs text-ink-muted">{s.detail}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
