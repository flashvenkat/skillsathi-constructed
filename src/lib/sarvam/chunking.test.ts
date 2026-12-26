import { describe, expect, it } from "vitest";
import { chunkTextForTts } from "@/lib/sarvam/chunking";

describe("chunkTextForTts", () => {
  it("keeps short text in a single chunk under 500 characters", () => {
    const text = "Linux permissions control read, write, and execute access.";
    const chunks = chunkTextForTts(text, 500);
    expect(chunks).toEqual([text]);
  });

  it("splits long multilingual text on sentence boundaries without exceeding 500 chars", () => {
    const sentence =
      "यह एक शैक्षिक वाक्य है जो लिनक्स अनुमतियों के बारे में बताता है। ";
    const longText = sentence.repeat(15);
    const chunks = chunkTextForTts(longText, 500);

    expect(chunks.length).toBeGreaterThan(1);
    for (const chunk of chunks) {
      expect(chunk.length).toBeLessThanOrEqual(500);
      expect(chunk.length).toBeGreaterThan(0);
    }
  });

  it("splits single oversized sentences cleanly on word boundaries", () => {
    const longSentence = Array.from({ length: 120 }, () => "permission").join(" ");
    const chunks = chunkTextForTts(longSentence, 500);

    expect(chunks.length).toBeGreaterThan(2);
    for (const chunk of chunks) {
      expect(chunk.length).toBeLessThanOrEqual(500);
    }
  });
});
