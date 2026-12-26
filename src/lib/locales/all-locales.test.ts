import { describe, expect, it } from "vitest";
import { LESSONS } from "@/lib/lessons";
import {
  buildLocalizedLessonView,
  getAllTranslatedPacks,
} from "@/lib/locales/loader";
import {
  getPlatformUiStrings,
  isAiTranslatedLanguage,
  toCoreLanguage,
} from "@/lib/locales/platform-ui";
import {
  computeVerifiedMasterySummary,
  isTrustedBuiltinRecord,
} from "@/lib/mastery-utils";
import { LANGUAGE_REGISTRY, type PlatformLanguage } from "@/lib/languages";
import type { LocalProgressStore } from "@/lib/types";

const EXPECTED_SCRIPT_REGEX: Record<Exclude<PlatformLanguage, "en" | "hi" | "te">, RegExp> = {
  ta: /[\u0B80-\u0BFF]/,
  kn: /[\u0C80-\u0CFF]/,
  ml: /[\u0D00-\u0D7F]/,
  mr: /[\u0900-\u097F]/,
  bn: /[\u0980-\u09FF]/,
  gu: /[\u0A80-\u0AFF]/,
  pa: /[\u0A00-\u0A7F]/,
  or: /[\u0B00-\u0B7F]/,
};

describe("Option C — 11-language completeness & integrity", () => {
  it("loads all 8 Sarvam Translate packs with 146/146 strings and zero leaked placeholders", () => {
    const packs = getAllTranslatedPacks();
    expect(packs.length).toBe(8);

    const expectedCodes = ["ta", "kn", "ml", "mr", "bn", "gu", "pa", "or"];
    for (const code of expectedCodes) {
      const pack = packs.find((p) => p.language === code);
      expect(pack, `Missing pack for ${code}`).toBeDefined();
      expect(pack!.sourceStringCount).toBe(146);
      expect(pack!.translatedStringCount).toBe(146);
      expect(Object.keys(pack!.strings).length).toBe(146);
      expect(pack!.tokenIssues, `Token issues in ${code}`).toBe(0);
      expect(pack!.mismatchBatches ?? 0, `Mismatch batches in ${code}`).toBe(0);

      for (const [k, v] of Object.entries(pack!.strings)) {
        expect(v.trim().length, `Empty value for ${code}:${k}`).toBeGreaterThan(0);
        expect(v.includes("__CODE_"), `Leaked __CODE_ in ${code}:${k}`).toBe(false);
        expect(v.includes("<<<S>>>"), `Leaked <<<S>>> in ${code}:${k}`).toBe(false);
        expect(v.includes("SS_SPLIT"), `Leaked SS_SPLIT in ${code}:${k}`).toBe(false);
        expect(v.includes("```"), `Leaked markdown fence in ${code}:${k}`).toBe(false);
      }

      const scriptRe =
        EXPECTED_SCRIPT_REGEX[code as keyof typeof EXPECTED_SCRIPT_REGEX];
      const corePackLessons = LESSONS.filter((l) => l.id !== "ohms-law-01");
      for (const lesson of corePackLessons) {
        expect(
          pack!.strings[`lessons.${lesson.id}.title`],
          `Title script check ${code}:${lesson.id}`
        ).toMatch(scriptRe);
        expect(
          pack!.strings[`lessons.${lesson.id}.summary`],
          `Summary script check ${code}:${lesson.id}`
        ).toMatch(scriptRe);
      }

      // Confirm verbatim technical tokens survived translation
      expect(pack!.strings["lessons.linux-permissions-01.sections.chmod-notation.body"]).toContain(
        "chmod u+x deploy.sh"
      );
      expect(pack!.strings["lessons.python-validation-01.quiz.py-q1-eval.prompt"]).toContain(
        "eval(user_input)"
      );
    }
  });

  it("builds localized views and UI strings for all 11 languages", () => {
    expect(LANGUAGE_REGISTRY.length).toBe(11);
    for (const meta of LANGUAGE_REGISTRY) {
      const ui = getPlatformUiStrings(meta.code);
      expect(ui.dashboard.heroTitle.length).toBeGreaterThan(0);
      expect(ui.steps.learn.length).toBeGreaterThan(0);
      expect(ui.quiz.submitButton.length).toBeGreaterThan(0);

      const view = buildLocalizedLessonView(LESSONS[0]!, meta.code);
      expect(view.title.length).toBeGreaterThan(0);
      expect(view.quizQuestions.length).toBe(5);
      expect(view.rubric.length).toBe(3);

      if (meta.code === "en" || meta.code === "hi" || meta.code === "te") {
        expect(isAiTranslatedLanguage(meta.code)).toBe(false);
        expect(view.isAiTranslated).toBe(false);
      } else {
        expect(isAiTranslatedLanguage(meta.code)).toBe(true);
        expect(view.isAiTranslated).toBe(true);
        expect(toCoreLanguage(meta.code)).toBe("en");
      }
    }
  });

  it("isolates custom untrusted lessons from verified built-in mastery counts", () => {
    const store: LocalProgressStore = {
      version: 1,
      language: "en",
      platformLanguage: "ta",
      lessons: {
        "linux-permissions-01": {
          lessonId: "linux-permissions-01",
          lastTeachBackScore: 100,
          evaluationMode: "demo",
          evaluationTrust: "verified_builtin",
          lastQuizResult: { correctCount: 5, totalQuestions: 5, allCorrect: true },
          review: {
            lessonId: "linux-permissions-01",
            band: "mastered",
            step: 0,
            lastScore: 100,
            lastQuizCorrect: true,
            reviewedAt: "2026-12-25T10:00:00.000Z",
            dueAt: "2026-12-30T10:00:00.000Z",
          },
          updatedAt: "2026-12-25T10:00:00.000Z",
        },
        "custom-study-123": {
          lessonId: "custom-study-123",
          lastTeachBackScore: 100,
          evaluationMode: "live",
          evaluationTrust: "custom_untrusted",
          lastQuizResult: { correctCount: 5, totalQuestions: 5, allCorrect: true },
          review: {
            lessonId: "custom-study-123",
            band: "mastered",
            step: 0,
            lastScore: 100,
            lastQuizCorrect: true,
            reviewedAt: "2026-12-25T10:00:00.000Z",
            dueAt: "2026-12-30T10:00:00.000Z",
          },
          updatedAt: "2026-12-25T10:00:00.000Z",
        },
        "python-validation-01": {
          lessonId: "python-validation-01",
          lastTeachBackScore: 100,
          evaluationMode: "demo",
          evaluationTrust: "custom_untrusted",
          lastQuizResult: { correctCount: 5, totalQuestions: 5, allCorrect: true },
          review: {
            lessonId: "python-validation-01",
            band: "mastered",
            step: 0,
            lastScore: 100,
            lastQuizCorrect: true,
            reviewedAt: "2026-12-25T10:00:00.000Z",
            dueAt: "2026-12-30T10:00:00.000Z",
          },
          updatedAt: "2026-12-25T10:00:00.000Z",
        },
      },
    };

    expect(isTrustedBuiltinRecord(store.lessons["linux-permissions-01"]!)).toBe(true);
    expect(isTrustedBuiltinRecord(store.lessons["custom-study-123"]!)).toBe(false);
    expect(isTrustedBuiltinRecord(store.lessons["python-validation-01"]!)).toBe(false);

    const summary = computeVerifiedMasterySummary(store);
    expect(summary.builtinTotal).toBe(LESSONS.length);
    expect(summary.builtinStarted).toBe(1);
    expect(summary.builtinMastered).toBe(1);
    expect(summary.customCount).toBe(2);
  });
});
