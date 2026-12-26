import { getLessonById } from "@/lib/lessons";
import type { AdaptiveProgressRecord, LessonProgressRecord } from "@/lib/types";

export interface ConceptNode {
  id: string;
  label: string;
  sectionId: string;
  prerequisites: string[];
  recommendedActivity: string;
  targetTab: "learn" | "teachBack" | "quiz" | "transfer";
  masteryCriteria: string;
}

export interface ConceptNodeStatus extends ConceptNode {
  status: "mastered" | "gap" | "misconception" | "untested";
}

export interface ExplainableRecommendation {
  id: string;
  detectedGap: string;
  evidenceFromResponse: string;
  conceptRequiringRevision: string;
  recommendedActivity: string;
  selectionReason: string;
  masteryCriteria: string;
  targetTab: "diagnostic" | "learn" | "teachBack" | "quiz" | "transfer";
  priority: "high" | "medium" | "low";
}

export const CONCEPT_GRAPHS: Record<string, ConceptNode[]> = {
  "ohms-law-01": [
    {
      id: "rubric-ohms-formula",
      label: "Voltage, Current & Resistance Roles",
      sectionId: "vir-fundamentals",
      prerequisites: [],
      recommendedActivity: "Review Section 1 & Open-Circuit Example",
      targetTab: "learn",
      masteryCriteria: "Pass diagnostic/transfer item on V vs I and explain their distinct roles in Teach-Back.",
    },
    {
      id: "rubric-ohms-causality",
      label: "Inverse I = V/R Causality & Current Conservation",
      sectionId: "causality-inverse",
      prerequisites: ["rubric-ohms-formula"],
      recommendedActivity: "Experiment in Ohm's Law Circuit Lab (100 Ω → 200 Ω) & Teach-Back",
      targetTab: "learn",
      masteryCriteria: "Explain why doubling R halves I at fixed V and pass the series ammeter transfer check without active misconceptions.",
    },
    {
      id: "rubric-ohms-units-power",
      label: "SI Units (kΩ/mA) & Power Safety (P = VI)",
      sectionId: "power-units-safety",
      prerequisites: ["rubric-ohms-causality"],
      recommendedActivity: "Test 0 Ω Short-Circuit & 0.25 W Power Limit in Circuit Lab",
      targetTab: "learn",
      masteryCriteria: "Convert kΩ/mA accurately and verify P = VI within resistor wattage limits in Quiz & Transfer.",
    },
  ],
  "linux-permissions-01": [
    {
      id: "rubric-rwx",
      label: "Read (4), Write (2), Execute (1) Bits",
      sectionId: "rwx-basics",
      prerequisites: [],
      recommendedActivity: "Review Section 1 & Test rwx Checkboxes",
      targetTab: "learn",
      masteryCriteria: "Distinguish file vs directory rwx behavior in Diagnostic & Teach-Back.",
    },
    {
      id: "rubric-ugo",
      label: "Owner (u), Group (g), Others (o) Scopes",
      sectionId: "who-ugo",
      prerequisites: ["rubric-rwx"],
      recommendedActivity: "Practice Scope Toggles in Linux Permission Playground",
      targetTab: "learn",
      masteryCriteria: "Identify all three scopes in ls -l mode strings and Teach-Back.",
    },
    {
      id: "rubric-chmod-640",
      label: "Least-Privilege chmod (600 / 640 vs 777)",
      sectionId: "chmod-notation",
      prerequisites: ["rubric-ugo"],
      recommendedActivity: "Compare 600 vs 777 in Linux Playground & Clear Misconception",
      targetTab: "teachBack",
      masteryCriteria: "Explain why chmod 777 violates least privilege and pass the secret-file Transfer check.",
    },
  ],
  "python-validation-01": [
    {
      id: "rubric-py-parse",
      label: "Explicit Parsing & Bounds Validation",
      sectionId: "never-trust-input",
      prerequisites: [],
      recommendedActivity: "Review Never-Trust-Input Section & Safe Parsing",
      targetTab: "learn",
      masteryCriteria: "Enforce explicit int()/json.loads() parsing with min/max bounds.",
    },
    {
      id: "rubric-py-allowlist",
      label: "Allowlist Over Blocklist Validation",
      sectionId: "allowlist-over-blocklist",
      prerequisites: ["rubric-py-parse"],
      recommendedActivity: "Review Allowlist Section & Quiz",
      targetTab: "quiz",
      masteryCriteria: "Use strict allowlists rather than fragile blocklists.",
    },
    {
      id: "rubric-py-no-eval",
      label: "Reject eval() / Arbitrary Code Execution",
      sectionId: "never-eval",
      prerequisites: ["rubric-py-allowlist"],
      recommendedActivity: "Test Malicious Input in Python Validation Simulator",
      targetTab: "learn",
      masteryCriteria: "Explain why eval() executes arbitrary code and pass safe parsing checks.",
    },
  ],
  "phishing-urls-01": [
    {
      id: "rubric-phish-domain",
      label: "Registrable Domain vs Subdomain Spoofing",
      sectionId: "anatomy-of-url",
      prerequisites: [],
      recommendedActivity: "Inspect URLs in Phishing URL Lab",
      targetTab: "learn",
      masteryCriteria: "Identify true registrable domain right-to-left before the first '/'.",
    },
    {
      id: "rubric-phish-https",
      label: "HTTPS Encryption vs Identity Myth",
      sectionId: "lookalikes-and-at",
      prerequisites: ["rubric-phish-domain"],
      recommendedActivity: "Review HTTPS Myth & Complete Teach-Back",
      targetTab: "teachBack",
      masteryCriteria: "Explain why HTTPS does not prove legitimacy and pass Transfer check.",
    },
    {
      id: "rubric-phish-tricks",
      label: "Userinfo '@', Shorteners & Urgency Tactics",
      sectionId: "urgency-and-shorteners",
      prerequisites: ["rubric-phish-https"],
      recommendedActivity: "Complete Phishing Quiz & Transfer Scenarios",
      targetTab: "transfer",
      masteryCriteria: "Detect '@' redirect tricks and verify links via official channels.",
    },
  ],
};

