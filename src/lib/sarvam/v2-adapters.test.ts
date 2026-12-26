import { describe, expect, it } from "vitest";
import { LANGUAGE_REGISTRY, toSarvamLanguageCode } from "@/lib/languages";
import { linuxPermissions01 } from "@/lib/lessons/linux-permissions-01";
import { validateStudyMaterialUpload } from "@/lib/sarvam/doc-ai";
import {
  cosineSimilarity,
  EMBEDDING_DIMENSION,
  EmbeddingsResponseSchema,
  formatDocumentForEmbedding,
  formatQueryForEmbedding,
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
  verifyPreservedTokens,
} from "@/lib/sarvam/translate";

describe("SkillSathi 2.0 language registry (10 Indian + English)", () => {
  it("contains 11 unique languages with Odia mapped to od-IN", () => {
    expect(LANGUAGE_REGISTRY.length).toBe(11);
    const codes = new Set(LANGUAGE_REGISTRY.map((l) => l.code));
    expect(codes.size).toBe(11);
    expect(toSarvamLanguageCode("or")).toBe("od-IN");
    expect(toSarvamLanguageCode("ta")).toBe("ta-IN");
    expect(toSarvamLanguageCode("pa")).toBe("pa-IN");
    const verified = LANGUAGE_REGISTRY.filter((l) => l.lessonStatus === "verified").map(
      (l) => l.code
    );
    expect(verified).toEqual(["en", "hi", "te"]);
  });
});

describe("Sarvam Prism adapter (/v2/systemone)", () => {
  it("runs demo fallback with misconception detection when live is disabled", async () => {
    const res = await evaluateWithPrism(
      linuxPermissions01,
      "en",
      "Always use chmod 777 because it is safe and easy.",
      { apiKeyOverride: null, liveEnabledOverride: false }
    );
    expect(res.mode).toBe("demo");
    expect(res.isLive).toBe(false);
    expect(res.diagnostic.engine).toBe("demo-heuristic");
    expect(res.diagnostic.misconception.code).toBe("chmod_777_overprivilege");
    expect(res.diagnostic.misconception.tip).toContain("Avoid chmod 777");
  });

  it("thresholds noul probabilities deterministically and omits unsupported chat params", async () => {
    let sentBody: Record<string, unknown> = {};
    const mockFetch: typeof fetch = async (_url, init) => {
      sentBody = JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>;
      return new Response(
        JSON.stringify({
          request_id: "prism-req-1",
          answers: {
            "rubric-rwx": { noul: 0.92 },
            "rubric-ugo": { noul: 0.81 },
            "rubric-chmod-640": { noul: 0.34 },
            misconception: {
              choice: "secret_group_readable",
              probabilities: { secret_group_readable: 0.77, none: 0.23 },
            },
            clarity: { score: 2.1 },
          },
          usage: { prompt_tokens: 420, total_tokens: 420 },
        }),
        { status: 200 }
      );
    };

    const res = await evaluateWithPrism(
      linuxPermissions01,
      "en",
      "r read w write x execute for owner group others",
      { fetchFn: mockFetch, apiKeyOverride: "k", liveEnabledOverride: true }
    );
    expect(sentBody.temperature).toBeUndefined();
    expect(sentBody.max_tokens).toBeUndefined();
    expect(sentBody.stream).toBeUndefined();
    expect(sentBody.model).toBe("sarvam-prism");
    expect(res.isLive).toBe(true);
    expect(res.score).toBe(67); // 2 of 3 met -> deterministic 67
    expect(res.diagnostic.engine).toBe("prism");
    expect(res.diagnostic.misconception.code).toBe("secret_group_readable");
    expect(res.diagnostic.clarityBand.label).toBe("clear");
  });

  it("falls back cleanly to demo mode when Prism omits a rubric probability", async () => {
    const badFetch: typeof fetch = async () =>
      new Response(
        JSON.stringify({
          answers: { "rubric-rwx": { noul: 0.9 } },
        }),
        { status: 200 }
      );

    const res = await evaluateWithPrism(linuxPermissions01, "en", "rwx ugo", {
      fetchFn: badFetch,
      apiKeyOverride: "k",
      liveEnabledOverride: true,
    });
    expect(res.isLive).toBe(false);
    expect(res.errorCode).toBe("invalid_response");
  });
});

