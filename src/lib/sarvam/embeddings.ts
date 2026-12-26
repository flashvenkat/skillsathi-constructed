import { z } from "zod";

/**
 * Day 2 Architecture Prep — Token Factory Embeddings (POST /v2/embeddings, embeddinggemma-2).
 * Implements required task prefixes, 768-dim schema validation, and pure-TS cosine similarity
 * for semantic note search and concept-gap matching.
 * NOT yet invoked live and NOT counted as a verified leaderboard product until Day 2+ live check.
 */

export const EMBEDDING_DIMENSION = 768;

export function formatQueryForEmbedding(query: string): string {
  return `task: search result | query: ${query.trim()}`;
}

export function formatDocumentForEmbedding(
  text: string,
  title: string = "none"
): string {
  return `title: ${title.trim() || "none"} | text: ${text.trim()}`;
}

export const EmbeddingsResponseSchema = z.object({
  data: z
    .array(
      z.object({
        index: z.number().int().min(0),
        embedding: z.array(z.number().finite()).length(EMBEDDING_DIMENSION),
      })
    )
    .min(1),
});

export function cosineSimilarity(a: readonly number[], b: readonly number[]): number {
  if (a.length === 0 || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i += 1) {
    const x = a[i] ?? 0;
    const y = b[i] ?? 0;
    dot += x * y;
    normA += x * x;
    normB += y * y;
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

export interface EmbeddedChunk {
  id: string;
  label: string;
  vector: readonly number[];
}

export function rankSemanticMatches(
  queryVector: readonly number[],
  chunks: readonly EmbeddedChunk[],
  topK = 3
): Array<{ id: string; label: string; score: number }> {
  return chunks
    .map((chunk) => ({
      id: chunk.id,
      label: chunk.label,
      score: Number(cosineSimilarity(queryVector, chunk.vector).toFixed(4)),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, Math.max(1, topK));
}

import {
  getSarvamApiKey,
  getSarvamConfigStatus,
  SARVAM_ENDPOINTS,
  SARVAM_MODELS,
} from "@/lib/sarvam/config";
import { isKillSwitchActive } from "@/lib/sarvam/demo-auth";

export interface EmbedBatchResult {
  ok: boolean;
  mode: "demo" | "live";
  isLive: boolean;
  vectors: number[][];
  message: string;
}

export async function embedTextsWithSarvam(
  inputs: string[],
  options: {
    fetchFn?: typeof fetch;
    signal?: AbortSignal;
    apiKeyOverride?: string | null;
    liveEnabledOverride?: boolean;
  } = {}
): Promise<EmbedBatchResult> {
  if (inputs.length === 0 || inputs.length > 16) {
    return {
      ok: false,
      mode: "demo",
      isLive: false,
      vectors: [],
      message: "Embedding batch must contain 1 to 16 texts.",
    };
  }

  const status = getSarvamConfigStatus();
  const apiKey =
    options.apiKeyOverride !== undefined ? options.apiKeyOverride : getSarvamApiKey();
  const liveReady =
    options.liveEnabledOverride !== undefined
      ? options.liveEnabledOverride && Boolean(apiKey) && !isKillSwitchActive()
      : status.liveReady && !isKillSwitchActive();

  if (!liveReady || !apiKey) {
    return {
      ok: true,
      mode: "demo",
      isLive: false,
      vectors: [],
      message: "Token Factory Embeddings inactive in demo mode; using local lexical matching.",
    };
  }

  const fetchFn = options.fetchFn ?? fetch;
  try {
    const res = await fetchFn(SARVAM_ENDPOINTS.embeddings, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "api-subscription-key": apiKey,
      },
      body: JSON.stringify({
        model: SARVAM_MODELS.embeddings,
        input: inputs,
      }),
      signal: options.signal,
    });
    if (!res.ok) {
      return {
        ok: false,
        mode: "demo",
        isLive: false,
        vectors: [],
        message: `Embeddings API returned HTTP ${res.status}.`,
      };
    }
    const raw: unknown = await res.json();
    const parsed = EmbeddingsResponseSchema.safeParse(raw);
    if (!parsed.success) {
      return {
        ok: false,
        mode: "demo",
        isLive: false,
        vectors: [],
        message: "Malformed Embeddings API response.",
      };
    }
    const sorted = [...parsed.data.data].sort((a, b) => a.index - b.index);
    return {
      ok: true,
      mode: "live",
      isLive: true,
      vectors: sorted.map((d) => d.embedding),
      message: "Embedded with Token Factory (embeddinggemma-2).",
    };
  } catch {
    return {
      ok: false,
      mode: "demo",
      isLive: false,
      vectors: [],
      message: "Embeddings request timed out or failed.",
    };
  }
}
