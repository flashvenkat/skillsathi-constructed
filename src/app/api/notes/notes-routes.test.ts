import { afterEach, describe, expect, it } from "vitest";
import { POST as analyzePost } from "@/app/api/notes/analyze/route";
import { POST as generatePost } from "@/app/api/notes/generate-lesson/route";
import { POST as parsePost } from "@/app/api/notes/parse/route";
import { validateLesson } from "@/lib/lessons/schema";

const ORIGINAL_ENV = { ...process.env };

afterEach(() => {
  process.env = { ...ORIGINAL_ENV };
});

describe("Study Studio /api/notes routes & security guards", () => {
  it("loads offline sample notes and parses local .txt/.md uploads safely", async () => {
    const sampleRes = await parsePost(
      new Request("http://localhost/api/notes/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sampleId: "sample-linux-acl" }),
      })
    );
    expect(sampleRes.status).toBe(200);
    const sampleBody = (await sampleRes.json()) as {
      ok: boolean;
      isLive: boolean;
      markdown: string;
    };
    expect(sampleBody.ok).toBe(true);
    expect(sampleBody.isLive).toBe(false);
    expect(sampleBody.markdown).toContain("chmod 600");

    const mdForm = new FormData();
    mdForm.append(
      "file",
      new File(["# My Notes\nAlways use `int()` safely."], "my-notes.md", {
        type: "text/markdown",
      })
    );
    const mdRes = await parsePost(
      new Request("http://localhost/api/notes/parse", { method: "POST", body: mdForm })
    );
    expect(mdRes.status).toBe(200);

    const badForm = new FormData();
    badForm.append(
      "file",
      new File(["MZ"], "bad.exe", { type: "application/x-msdownload" })
    );
    const badRes = await parsePost(
      new Request("http://localhost/api/notes/parse", { method: "POST", body: badForm })
    );
    expect(badRes.status).toBe(400);
  });

  it("analyzes concepts and generates a schema-valid grounded demo lesson", async () => {
    const markdown =
      "# Linux Security\nUse `chmod 600` for secrets and `chmod 640` for team configs.";
    const analyzeRes = await analyzePost(
      new Request("http://localhost/api/notes/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markdown, query: "chmod 600" }),
      })
    );
    expect(analyzeRes.status).toBe(200);
    const analyzeBody = (await analyzeRes.json()) as {
      ok: boolean;
      isLive: boolean;
      concepts: Array<{ term: string }>;
      semanticMatches: Array<{ id: string }>;
    };
    expect(analyzeBody.ok).toBe(true);
    expect(analyzeBody.isLive).toBe(false);
    expect(analyzeBody.concepts.some((c) => c.term === "chmod 600")).toBe(true);
    expect(analyzeBody.semanticMatches[0]?.id).toBe("§1");

    const genRes = await generatePost(
      new Request("http://localhost/api/notes/generate-lesson", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: "Linux Quick Review",
          markdown,
          language: "en",
        }),
      })
    );
    expect(genRes.status).toBe(200);
    const genBody = (await genRes.json()) as {
      ok: boolean;
      isLive: boolean;
      lesson: unknown;
    };
    expect(genBody.ok).toBe(true);
    expect(genBody.isLive).toBe(false);
    expect(validateLesson(genBody.lesson).valid).toBe(true);
  });

  it("blocks unauthorized live Document AI, Embeddings, and 105B generation (403/503)", async () => {
    process.env.SARVAM_API_KEY = "dummy-test-key";
    process.env.SARVAM_LIVE_ENABLED = "true";
    process.env.DEMO_ACCESS_CODE = "demo-secret-123456";
    process.env.SARVAM_KILL_SWITCH = "false";

    const pdfForm = new FormData();
    pdfForm.append(
      "file",
      new File([new Uint8Array([0x25, 0x50, 0x44, 0x46])], "notes.pdf", {
        type: "application/pdf",
      })
    );
    expect(
      (
        await parsePost(
          new Request("http://localhost/api/notes/parse", { method: "POST", body: pdfForm })
        )
      ).status
    ).toBe(403);

    expect(
      (
        await analyzePost(
          new Request("http://localhost/api/notes/analyze", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              markdown: "# Test notes about security permissions",
              requireLive: true,
            }),
          })
        )
      ).status
    ).toBe(403);

    process.env.SARVAM_KILL_SWITCH = "true";
    expect(
      (
        await generatePost(
          new Request("http://localhost/api/notes/generate-lesson", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-demo-access-code": "demo-secret-123456",
            },
            body: JSON.stringify({
              title: "Test",
              markdown: "# Test notes about security permissions",
              language: "en",
              requireLive: true,
            }),
          })
        )
      ).status
    ).toBe(503);
  });
});
