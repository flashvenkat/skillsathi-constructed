import { describe, expect, it } from "vitest";
import { LANGUAGE_BY_CODE, LANGUAGE_REGISTRY } from "@/lib/languages";
import { linuxPermissions01 } from "@/lib/lessons/linux-permissions-01";
import { phishingUrls01 } from "@/lib/lessons/phishing-urls-01";
import { pythonValidation01 } from "@/lib/lessons/python-validation-01";
import { validateLesson } from "@/lib/lessons/schema";
import { PLATFORM_LOCALE_SUMMARIES } from "@/lib/locales/registry";
import {
  DocAiParseJobSchema,
  parseStudyMaterialWithDocAi,
  validateStudyMaterialUpload,
} from "@/lib/sarvam/doc-ai";
import {
  cosineSimilarity,
  EMBEDDING_DIMENSION,
  embedTextsWithSarvam,
  rankSemanticMatches,
} from "@/lib/sarvam/embeddings";
import { evaluateWithPrism } from "@/lib/sarvam/prism";
import {
  detectScriptOffline,
  identifyLanguageWithSarvam,
  transliterateWithSarvam,
} from "@/lib/sarvam/text-tools";
import {
  maskTechnicalTokens,
  translateWithSarvam,
  unmaskTechnicalTokens,
} from "@/lib/sarvam/translate";
import {
  buildGroundedDemoLesson,
  extractConceptsAndGaps,
  lexicalSimilarity,
  splitNotesIntoChunks,
} from "@/lib/study-studio";

