/**
 * Dry-run-by-default code-masked translation planner for all 8 additional Indian languages
 * (ta, kn, ml, mr, bn, gu, pa, or -> od-IN).
 * Measures exact source character counts and verifies __CODE_N__ masking without spending credits.
 * Live execution requires BOTH SARVAM_LIVE_ENABLED=true AND --confirm-live-translate.
 */

import { LESSONS } from "../src/lib/lessons";
import { LANGUAGE_REGISTRY } from "../src/lib/languages";
import { maskTechnicalTokens, unmaskTechnicalTokens, verifyPreservedTokens } from "../src/lib/sarvam/translate";

const TARGET_LANGS = LANGUAGE_REGISTRY.filter((l) => l.lessonStatus !== "verified");

function collectEnglishStrings(): string[] {
  const strings: string[] = [];
  for (const lesson of LESSONS) {
    strings.push(lesson.title.en, lesson.summary.en, lesson.teachBackPrompt.en);
    for (const s of lesson.sections) {
      strings.push(s.title.en, s.body.en);
    }
    for (const ex of lesson.practicalExamples) {
      strings.push(ex.title.en, ex.explanation.en);
    }
    for (const m of lesson.commonMistakes) {
      strings.push(m.mistake.en, m.fix.en);
    }
    for (const r of lesson.rubric) {
      strings.push(r.title.en, r.description.en);
    }
    for (const q of lesson.quiz.questions) {
      strings.push(q.prompt.en, q.explanation.en);
      for (const o of q.options) strings.push(o.text.en);
    }
  }
  return strings;
}

function main() {
  const confirmLive = process.argv.includes("--confirm-live-translate");
  const liveEnabled = process.env.SARVAM_LIVE_ENABLED === "true";

  const enStrings = collectEnglishStrings();
  let totalChars = 0;
  let totalMaskedTokens = 0;
  let allRoundTripOk = true;

  for (const s of enStrings) {
    totalChars += s.length;
    const masked = maskTechnicalTokens(s);
    totalMaskedTokens += masked.tokens.length;
    const restored = unmaskTechnicalTokens(masked.masked, masked.tokens);
    if (!verifyPreservedTokens(restored, masked.tokens).ok) {
      allRoundTripOk = false;
    }
  }

  console.log(
    JSON.stringify(
      {
        mode: confirmLive && liveEnabled ? "LIVE_BLOCKED_PENDING_APPROVAL" : "dry-run",
        stringCount: enStrings.length,
        sourceCharsPerLanguage: totalChars,
        targetLanguages: TARGET_LANGS.map((l) => ({
          code: l.code,
          sarvamCode: l.sarvamCode,
          name: l.nameEn,
        })),
        totalCharsAcross8Languages: totalChars * TARGET_LANGS.length,
        maskedTechnicalTokensVerified: totalMaskedTokens,
        maskRoundTripAllPassed: allRoundTripOk,
        note: "Dry-run completed at ₹0. Confirm REST /translate pricing in Indus Dashboard before approving live batch.",
      },
      null,
      2
    )
  );
}

main();
