import { describe, expect, it } from "vitest";
import { POST as evaluatePost } from "@/app/api/evaluate/route";
import { POST as prismPost } from "@/app/api/prism-evaluate/route";
import { LESSONS } from "@/lib/lessons";
import taPack from "@/lib/locales/ta.json";
import { buildGroundedDemoLesson, extractConceptsAndGaps, splitNotesIntoChunks } from "@/lib/study-studio";

describe("Phase B Tamil pack & custom rubric trust guard", () => {
  it("contains all 146 translated Tamil strings with zero leaked placeholders", () => {
    const strings = taPack.strings as Record<string, string>;
    const keys = Object.keys(strings);
    expect(taPack.language).toBe("ta");
    expect(taPack.sarvamCode).toBe("ta-IN");
    expect(taPack.translatedStringCount).toBe(146);
    expect(keys.length).toBe(146);
    expect(taPack.tokenIssues).toBe(0);

    for (const [k, v] of Object.entries(strings)) {
      expect(v.trim().length, `Empty value for ${k}`).toBeGreaterThan(0);
      expect(v.includes("__CODE_"), `Leaked __CODE_ in ${k}`).toBe(false);
      expect(v.includes("SS_SPLIT"), `Leaked SS_SPLIT in ${k}`).toBe(false);
    }

    // Verify all 3 lesson titles are Tamil script
    expect(strings["lessons.linux-permissions-01.title"]).toMatch(/[\u0B80-\u0BFF]/);
    expect(strings["lessons.python-validation-01.title"]).toMatch(/[\u0B80-\u0BFF]/);
    expect(strings["lessons.phishing-urls-01.title"]).toMatch(/[\u0B80-\u0BFF]/);
  });

  it("marks built-in lessons verified_builtin and client custom rubrics custom_untrusted", async () => {
    const builtinRes = await prismPost(
      new Request("http://localhost/api/prism-evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lessonId: LESSONS[0]!.id,
          language: "en",
          explanation: "rwx for owner group others chmod 640",
        }),
      })
    );
    expect(((await builtinRes.json()) as { evaluationTrust: string }).evaluationTrust).toBe(
      "verified_builtin"
    );

    const chunks = splitNotesIntoChunks("# Custom\nUse `chmod 600`.");
    const customLesson = buildGroundedDemoLesson(
      "Trust Test",
      chunks,
      extractConceptsAndGaps(chunks)
    );

    const customPrism = await prismPost(
      new Request("http://localhost/api/prism-evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lessonId: customLesson.id,
          language: "en",
          explanation: "chmod 600",
          customLesson,
        }),
      })
    );
    expect(((await customPrism.json()) as { evaluationTrust: string }).evaluationTrust).toBe(
      "custom_untrusted"
    );

    const customEval = await evaluatePost(
      new Request("http://localhost/api/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lessonId: customLesson.id,
          language: "en",
          explanation: "chmod 600",
          customLesson,
        }),
      })
    );
    expect(((await customEval.json()) as { evaluationTrust: string }).evaluationTrust).toBe(
      "custom_untrusted"
    );
  });
});