describe("Sarvam Translate adapter & technical token masking", () => {
  it("masks and restores shell commands, Python identifiers, and fictional URLs verbatim", () => {
    const input =
      "Use `chmod 640` instead of eval() and check https://login.bank-alerts.example.com/verify plus ValueError.";
    const { masked, tokens } = maskTechnicalTokens(input);
    expect(masked).not.toContain("chmod 640");
    expect(masked).not.toContain("https://login.bank-alerts.example.com/verify");
    const restored = unmaskTechnicalTokens(masked, tokens);
    expect(restored).toBe(input);
    expect(verifyPreservedTokens(restored, tokens).ok).toBe(true);
    expect(verifyPreservedTokens("corrupted output", tokens).ok).toBe(false);
  });

  it("maps Odia to od-IN, enforces char caps, and never fabricates demo translations", async () => {
    const demo = await translateWithSarvam(
      { text: "Read means r=4.", sourceLanguage: "en", targetLanguage: "or" },
      { apiKeyOverride: null, liveEnabledOverride: false }
    );
    expect(demo.isLive).toBe(false);
    expect(demo.translatedText).toBeNull();
    expect(demo.targetLanguageCode).toBe("od-IN");

    const tooLongMayura = await translateWithSarvam({
      text: "a".repeat(1001),
      sourceLanguage: "en",
      targetLanguage: "hi",
      model: "mayura:v1",
    });
    expect(tooLongMayura.ok).toBe(false);

    let payload: Record<string, unknown> = {};
    const live = await translateWithSarvam(
      {
        text: "Run `chmod 600` for secrets.",
        sourceLanguage: "en",
        targetLanguage: "or",
      },
      {
        fetchFn: async (_url, init) => {
          payload = JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>;
          return new Response(
            JSON.stringify({
              request_id: "tr-1",
              translated_text: "ଗୋପନୀୟ ଫାଇଲ୍ ପାଇଁ __CODE_0__ ଚଲାନ୍ତୁ।",
            }),
            { status: 200 }
          );
        },
        apiKeyOverride: "k",
        liveEnabledOverride: true,
      }
    );
    expect(payload.target_language_code).toBe("od-IN");
    expect(live.isLive).toBe(true);
    expect(live.translatedText).toContain("`chmod 600`");
    expect(live.preservedTokensOk).toBe(true);
  });
});

describe("LID & Transliteration supporting utilities", () => {
  it("detects major Indian scripts offline and never fabricates transliteration", async () => {
    expect(detectScriptOffline("தமிழ்").scriptCode).toBe("Taml");
    expect(detectScriptOffline("ಕನ್ನಡ").scriptCode).toBe("Knda");
    expect(detectScriptOffline("മലയാളം").scriptCode).toBe("Mlym");
    expect(detectScriptOffline("বাংলা").scriptCode).toBe("Beng");
    expect(detectScriptOffline("ગુજરાતી").scriptCode).toBe("Gujr");
    expect(detectScriptOffline("ਪੰਜਾਬੀ").scriptCode).toBe("Guru");
    expect(detectScriptOffline("ଓଡ଼ିଆ").languageCode).toBe("od-IN");
    expect(detectScriptOffline("नमस्ते").scriptCode).toBe("Deva");

    const lid = await identifyLanguageWithSarvam("తెలుగు పాఠం", {
      apiKeyOverride: null,
      liveEnabledOverride: false,
    });
    expect(lid.isLive).toBe(false);
    expect(lid.scriptCode).toBe("Telu");

    const translit = await transliterateWithSarvam(
      { text: "namaste", sourceLanguage: "en", targetLanguage: "hi" },
      { apiKeyOverride: null, liveEnabledOverride: false }
    );
    expect(translit.isLive).toBe(false);
    expect(translit.transliteratedText).toBeNull();
  });
});

describe("Day 2 Prep — Document AI & Token Factory Embeddings", () => {
  it("validates study material upload types and size bounds", () => {
    expect(validateStudyMaterialUpload("application/pdf", 1024).valid).toBe(true);
    expect(validateStudyMaterialUpload("image/png", 5000).valid).toBe(true);
    expect(validateStudyMaterialUpload("application/x-msdownload", 100).valid).toBe(false);
    expect(validateStudyMaterialUpload("application/pdf", 0).valid).toBe(false);
    expect(validateStudyMaterialUpload("application/pdf", 5 * 1024 * 1024 + 1).valid).toBe(false);
  });

  it("formats required EmbeddingGemma prefixes, validates 768 dims, and ranks cosine matches", () => {
    expect(formatQueryForEmbedding("chmod 600")).toBe(
      "task: search result | query: chmod 600"
    );
    expect(formatDocumentForEmbedding("owner read write", "Linux")).toBe(
      "title: Linux | text: owner read write"
    );
    const validVec = Array.from({ length: EMBEDDING_DIMENSION }, () => 0);
    validVec[0] = 1;
    expect(
      EmbeddingsResponseSchema.safeParse({
        data: [{ index: 0, embedding: validVec }],
      }).success
    ).toBe(true);
    expect(
      EmbeddingsResponseSchema.safeParse({
        data: [{ index: 0, embedding: [1, 2, 3] }],
      }).success
    ).toBe(false);

    expect(cosineSimilarity([1, 0], [1, 0])).toBeCloseTo(1, 5);
    const ranked = rankSemanticMatches(
      [1, 0],
      [
        { id: "b", label: "Python", vector: [0, 1] },
        { id: "a", label: "Linux", vector: [0.9, 0.1] },
      ],
      2
    );
    expect(ranked[0]?.id).toBe("a");
  });
});
