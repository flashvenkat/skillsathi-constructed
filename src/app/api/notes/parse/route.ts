import { NextResponse } from "next/server";
import { z } from "zod";
import { getSarvamConfigStatus } from "@/lib/sarvam/config";
import {
  isAuthorizedDemoRequest,
  isKillSwitchActive,
} from "@/lib/sarvam/demo-auth";
import {
  OFFLINE_SAMPLE_STUDY_NOTES,
  parseStudyMaterialWithDocAi,
} from "@/lib/sarvam/doc-ai";
import {
  checkAndAcquireRequestSlot,
  extractSessionKey,
  releaseRequestSlot,
  tryConsumeGlobalLiveCall,
} from "@/lib/sarvam/rate-limit";

const SampleOrTextSchema = z.object({
  sampleId: z.string().min(1).max(64).optional(),
  title: z.string().max(120).optional(),
  rawText: z.string().trim().min(1).max(15_000).optional(),
  requireLive: z.boolean().optional(),
});

export async function POST(request: Request) {
  const sessionKey = extractSessionKey(request);
  const authorized = isAuthorizedDemoRequest(request);
  const killSwitch = isKillSwitchActive();
  const liveReady = getSarvamConfigStatus().liveReady;
  const contentType = request.headers.get("content-type") ?? "";
  let dedupeKey = "notes-parse-default";

  try {
    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      const file = form.get("file");
      if (!(file instanceof File)) {
        return NextResponse.json(
          { ok: false, mode: "demo", isLive: false, error: "Study note file is required." },
          { status: 400 }
        );
      }

      const bytes = new Uint8Array(await file.arrayBuffer());
      const isPlainText =
        file.type === "text/plain" ||
        file.type === "text/markdown" ||
        /\.(txt|md)$/i.test(file.name);

      dedupeKey = `${file.name}:${bytes.byteLength}`;
      const gate = checkAndAcquireRequestSlot(sessionKey, "doc_ai", dedupeKey);
      if (!gate.allowed) {
        return NextResponse.json(
          { ok: false, mode: "demo", isLive: false, error: `Request blocked (${gate.reason}).` },
          { status: 429 }
        );
      }

      try {
        if (!isPlainText && liveReady && !authorized) {
          return NextResponse.json(
            {
              ok: false,
              mode: "demo",
              isLive: false,
              error: "Live Document AI parsing requires demo authorization. Use sample notes or .txt/.md files.",
            },
            { status: 403 }
          );
        }
        const allowLive =
          !isPlainText && !killSwitch && liveReady && authorized && tryConsumeGlobalLiveCall();

        const result = await parseStudyMaterialWithDocAi(
          {
            fileName: file.name,
            mimeType: file.type || "application/octet-stream",
            bytes,
          },
          { signal: request.signal, liveEnabledOverride: allowLive }
        );
        return NextResponse.json(
          { ...result, authorized },
          { status: result.ok ? 200 : 400 }
        );
      } finally {
        releaseRequestSlot(sessionKey, "doc_ai", dedupeKey);
      }
    }

    const body: unknown = await request.json();
    const parsed = SampleOrTextSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, mode: "demo", isLive: false, error: "Invalid study notes request." },
        { status: 400 }
      );
    }

    if (parsed.data.sampleId) {
      const sample = OFFLINE_SAMPLE_STUDY_NOTES.find((s) => s.id === parsed.data.sampleId);
      if (!sample) {
        return NextResponse.json(
          { ok: false, mode: "demo", isLive: false, error: "Sample note not found." },
          { status: 404 }
        );
      }
      return NextResponse.json({
        ok: true,
        mode: "demo",
        isLive: false,
        title: sample.title,
        markdown: sample.markdown,
        pageCount: sample.pageCount,
        authorized,
        message: "Loaded built-in offline sample note (zero API credits used).",
      });
    }

    if (parsed.data.rawText) {
      return NextResponse.json({
        ok: true,
        mode: "demo",
        isLive: false,
        title: parsed.data.title?.trim() || "Pasted Study Notes",
        markdown: parsed.data.rawText,
        pageCount: 1,
        authorized,
        message: "Parsed pasted notes locally (zero API credits used).",
      });
    }

    return NextResponse.json(
      { ok: false, mode: "demo", isLive: false, error: "Provide sampleId, rawText, or a file." },
      { status: 400 }
    );
  } catch {
    return NextResponse.json(
      { ok: false, mode: "demo", isLive: false, error: "Malformed study notes parse request." },
      { status: 400 }
    );
  }
}
