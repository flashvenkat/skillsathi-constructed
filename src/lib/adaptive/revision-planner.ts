import { labelConcept } from "@/lib/adaptive/engine";
import type { AdaptiveProgressRecord, LessonProgressRecord } from "@/lib/types";

export interface RevisionPlanDay {
  day: number;
  title: string;
  focusConcept: string;
  activity: string;
  practiceLabTask: string;
  goal: string;
  checkType: "lesson" | "lab" | "teach_back" | "quiz" | "transfer" | "review";
}

export interface PersonalRevisionPlan {
  lessonId: string;
  generatedAt: string;
  source: "local_deterministic";
  coworkExportReady: true;
  coworkStatus: "disabled_unclaimed";
  privacyGuarantee: string;
  weakConcepts: string[];
  activeMisconceptions: string[];
  days: RevisionPlanDay[];
  milestone: string;
}

const LAB_TASK_BY_LESSON: Record<string, string> = {
  "linux-permissions-01": "Build 600, 640, and 750 in the Linux Lab and explain why 777 is unsafe.",
  "python-validation-01": "Run invalid string, negative number, and eval() payloads inside the Python Simulator.",
  "phishing-urls-01": "Inspect all non-clickable .invalid links in the Phishing Lab using right-to-left parsing.",
};

/**
 * Generates a deterministic, privacy-preserving 7-day Personal Revision Plan
 * strictly from local session gaps and misconception flags.
 * Zero PII, names, emails, recordings, or raw prose are included.
 */
export function buildSevenDayRevisionPlan(input: {
  lessonId: string;
  adaptive?: AdaptiveProgressRecord | null;
  progress?: LessonProgressRecord | null;
  now?: Date;
}): PersonalRevisionPlan {
  const { lessonId, adaptive, progress, now = new Date() } = input;
  const rawGaps =
    adaptive?.transferScore !== null && adaptive?.transferScore !== undefined
      ? adaptive.transferGapConcepts
      : adaptive?.diagnosticGapConcepts ?? [];
  const weakConcepts = rawGaps.map(labelConcept);

  const activeMisconceptions = (adaptive?.misconceptionStates ?? [])
    .filter((m) => m.status === "active")
    .map((m) => m.label);

  const primaryFocus = weakConcepts[0] ?? activeMisconceptions[0] ?? "Core concept reinforcement";
  const secondaryFocus = weakConcepts[1] ?? "Edge cases & safe defaults";
  const labTask = LAB_TASK_BY_LESSON[lessonId] ?? "Review key examples in the safe interactive lab.";

  const days: RevisionPlanDay[] = [
    {
      day: 1,
      title: "Fix Top Gap",
      focusConcept: primaryFocus,
      activity: `Re-read the highlighted section for "${primaryFocus}" (5 min).`,
      practiceLabTask: labTask,
      goal: "Identify the exact rule in your own words without checking notes.",
      checkType: "lesson",
    },
    {
      day: 2,
      title: "Hands-On Lab Drill",
      focusConcept: activeMisconceptions[0] ?? primaryFocus,
      activity: "Test both safe and unsafe scenarios in the interactive simulator (5 min).",
      practiceLabTask: labTask,
      goal: "Predict the outcome before toggling each setting.",
      checkType: "lab",
    },
    {
      day: 3,
      title: "Teach-Back Check",
      focusConcept: primaryFocus,
      activity: "Write or speak a 2–3 sentence explanation in EN, HI, TE, or code-mixed style.",
      practiceLabTask: "Run Prism Check to verify zero active misconceptions.",
      goal: "Achieve at least 2/3 rubric criteria with zero contradictions.",
      checkType: "teach_back",
    },
    {
      day: 4,
      title: "Strengthen Secondary Concept",
      focusConcept: secondaryFocus,
      activity: `Review "${secondaryFocus}" and compare against a common mistake card.`,
      practiceLabTask: labTask,
      goal: "Explain why the common mistake fails in production.",
      checkType: "lesson",
    },
    {
      day: 5,
      title: "Independent 5-Q Quiz",
      focusConcept: "All lesson concepts",
      activity: "Attempt the deterministic 5-question quiz without hints.",
      practiceLabTask: "Revisit only missed question explanations.",
      goal: "Reach 5/5 (100%) independently.",
      checkType: "quiz",
    },
    {
      day: 6,
      title: "New Scenario Transfer",
      focusConcept: "Real-world application",
      activity: "Complete the 3-question Transfer Post-Assessment without opening hints.",
      practiceLabTask: "Check your Learning Impact Report delta vs. diagnostic.",
      goal: "Achieve 3/3 independent transfer accuracy.",
      checkType: "transfer",
    },
    {
      day: 7,
      title: "Retention Check-In",
      focusConcept: "Long-term spacing",
      activity: "Skim your session summary and verify your next scheduled review date.",
      practiceLabTask: "Try one other SkillSathi module to build cross-topic fluency.",
      goal:
        progress?.review.band === "mastered"
          ? "Maintain Mastered streak (5→14→30d proposed schedule)."
          : "Move into Consolidating/Mastered with zero active misconceptions.",
      checkType: "review",
    },
  ];

  const milestone =
    weakConcepts.length === 0 && activeMisconceptions.length === 0
      ? "All tracked concepts clear — reinforce with Day 5–7 independent retention checks."
      : `Close ${weakConcepts.length} open gap(s) and ${activeMisconceptions.length} active misconception(s) within 7 short sessions.`;

  return {
    lessonId,
    generatedAt: now.toISOString(),
    source: "local_deterministic",
    coworkExportReady: true,
    coworkStatus: "disabled_unclaimed",
    privacyGuarantee:
      "Anonymized plan only: contains zero names, emails, account IDs, raw audio, or learner prose.",
    weakConcepts,
    activeMisconceptions,
    days,
    milestone,
  };
}

export function formatRevisionPlanMarkdown(plan: PersonalRevisionPlan): string {
  const lines = [
    `# SkillSathi 7-Day Personal Revision Plan (${plan.lessonId})`,
    ``,
    `- Generated: ${plan.generatedAt}`,
    `- Source: Local deterministic planner (no external AI calls; Cowork integration unclaimed/disabled)`,
    `- Privacy: ${plan.privacyGuarantee}`,
    `- Milestone: ${plan.milestone}`,
    ``,
  ];
  for (const d of plan.days) {
    lines.push(`## Day ${d.day}: ${d.title}`);
    lines.push(`- **Focus**: ${d.focusConcept}`);
    lines.push(`- **Activity**: ${d.activity}`);
    lines.push(`- **Practice**: ${d.practiceLabTask}`);
    lines.push(`- **Goal**: ${d.goal}`);
    lines.push(``);
  }
  return lines.join("\n");
}
