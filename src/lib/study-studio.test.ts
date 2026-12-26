import { describe, expect, it } from "vitest";
import { validateLesson } from "@/lib/lessons/schema";
import {
  OFFLINE_SAMPLE_STUDY_NOTES,
  parseStudyMaterialWithDocAi,
} from "@/lib/sarvam/doc-ai";
import { EMBEDDING_DIMENSION, embedTextsWithSarvam } from "@/lib/sarvam/embeddings";
import {
  buildGroundedDemoLesson,
  extractConceptsAndGaps,
  lexicalSimilarity,
  splitNotesIntoChunks,
} from "@/lib/study-studio";

describe("Study Studio engine", () => {
  it("splits markdown into cited sections and extracts covered vs gap concepts", () => {
    const sample = OFFLINE_SAMPLE_STUDY_NOTES[0]!;
    const chunks = splitNotesIntoChunks(sample.markdown);
    expect(chunks.length).toBeGreaterThanOrEqual(1);
    expect(chunks[0]?.id).toBe("§1");

    const concepts = extractConceptsAndGaps(chunks);
    expect(concepts.length).toBeGreaterThanOrEqual(2);
    expect(concepts.some((c) => c.term === "chmod 600")).toBe(true);
    expect(concepts.every((c) => c.sourceChunkId.startsWith("§"))).toBe(true);
    expect(lexicalSimilarity("chmod 600 secrets", "chmod 600 secret keys")).toBeGreaterThan(0.5);
  });

  it("builds a schema-valid grounded demo lesson with 5 quiz questions and citations", () => {
    const markdown =
      "# Firewall Basics\n- Block unused ports with `ufw deny 23`.\n- Allow only HTTPS `443`.\n\n# SSH Hardening\n- Use `PasswordAuthentication no` and key-based login.";
    const chunks = splitNotesIntoChunks(markdown);
    const concepts = extractConceptsAndGaps(chunks);
    const lesson = buildGroundedDemoLesson("Linux Hardening Notes", chunks, concepts);

    const check = validateLesson(lesson);
    expect(check.valid).toBe(true);
    expect(lesson.quiz.questions.length).toBe(5);
    expect(lesson.rubric.length).toBe(3);
    expect(lesson.sections[0]?.title.en).toContain("[Note §1]");
  });

  it("parses .md/.txt locally at ₹0 and handles live Document AI mock & demo fallback", async () => {
    const mdBytes = new TextEncoder().encode("# Notes\nUse `chmod 600`.");
    const localRes = await parseStudyMaterialWithDocAi({
      fileName: "security.md",
      mimeType: "text/markdown",
      bytes: mdBytes,
    });
    expect(localRes.ok).toBe(true);
    expect(localRes.isLive).toBe(false);
    expect(localRes.markdown).toContain("chmod 600");

    const pdfBytes = new Uint8Array([0x25, 0x50, 0x44, 0x46]); // %PDF
    const demoPdf = await parseStudyMaterialWithDocAi(
      { fileName: "notes.pdf", mimeType: "application/pdf", bytes: pdfBytes },
      { apiKeyOverride: null, liveEnabledOverride: false }
    );
    expect(demoPdf.ok).toBe(false);
    expect(demoPdf.isLive).toBe(false);

    const livePdf = await parseStudyMaterialWithDocAi(
      { fileName: "notes.pdf", mimeType: "application/pdf", bytes: pdfBytes },
      {
        fetchFn: async () =>
          new Response(
            JSON.stringify({
              job_id: "doc-job-1",
              status: "completed",
              page_count: 1,
              markdown: "# Parsed Page\n`chmod 640`",
            }),
            { status: 200 }
          ),
        apiKeyOverride: "k",
        liveEnabledOverride: true,
      }
    );
    expect(livePdf.ok).toBe(true);
    expect(livePdf.isLive).toBe(true);
    expect(livePdf.markdown).toContain("chmod 640");
  });

  it("handles mocked Token Factory embeddings cleanly and falls back in demo mode", async () => {
    const demoRes = await embedTextsWithSarvam(["chmod 600"], {
      apiKeyOverride: null,
      liveEnabledOverride: false,
    });
    expect(demoRes.ok).toBe(true);
    expect(demoRes.isLive).toBe(false);
    expect(demoRes.vectors.length).toBe(0);

    const vec = Array.from({ length: EMBEDDING_DIMENSION }, (_, i) => (i === 0 ? 1 : 0));
    const liveRes = await embedTextsWithSarvam(["chmod 600"], {
      fetchFn: async () =>
        new Response(JSON.stringify({ data: [{ index: 0, embedding: vec }] }), {
          status: 200,
        }),
      apiKeyOverride: "k",
      liveEnabledOverride: true,
    });
    expect(liveRes.ok).toBe(true);
    expect(liveRes.isLive).toBe(true);
    expect(liveRes.vectors[0]?.length).toBe(EMBEDDING_DIMENSION);
  });
});
