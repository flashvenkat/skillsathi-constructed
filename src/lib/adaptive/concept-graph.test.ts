import { describe, expect, it } from "vitest";
import {
  buildConceptGraphState,
  buildExplainableRecommendations,
} from "@/lib/adaptive/concept-graph";
import type { AdaptiveProgressRecord } from "@/lib/types";

describe("Prerequisite Concept Graph & Explainable Recommendations", () => {
  it("prompts for baseline diagnostic when no session exists", () => {
    const recs = buildExplainableRecommendations("ohms-law-01", null, null);
    expect(recs).toHaveLength(1);
    expect(recs[0]!.targetTab).toBe("diagnostic");
    expect(recs[0]!.detectedGap).toContain("Baseline");
  });

  it("prioritizes active misconceptions and exposes all 6 explainability fields", () => {
    const adaptive: AdaptiveProgressRecord = {
      lessonId: "ohms-law-01",
      sessionId: "sess-test-1",
      sessionStartedAt: "2026-12-26T12:00:00.000Z",
      diagnosticScore: 33,
      diagnosticMasteredConcepts: ["rubric-ohms-formula"],
      diagnosticGapConcepts: ["rubric-ohms-causality", "rubric-ohms-units-power"],
      transferScore: null,
      transferMasteredConcepts: [],
      transferGapConcepts: [],
      misconceptionsDetected: ["Resistance increases current"],
      misconceptionsCorrected: [],
      misconceptionStates: [
        {
          code: "ohms_resistance_increases_current",
          label: "Resistance increases current",
          linkedRubricId: "rubric-ohms-causality",
          status: "active",
          detectedAt: "2026-12-26T12:01:00.000Z",
          repeatCount: 1,
        },
      ],
      hintsUsed: 0,
      attempts: 1,
      history: [],
      updatedAt: "2026-12-26T12:01:00.000Z",
    };

    const graph = buildConceptGraphState("ohms-law-01", adaptive);
    expect(graph.map((n) => n.status)).toEqual(["mastered", "misconception", "gap"]);

    const recs = buildExplainableRecommendations("ohms-law-01", adaptive, null);
    expect(recs.length).toBeGreaterThanOrEqual(2);
    for (const r of recs) {
      expect(r.detectedGap.length).toBeGreaterThan(5);
      expect(r.evidenceFromResponse.length).toBeGreaterThan(5);
      expect(r.conceptRequiringRevision.length).toBeGreaterThan(5);
      expect(r.recommendedActivity.length).toBeGreaterThan(5);
      expect(r.selectionReason.length).toBeGreaterThan(10);
      expect(r.masteryCriteria.length).toBeGreaterThan(10);
    }
    expect(recs[0]!.id).toContain("ohms_resistance_increases_current");
  });
});
