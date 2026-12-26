"use client";

import { ArrowRight, CheckCircle2, GitBranch, Lightbulb, ShieldAlert } from "lucide-react";
import {
  buildConceptGraphState,
  buildExplainableRecommendations,
} from "@/lib/adaptive/concept-graph";
import type { AdaptiveProgressRecord, LessonProgressRecord } from "@/lib/types";

interface ExplainableLearningPanelProps {
  lessonId: string;
  adaptive: AdaptiveProgressRecord | null | undefined;
  progress: LessonProgressRecord | null | undefined;
  onActionNavigate?: (
    tab: "diagnostic" | "learn" | "teachBack" | "quiz" | "transfer",
    lessonId?: string
  ) => void;
}

const STATUS_STYLE = {
  mastered: "border-forest-border bg-forest-soft text-forest",
  gap: "border-ochre-border bg-ochre-soft text-ochre",
  misconception: "border-terracotta-border bg-terracotta-soft text-terracotta",
  untested: "border-paper-border bg-paper text-ink-muted",
} as const;

const STATUS_LABEL = {
  mastered: "Mastered",
  gap: "Gap Detected",
  misconception: "Active Misconception",
  untested: "Not Yet Measured",
} as const;

export function ExplainableLearningPanel({
  lessonId,
  adaptive,
  progress,
  onActionNavigate,
}: ExplainableLearningPanelProps) {
  const nodes = buildConceptGraphState(lessonId, adaptive);
  const recommendations = buildExplainableRecommendations(lessonId, adaptive, progress);

  return (
    <div className="space-y-6">
      {/* Prerequisite Concept Knowledge Graph */}
      <section
        data-testid="concept-graph-panel"
        className="rounded-xl border border-paper-border bg-paper-card p-5 shadow-sm sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <GitBranch className="h-4 w-4 text-terracotta" aria-hidden="true" />
            <h3 className="text-lg font-bold text-ink">
              Prerequisite Concept Knowledge Graph
            </h3>
          </div>
          <span className="text-xs text-ink-muted">
            Ordered dependency path (Foundational → Applied → Transfer)
          </span>
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {nodes.map((node, idx) => (
            <div
              key={node.id}
              className={`relative rounded-xl border p-4 ${STATUS_STYLE[node.status]}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wide">
                  Step {idx + 1}
                </span>
                <span className="rounded-full border border-current/25 bg-white/60 px-2 py-0.5 text-[10px] font-bold">
                  {STATUS_LABEL[node.status]}
                </span>
              </div>
              <p className="mt-2 text-sm font-bold text-ink">{node.label}</p>
              <p className="mt-1 text-[11px] text-ink-muted">
                {node.prerequisites.length > 0
                  ? `Requires: ${node.prerequisites.join(", ")}`
                  : "Entry concept (no prerequisites)"}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Explainable Learning Recommendations */}
      <section
        data-testid="explainable-recommendations-panel"
        className="rounded-xl border border-paper-border bg-paper-card p-5 shadow-sm sm:p-6"
      >
        <div className="flex items-center gap-2">
          <Lightbulb className="h-4 w-4 text-terracotta" aria-hidden="true" />
          <h3 className="text-lg font-bold text-ink">
            Explainable Learning Recommendations
          </h3>
        </div>
        <p className="mt-1 text-xs text-ink-muted">
          Every recommendation transparently shows the detected gap, learner evidence, pedagogical rationale, and mastery criteria.
        </p>

        <div className="mt-4 space-y-3">
          {recommendations.map((rec) => (
            <article
              key={rec.id}
              className="rounded-xl border border-paper-border bg-paper p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  {rec.priority === "high" ? (
                    <ShieldAlert className="h-4 w-4 text-terracotta" aria-hidden="true" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4 text-forest" aria-hidden="true" />
                  )}
                  <h4 className="text-sm font-bold text-ink">{rec.detectedGap}</h4>
                </div>
                {onActionNavigate && (
                  <button
                    type="button"
                    onClick={() => onActionNavigate(rec.targetTab, lessonId)}
                    className="inline-flex items-center gap-1 rounded-lg bg-terracotta px-3 py-1.5 text-xs font-semibold text-white hover:bg-terracotta-hover"
                  >
                    <span>Start Recommended Activity</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              <dl className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
                <div className="rounded-lg border border-paper-border bg-paper-card p-2.5">
                  <dt className="font-semibold text-ink-muted">Evidence From Learner Responses</dt>
                  <dd className="mt-0.5 text-ink">{rec.evidenceFromResponse}</dd>
                </div>
                <div className="rounded-lg border border-paper-border bg-paper-card p-2.5">
                  <dt className="font-semibold text-ink-muted">Concept Requiring Revision</dt>
                  <dd className="mt-0.5 text-ink">{rec.conceptRequiringRevision}</dd>
                </div>
                <div className="rounded-lg border border-paper-border bg-paper-card p-2.5">
                  <dt className="font-semibold text-ink-muted">Recommended Activity &amp; Reason</dt>
                  <dd className="mt-0.5 text-ink">
                    <strong>{rec.recommendedActivity}:</strong> {rec.selectionReason}
                  </dd>
                </div>
                <div className="rounded-lg border border-paper-border bg-paper-card p-2.5">
                  <dt className="font-semibold text-ink-muted">Evidence Required for Mastery</dt>
                  <dd className="mt-0.5 text-ink">{rec.masteryCriteria}</dd>
                </div>
              </dl>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