export function buildConceptGraphState(
  lessonId: string,
  adaptive: AdaptiveProgressRecord | null | undefined
): ConceptNodeStatus[] {
  const nodes = CONCEPT_GRAPHS[lessonId] ?? [];
  const activeMisconceptionRubrics = new Set(
    (adaptive?.misconceptionStates ?? [])
      .filter((m) => m.status === "active")
      .map((m) => m.linkedRubricId)
  );
  const dxMastered = new Set(adaptive?.diagnosticMasteredConcepts ?? []);
  const dxGaps = new Set(adaptive?.diagnosticGapConcepts ?? []);
  const trMastered = new Set(adaptive?.transferMasteredConcepts ?? []);
  const trGaps = new Set(adaptive?.transferGapConcepts ?? []);

  return nodes.map((node) => {
    let status: ConceptNodeStatus["status"] = "untested";
    if (activeMisconceptionRubrics.has(node.id)) {
      status = "misconception";
    } else if (trGaps.has(node.id) || dxGaps.has(node.id)) {
      status = trMastered.has(node.id) ? "mastered" : "gap";
    } else if (trMastered.has(node.id) || dxMastered.has(node.id)) {
      status = "mastered";
    }
    return { ...node, status };
  });
}

export function buildExplainableRecommendations(
  lessonId: string,
  adaptive: AdaptiveProgressRecord | null | undefined,
  progress: LessonProgressRecord | null | undefined
): ExplainableRecommendation[] {
  const lesson = getLessonById(lessonId);
  const nodes = buildConceptGraphState(lessonId, adaptive);
  const recommendations: ExplainableRecommendation[] = [];

  if (!adaptive || adaptive.diagnosticScore === null) {
    return [
      {
        id: "rec-start-diagnostic",
        detectedGap: "Baseline conceptual state not yet measured",
        evidenceFromResponse: "No Diagnostic Pre-Check completed in the current session.",
        conceptRequiringRevision: lesson?.title.en ?? lessonId,
        recommendedActivity: "Complete the 3-question Diagnostic Pre-Check",
        selectionReason:
          "Measuring prerequisite and causal understanding first prevents wasted study time on already-mastered concepts.",
        masteryCriteria: "Answer all 3 diagnostic items (ideally without hints) to generate a targeted learning path.",
        targetTab: "diagnostic",
        priority: "high",
      },
    ];
  }

  // 1. Active misconceptions take highest priority
  const activeMisconceptions = (adaptive.misconceptionStates ?? []).filter(
    (m) => m.status === "active"
  );
  for (const m of activeMisconceptions) {
    const linkedNode = nodes.find((n) => n.id === m.linkedRubricId);
    recommendations.push({
      id: `rec-misconception-${m.code}`,
      detectedGap: `Active conceptual misconception: ${m.label}`,
      evidenceFromResponse: `Flagged during Teach-Back evaluation (repeat count: ${m.repeatCount}).`,
      conceptRequiringRevision: linkedNode?.label ?? m.linkedRubricId,
      recommendedActivity: linkedNode?.recommendedActivity ?? "Revisit interactive lab and resubmit Teach-Back",
      selectionReason:
        "Unresolved misconceptions cause systematic errors even when formulas or definitions are memorized; targeted lab testing + explanation directly confronts the flawed mental model.",
      masteryCriteria:
        linkedNode?.masteryCriteria ??
        "Submit a >= 20-char Teach-Back satisfying the linked rubric criterion or pass the corresponding Transfer question.",
      targetTab: "teachBack",
      priority: "high",
    });
  }

  // 2. Diagnostic / Transfer gaps ordered by prerequisite DAG
  for (const node of nodes) {
    if (node.status === "gap") {
      const unmetPrereq = node.prerequisites.find(
        (p) => nodes.find((n) => n.id === p)?.status !== "mastered"
      );
      recommendations.push({
        id: `rec-gap-${node.id}`,
        detectedGap: `Conceptual gap in ${node.label}`,
        evidenceFromResponse: `Missed assessment item mapped to '${node.id}' (Diagnostic: ${adaptive.diagnosticScore ?? 0}%).`,
        conceptRequiringRevision: node.label,
        recommendedActivity: node.recommendedActivity,
        selectionReason: unmetPrereq
          ? `Prerequisite concept '${unmetPrereq}' should be solidified alongside this topic to prevent cascading errors.`
          : `Directly targets the missed concept without repeating sections you already answered correctly.`,
        masteryCriteria: node.masteryCriteria,
        targetTab: node.targetTab,
        priority: "high",
      });
    }
  }

  // 3. If no open gaps/misconceptions, guide to next uncompleted stage
  if (recommendations.length === 0) {
    if (progress?.lastTeachBackScore === null || progress?.lastTeachBackScore === undefined) {
      recommendations.push({
        id: "rec-teachback",
        detectedGap: "Independent explanation (Teach-Back) not yet verified",
        evidenceFromResponse: "Diagnostic passed, but no Teach-Back explanation recorded yet.",
        conceptRequiringRevision: "Verbal / written conceptual synthesis",
        recommendedActivity: "Complete Teach-Back in your own words",
        selectionReason:
          "Retrieval practice in your own words verifies understanding beyond multiple-choice recognition.",
        masteryCriteria: "Achieve >= 67/100 on Teach-Back with zero active misconceptions.",
        targetTab: "teachBack",
        priority: "medium",
      });
    } else if (adaptive.transferScore === null) {
      recommendations.push({
        id: "rec-transfer",
        detectedGap: "Unfamiliar-scenario transfer not yet verified",
        evidenceFromResponse: `Teach-Back scored ${progress.lastTeachBackScore}/100; Transfer Post-Check is pending.`,
        conceptRequiringRevision: "Cross-context transfer",
        recommendedActivity: "Complete the 3-question Transfer Assessment",
        selectionReason:
          "Testing on non-overlapping, unfamiliar scenarios confirms genuine transfer rather than short-term recall.",
        masteryCriteria: "Score 100% on Transfer scenarios without hints for Independent Mastery.",
        targetTab: "transfer",
        priority: "medium",
      });
    } else {
      recommendations.push({
        id: "rec-maintain",
        detectedGap: "No open conceptual gaps in current session",
        evidenceFromResponse: `Measured Diagnostic ${adaptive.diagnosticScore}% → Transfer ${adaptive.transferScore}% (Hints used: ${adaptive.hintsUsed}).`,
        conceptRequiringRevision: "Long-term retention",
        recommendedActivity: "Follow the 7-Day Spaced Revision Plan or try another module",
        selectionReason:
          "All core concepts and transfer checks passed; spaced retrieval protects against forgetting.",
        masteryCriteria: "Complete scheduled Day 1 / Day 3 / Day 7 revision checkpoints.",
        targetTab: "learn",
        priority: "low",
      });
    }
  }

  return recommendations;
}