describe("SkillSathi 2.0 hardening & boundary coverage", () => {
  // --- Prism boundary & misconception coverage ---
  it("classifies eval() misconception only when not negated in Python lesson", async () => {
    const bad = await evaluateWithPrism(
      pythonValidation01,
      "en",
      "Just use eval(user_input) directly.",
      { apiKeyOverride: null, liveEnabledOverride: false }
    );
    expect(bad.diagnostic.misconception.code).toBe("eval_unsafe");

    const good = await evaluateWithPrism(
      pythonValidation01,
      "en",
      "Never use eval() on user input; use int() and catch ValueError.",
      { apiKeyOverride: null, liveEnabledOverride: false }
    );
    expect(good.diagnostic.misconception.code).toBe("none");
  });

  it("classifies HTTPS misconception in Phishing lesson", async () => {
    const bad = await evaluateWithPrism(
      phishingUrls01,
      "en",
      "If it has https it is always safe.",
      { apiKeyOverride: null, liveEnabledOverride: false }
    );
    expect(bad.diagnostic.misconception.code).toBe("https_means_safe");
  });

  it("classifies directory execute-bit and secret-644 misconceptions in Linux lesson", async () => {
    const dir = await evaluateWithPrism(
      linuxPermissions01,
      "en",
      "For a folder you need only write permission to add files.",
      { apiKeyOverride: null, liveEnabledOverride: false }
    );
    expect(dir.diagnostic.misconception.code).toBe("directory_x_missing");

    const sec = await evaluateWithPrism(
      linuxPermissions01,
      "en",
      "A secret key should use 644 so it is safe.",
      { apiKeyOverride: null, liveEnabledOverride: false }
    );
    expect(sec.diagnostic.misconception.code).toBe("secret_group_readable");
  });

  it("applies exact 0.65 Prism noul probability threshold boundary", async () => {
    const res = await evaluateWithPrism(linuxPermissions01, "en", "rwx ugo 640", {
      fetchFn: async () =>
        new Response(
          JSON.stringify({
            answers: {
              "rubric-rwx": { noul: 0.65 }, // exact pass
              "rubric-ugo": { noul: 0.6499 }, // just below fail
              "rubric-chmod-640": { noul: 0.2 },
              misconception: { choice: "unknown_choice_xyz" }, // falls back safely to none
              clarity: { score: 0.5 },
            },
          }),
          { status: 200 }
        ),
      apiKeyOverride: "k",
      liveEnabledOverride: true,
    });
    expect(res.isLive).toBe(true);
    expect(res.score).toBe(33); // 1 of 3 met
    expect(res.diagnostic.misconception.code).toBe("none");
    expect(res.diagnostic.clarityBand.label).toBe("needs_detail");
  });

  it("handles Prism 401, 429, timeout, and AbortSignal cancellation gracefully", async () => {
    const r401 = await evaluateWithPrism(linuxPermissions01, "en", "rwx", {
      fetchFn: async () => new Response("no", { status: 401 }),
      apiKeyOverride: "bad",
      liveEnabledOverride: true,
    });
    expect(r401.isLive).toBe(false);
    expect(r401.errorCode).toBe("auth_error");

    const r429 = await evaluateWithPrism(linuxPermissions01, "en", "rwx", {
      fetchFn: async () => new Response("limit", { status: 429 }),
      apiKeyOverride: "k",
      liveEnabledOverride: true,
    });
    expect(r429.isLive).toBe(false);
    expect(r429.errorCode).toBe("quota_exhausted");

    const rTimeout = await evaluateWithPrism(linuxPermissions01, "en", "rwx", {
      fetchFn: async () => {
        throw new DOMException("Timed out", "TimeoutError");
      },
      apiKeyOverride: "k",
      liveEnabledOverride: true,
    });
    expect(rTimeout.errorCode).toBe("timeout");

    const ac = new AbortController();
    ac.abort();
    const rCancel = await evaluateWithPrism(linuxPermissions01, "en", "rwx", {
      signal: ac.signal,
      apiKeyOverride: "k",
      liveEnabledOverride: true,
    });
    expect(rCancel.errorCode).toBe("cancelled");
  });

  // --- Translate boundary & token integrity ---
  it("enforces exact 2000-char sarvam-translate:v1 limit and short-circuits identical langs", async () => {
    const over = await translateWithSarvam({
      text: "a".repeat(2001),
      sourceLanguage: "en",
      targetLanguage: "ta",
    });
    expect(over.ok).toBe(false);

    const same = await translateWithSarvam({
      text: "chmod 600",
      sourceLanguage: "en",
      targetLanguage: "en",
    });
    expect(same.ok).toBe(true);
    expect(same.translatedText).toBe("chmod 600");
    expect(same.isLive).toBe(false);
  });

  it("flags missingTokens when provider corrupts masked placeholders", async () => {
    const res = await translateWithSarvam(
      { text: "Run `chmod 600` now.", sourceLanguage: "en", targetLanguage: "hi" },
      {
        fetchFn: async () =>
          new Response(
            JSON.stringify({ translated_text: "अभी चलाएं।" }), // dropped __CODE_0__
            { status: 200 }
          ),
        apiKeyOverride: "k",
        liveEnabledOverride: true,
      }
    );
    expect(res.ok).toBe(true);
    expect(res.preservedTokensOk).toBe(false);
    expect(res.missingTokens).toEqual(["`chmod 600`"]);
  });

  it("handles Translate 401/429 and malformed JSON safely", async () => {
    const r401 = await translateWithSarvam(
      { text: "Hello", sourceLanguage: "en", targetLanguage: "kn" },
      {
        fetchFn: async () => new Response("no", { status: 401 }),
        apiKeyOverride: "k",
        liveEnabledOverride: true,
      }
    );
    expect(r401.errorCode).toBe("auth_error");

    const rBad = await translateWithSarvam(
      { text: "Hello", sourceLanguage: "en", targetLanguage: "ml" },
      {
        fetchFn: async () => new Response(JSON.stringify({ wrong: true }), { status: 200 }),
        apiKeyOverride: "k",
        liveEnabledOverride: true,
      }
    );
    expect(rBad.errorCode).toBe("invalid_response");
  });

  it("round-trips multiple code tokens cleanly with maskTechnicalTokens", () => {
    const src = "Compare `chmod 600` vs `chmod 777` and avoid eval() on https://a.example.com/x";
    const m = maskTechnicalTokens(src);
    expect(m.tokens.length).toBeGreaterThanOrEqual(4);
    expect(unmaskTechnicalTokens(m.masked, m.tokens)).toBe(src);
  });

  // --- Language Registry & Locale Summaries ---
  it("keeps Odia marked mayuraSupported=false and all 11 locale summaries consistent", () => {
    expect(LANGUAGE_BY_CODE.or.mayuraSupported).toBe(false);
    expect(LANGUAGE_BY_CODE.mr.fontClass).toBe("font-devanagari");
    expect(PLATFORM_LOCALE_SUMMARIES.length).toBe(LANGUAGE_REGISTRY.length);
  });

  // --- LID & Transliteration boundaries ---
  it("enforces LID & Transliteration char limits and falls back on network failure", async () => {
    expect((await identifyLanguageWithSarvam("a".repeat(1001))).ok).toBe(false);
    expect(
      (
        await transliterateWithSarvam({
          text: "a".repeat(1001),
          sourceLanguage: "en",
          targetLanguage: "hi",
        })
      ).ok
    ).toBe(false);
    expect(detectScriptOffline("plain ascii").scriptCode).toBe("Latn");

    const lidFail = await identifyLanguageWithSarvam("ಕನ್ನಡ ಪಾಠ", {
      fetchFn: async () => {
        throw new Error("offline");
      },
      apiKeyOverride: "k",
      liveEnabledOverride: true,
    });
    expect(lidFail.ok).toBe(true);
    expect(lidFail.isLive).toBe(false);
    expect(lidFail.scriptCode).toBe("Knda");

    const trOk = await transliterateWithSarvam(
      { text: "namaste", sourceLanguage: "en", targetLanguage: "hi" },
      {
        fetchFn: async () =>
          new Response(JSON.stringify({ request_id: "tl-1", transliterated_text: "नमस्ते" }), {
            status: 200,
          }),
        apiKeyOverride: "k",
        liveEnabledOverride: true,
      }
    );
    expect(trOk.isLive).toBe(true);
    expect(trOk.transliteratedText).toBe("नमस्ते");
  });

  // --- Document AI exact boundaries ---
  it("enforces exact 5 MB PDF limit, 200 KB text limit, and non-completed job statuses", async () => {
    expect(validateStudyMaterialUpload("application/pdf", 5 * 1024 * 1024).valid).toBe(true);
    expect(validateStudyMaterialUpload("application/pdf", 5 * 1024 * 1024 + 1).valid).toBe(false);
    expect(
      (
        await parseStudyMaterialWithDocAi({
          fileName: "big.txt",
          mimeType: "text/plain",
          bytes: new Uint8Array(200_001),
        })
      ).ok
    ).toBe(false);
    expect(
      DocAiParseJobSchema.safeParse({ job_id: "j1", status: "pending" }).success
    ).toBe(true);
    expect(
      DocAiParseJobSchema.safeParse({ job_id: "j2", status: "completed", page_count: 6 }).success
    ).toBe(false);

    const pendingRes = await parseStudyMaterialWithDocAi(
      { fileName: "a.pdf", mimeType: "application/pdf", bytes: new Uint8Array([1, 2, 3]) },
      {
        fetchFn: async () =>
          new Response(JSON.stringify({ job_id: "j-pend", status: "running" }), { status: 200 }),
        apiKeyOverride: "k",
        liveEnabledOverride: true,
      }
    );
    expect(pendingRes.ok).toBe(false);
    expect(pendingRes.requestId).toBe("j-pend");
  });

  // --- Embeddings edge cases ---
  it("rejects empty/oversized embedding batches and handles zero/mismatched vectors", async () => {
    expect((await embedTextsWithSarvam([])).ok).toBe(false);
    expect((await embedTextsWithSarvam(Array.from({ length: 17 }, () => "x"))).ok).toBe(false);
    expect(cosineSimilarity([0, 0], [1, 0])).toBe(0);
    expect(cosineSimilarity([1, 2], [1])).toBe(0);

    const errRes = await embedTextsWithSarvam(["test"], {
      fetchFn: async () => new Response("err", { status: 500 }),
      apiKeyOverride: "k",
      liveEnabledOverride: true,
    });
    expect(errRes.ok).toBe(false);
    expect(errRes.isLive).toBe(false);

    const ranked = rankSemanticMatches(
      [1, 0],
      [
        { id: "c1", label: "A", vector: [0.1, 0.9] },
        { id: "c2", label: "B", vector: [0.95, 0.05] },
        { id: "c3", label: "C", vector: [0.6, 0.4] },
      ],
      2
    );
    expect(ranked.map((r) => r.id)).toEqual(["c2", "c3"]);
    expect(EMBEDDING_DIMENSION).toBe(768);
  });

  // --- Study Studio regression: odd-backtick code span extraction & quiz rotation ---
  it("never extracts prose between two separate backticked tokens", () => {
    const chunks = splitNotesIntoChunks(
      "# Linux File Permissions\nDirectories require `x` (traverse) along with `w` to create files; use `chmod 600`."
    );
    const concepts = extractConceptsAndGaps(chunks);
    const terms = concepts.map((c) => c.term);
    expect(terms).toContain("chmod 600");
    expect(terms.some((t) => t.includes("traverse"))).toBe(false);
  });

  it("handles empty markdown safely and rotates quiz correctOptionIds across choices", () => {
    expect(splitNotesIntoChunks("   \n  ").length).toBe(0);
    expect(lexicalSimilarity("", "hello")).toBe(0);

    const chunks = splitNotesIntoChunks("# Demo\n- Use `chmod 600` and `int()`.");
    const concepts = extractConceptsAndGaps(chunks);
    const lesson = buildGroundedDemoLesson("Rotation Test", chunks, concepts);
    expect(validateLesson(lesson).valid).toBe(true);
    const correctIds = new Set(lesson.quiz.questions.map((q) => q.correctOptionId));
    expect(correctIds.size).toBeGreaterThanOrEqual(3); // not all index 0!
  });
});
