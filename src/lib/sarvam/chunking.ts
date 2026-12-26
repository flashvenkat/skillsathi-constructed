import { SARVAM_LIMITS } from "@/lib/sarvam/config";

/**
 * Splits educational text into sentence-aware chunks that never exceed `maxChars`
 * (default 500 characters per Sarvam TTS request).
 */
export function chunkTextForTts(
  rawText: string,
  maxChars: number = SARVAM_LIMITS.ttsMaxChars
): string[] {
  const normalized = rawText.replace(/\s+/g, " ").trim();
  if (!normalized) return [];
  if (maxChars <= 0) {
    throw new Error("maxChars must be a positive integer.");
  }
  if (normalized.length <= maxChars) return [normalized];

  // Split on sentence boundaries (English/Telugu/Hindi danda ।)
  const sentences = normalized
    .split(/(?<=[.!?।])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  let current = "";

  const pushWordSplit = (longSentence: string) => {
    const words = longSentence.split(" ");
    let buf = "";
    for (const word of words) {
      if (word.length > maxChars) {
        if (buf) {
          chunks.push(buf);
          buf = "";
        }
        for (let i = 0; i < word.length; i += maxChars) {
          chunks.push(word.slice(i, i + maxChars));
        }
        continue;
      }
      const candidate = buf ? `${buf} ${word}` : word;
      if (candidate.length <= maxChars) {
        buf = candidate;
      } else {
        if (buf) chunks.push(buf);
        buf = word;
      }
    }
    if (buf) chunks.push(buf);
  };

  for (const sentence of sentences) {
    if (sentence.length > maxChars) {
      if (current) {
        chunks.push(current);
        current = "";
      }
      pushWordSplit(sentence);
      continue;
    }

    const candidate = current ? `${current} ${sentence}` : sentence;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) chunks.push(current);
      current = sentence;
    }
  }

  if (current) {
    chunks.push(current);
  }

  return chunks;
}
