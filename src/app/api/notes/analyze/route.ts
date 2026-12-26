import { NextResponse } from "next/server";
import { z } from "zod";
import { LESSONS } from "@/lib/lessons";
import { getSarvamConfigStatus } from "@/lib/sarvam/config";
import {
  isAuthorizedDemoRequest,
  isKillSwitchActive,
} from "@/lib/sarvam/demo-auth";
import {
  embedTextsWithSarvam,
  formatDocumentForEmbedding,
  formatQueryForEmbedding,
  rankSemanticMatches,
} from "@/lib/sarvam/embeddings";
import {
  checkAndAcquireRequestSlot,
  extractSessionKey,
  releaseRequestSlot,
  tryConsumeGlobalLiveCall,
} from "@/lib/sarvam/rate-limit";
import {
  extractConceptsAndGaps,
  lexicalSimilarity,
  splitNotesIntoChunks,
} from "@/lib/study-studio";

const AnalyzeSchema = z.object({
  markdown: z.string().trim().min(10).max(15_000),
  query: z.string().trim().max(300).optional(),
  requireLive: z.boolean().optional(),
});

export async function POST(request: Request) {
  const sessionKey = extractSessionKey(request);
  const authorized = isAuthorizedDemoRequest(request);
  const killSwitch = isKillSwitchActive();
  const liveReady = getSarvamConfigStatus().liveReady;
  let dedupeKey = "notes-analyze-default";

  try {
    const body: unknown = await request.json();
    const parsed = AnalyzeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, mode: "demo", isLive: false, error: "Invalid analysis request." },
        { status: 400 }
      );
    }

    dedupeKey = `analyze:${parsed.data.markdown.length}:${parsed.data.query?.length ?? 0}`;
    const gate = checkAndAcquireRequestSlot(sessionKey, "embeddings", dedupeKey);
    if (!gate.allowed) {
      return NextResponse.json(
        { ok: false, mode: "demo", isLive: false, error: `Request blocked (${gate.reason}).` },
        { status: 429 }
      );
    }

    try {
      if (parsed.data.requireLive && (killSwitch || !liveReady || !authorized)) {
        return NextResponse.json(
          { ok: false, mode: "demo", isLive: false, error: "Live Embeddings require demo authorization." },
          { status: killSwitch ? 503 : 403 }
        );
      }

      const chunks = splitNotesIntoChunks(parsed.data.markdown);
      const concepts = extractConceptsAndGaps(chunks);
      let semanticMatches = chunks.map((c) => ({
        id: c.id,
        label: c.heading,
        score: parsed.data.query
          ? Number(lexicalSimilarity(parsed.data.query, `${c.heading} ${c.text}`).toFixed(3))
          : 0,
      })).sort((a, b) => b.score - a.score);

      let mode: "demo" | "live" = "demo";
      let isLive = false;
      let engineMessage =
        "Analyzed locally using lexical similarity (demo mode; Token Factory Embeddings pending live activation).";

      if (parsed.data.query && !killSwitch && liveReady && authorized && tryConsumeGlobalLiveCall()) {
        const inputs = [
          formatQueryForEmbedding(parsed.data.query),
          ...chunks.map((c) => formatDocumentForEmbedding(c.text, c.heading)),
        ];
        const embedRes = await embedTextsWithSarvam(inputs, {
          signal: request.signal,
          liveEnabledOverride: true,
        });
        if (embedRes.isLive && embedRes.vectors.length === inputs.length) {
          const queryVec = embedRes.vectors[0]!;
          const chunkVecs = chunks.map((c, idx) => ({
            id: c.id,
            label: c.heading,
            vector: embedRes.vectors[idx + 1]!,
          }));
          semanticMatches = rankSemanticMatches(queryVec, chunkVecs, chunks.length);
          mode = "live";
          isLive = true;
          engineMessage = embedRes.message;
        }
      }

      return NextResponse.json({
        ok: true,
        mode,
        isLive,
        authorized,
        chunks,
        concepts,
        semanticMatches: semanticMatches.slice(0, 4),
        recommendedLessons: LESSONS.filter((l) =>
          concepts.some((c) => c.matchedLessonId === l.id)
        ).map((l) => ({ id: l.id, title: l.title.en })),
        message: engineMessage,
      });
    } finally {
      releaseRequestSlot(sessionKey, "embeddings", dedupeKey);
    }
  } catch {
    return NextResponse.json(
      { ok: false, mode: "demo", isLive: false, error: "Malformed analysis request." },
      { status: 400 }
    );
  }
}
