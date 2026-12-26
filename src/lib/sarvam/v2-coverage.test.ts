import { describe, expect, it } from "vitest";
import { linuxPermissions01 } from "@/lib/lessons/linux-permissions-01";
import {
  checkAndAcquireRequestSlot,
  getUsageCounters,
  releaseRequestSlot,
  resetRateLimiterForTests,
} from "@/lib/sarvam/rate-limit";
import { parseStudyMaterialWithDocAi } from "@/lib/sarvam/doc-ai";
import { evaluateWithPrism } from "@/lib/sarvam/prism";
import {
  extractConceptsAndGaps,
  splitNotesIntoChunks,
} from "@/lib/study-studio";
import { translateWithSarvam } from "@/lib/sarvam/translate";

describe("SkillSathi 2.0 additional meaningful coverage (rate limits, clarity bands, Doc AI)", () => {
  it("tracks v2 route slots and blocks concurrent duplicates on prism/translate/doc_ai", () => {
    resetRateLimiterForTests();
    const s = "test-v2-session";
    expect(checkAndAcquireRequestSlot(s, "prism", "d1").allowed).toBe(true);
    expect(checkAndAcquireRequestSlot(s, "prism", "d1").reason).toBe("duplicate_in_flight");
    releaseRequestSlot(s, "prism", "d1");
    expect(checkAndAcquireRequestSlot(s, "prism", "d1").allowed).toBe(true);
    releaseRequestSlot(s, "prism", "d1");
    expect(getUsageCounters().evaluateRequests).toBe(2);
    expect(getUsageCounters().duplicateBlocked).toBe(1);
    expect(checkAndAcquireRequestSlot(s, "translate", "t1").allowed).toBe(true);
    expect(checkAndAcquireRequestSlot(s, "doc_ai", "f1").allowed).toBe(true);
    releaseRequestSlot(s, "translate", "t1");
    releaseRequestSlot(s, "doc_ai", "f1");
  });

  it("maps Prism clarity scores to developing, clear, and excellent bands", async () => {
    for (const [score, expected] of [
      [1.0, "developing"],
      [2.0, "clear"],
      [2.8, "excellent"],
    ] as const) {
      const res = await evaluateWithPrism(linuxPermissions01, "en", "rwx ugo 640", {
        fetchFn: async () =>
          new Response(
            JSON.stringify({
              answers: {
                "rubric-rwx": { noul: 0.9 },
                "rubric-ugo": { noul: 0.9 },
                "rubric-chmod-640": { noul: 0.9 },
                misconception: { choice: "none" },
                clarity: { score },
              },
            }),
            { status: 200 }
          ),
        apiKeyOverride: "k",
        liveEnabledOverride: true,
      });
      expect(res.diagnostic.clarityBand.label).toBe(expected);
      expect(res.score).toBe(100);
    }
  });

  it("deduplicates repeated backticked terms across multiple Study Studio sections", () => {
    const md = "# A\nUse `chmod 600`.\n\n# B\nAlways keep `chmod 600` for `api_secret`.";
    const chunks = splitNotesIntoChunks(md);
    expect(chunks.length).toBe(2);
    const concepts = extractConceptsAndGaps(chunks);
    const chmodMatches = concepts.filter((c) => c.term === "chmod 600");
    expect(chmodMatches.length).toBe(1);
    expect(concepts.some((c) => c.term === "api_secret")).toBe(true);
  });

  it("rejects empty text/markdown files and normalizes uppercase PDF MIME types", async () => {
    const emptyMd = await parseStudyMaterialWithDocAi({
      fileName: "empty.md",
      mimeType: "text/markdown",
      bytes: new Uint8Array(0),
    });
    expect(emptyMd.ok).toBe(false);

    const upperPdf = await parseStudyMaterialWithDocAi(
      { fileName: "notes.pdf", mimeType: "APPLICATION/PDF; charset=binary", bytes: new Uint8Array([37, 80, 68, 70]) },
      {
        fetchFn: async () =>
          new Response(
            JSON.stringify({
              job_id: "j-ok",
              status: "completed",
              page_count: 1,
              markdown: "# Ok",
            }),
            { status: 200 }
          ),
        apiKeyOverride: "k",
        liveEnabledOverride: true,
      }
    );
    expect(upperPdf.ok).toBe(true);
    expect(upperPdf.isLive).toBe(true);
  });

  it("defaults Translate to sarvam-translate:v1 and supports masking disabled", async () => {
    let seenModel = "";
    let seenInput = "";
    const res = await translateWithSarvam(
      {
        text: "Run `chmod 600`.",
        sourceLanguage: "en",
        targetLanguage: "gu",
        maskCode: false,
      },
      {
        fetchFn: async (_url, init) => {
          const b = JSON.parse(String(init?.body ?? "{}")) as { model: string; input: string };
          seenModel = b.model;
          seenInput = b.input;
          return new Response(JSON.stringify({ translated_text: "ગુજરાતી લખાણ" }), {
            status: 200,
          });
        },
        apiKeyOverride: "k",
        liveEnabledOverride: true,
      }
    );
    expect(seenModel).toBe("sarvam-translate:v1");
    expect(seenInput).toBe("Run `chmod 600`.");
    expect(res.isLive).toBe(true);
    expect(res.targetLanguageCode).toBe("gu-IN");
  });

  it("handles Translate timeout/abort cleanly without fabricating text", async () => {
    const ac = new AbortController();
    ac.abort();
    const res = await translateWithSarvam(
      { text: "Hello", sourceLanguage: "en", targetLanguage: "pa" },
      { signal: ac.signal, apiKeyOverride: "k", liveEnabledOverride: true }
    );
    expect(res.ok).toBe(false);
    expect(res.translatedText).toBeNull();
    expect(res.errorCode).toBe("cancelled");
  });

  it("returns Prism demo result safely for unknown custom lesson IDs", async () => {
    const res = await evaluateWithPrism(
      {
        ...linuxPermissions01,
        id: "custom-unknown-id",
      },
      "en",
      "rwx ugo chmod 640",
      { apiKeyOverride: null, liveEnabledOverride: false }
    );
    expect(res.isLive).toBe(false);
    expect(res.diagnostic.misconception.code).toBe("none");
  });

  it("blocks Document AI HTTP 500 cleanly without leaking errors", async () => {
    const res = await parseStudyMaterialWithDocAi(
      { fileName: "notes.pdf", mimeType: "application/pdf", bytes: new Uint8Array([1, 2, 3, 4]) },
      {
        fetchFn: async () => new Response("secret internal trace", { status: 500 }),
        apiKeyOverride: "k",
        liveEnabledOverride: true,
      }
    );
    expect(res.ok).toBe(false);
    expect(res.message).toBe("Document AI returned HTTP 500.");
  });
});
