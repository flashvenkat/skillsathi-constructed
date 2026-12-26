import { z } from "zod";
import { SARVAM_LIMITS } from "@/lib/sarvam/config";

/**
 * Sarvam Document AI (POST /doc-ai/v1/job/parse → GET /status → GET /download-url).
 * Validates upload size/type and defines async job schemas & built-in safe sample notes.
 * Verified live E2E with single-page PDF returning Markdown inside presigned ZIP.
 */

export function getDocAiStatusUrl(jobId: string): string {
  return `https://api.sarvam.ai/doc-ai/v1/job/${encodeURIComponent(jobId)}/status`;
}

export function getDocAiDownloadUrl(jobId: string): string {
  return `https://api.sarvam.ai/doc-ai/v1/job/${encodeURIComponent(jobId)}/download-url`;
}

export const ALLOWED_DOC_MIME_TYPES = new Set([
  "application/pdf",
  "image/png",
  "image/jpeg",
]);

export const DocAiParseJobSchema = z.object({
  job_id: z.string().min(1),
  status: z.enum(["pending", "running", "completed", "failed"]),
  markdown: z.string().optional(),
  page_count: z.number().int().positive().max(SARVAM_LIMITS.docAiMaxPages).optional(),
  error: z.string().optional(),
});

export type DocAiParseJob = z.infer<typeof DocAiParseJobSchema>;

export interface DocValidationResult {
  valid: boolean;
  reason?: string;
}

export function validateStudyMaterialUpload(
  mimeType: string,
  byteLength: number
): DocValidationResult {
  const normalized = mimeType.split(";")[0]?.trim().toLowerCase() ?? "";
  if (!ALLOWED_DOC_MIME_TYPES.has(normalized)) {
    return {
      valid: false,
      reason: "Only PDF, PNG, and JPEG study notes are supported.",
    };
  }
  if (byteLength <= 0) {
    return { valid: false, reason: "Uploaded file is empty." };
  }
  if (byteLength > SARVAM_LIMITS.docAiMaxBytes) {
    return { valid: false, reason: "File exceeds the 5 MB Document AI limit." };
  }
  return { valid: true };
}

export {
  OFFLINE_SAMPLE_STUDY_NOTES,
  type SampleStudyNote,
} from "@/lib/study-samples";

import {
  getSarvamApiKey,
  getSarvamConfigStatus,
  SARVAM_ENDPOINTS,
} from "@/lib/sarvam/config";
import { isKillSwitchActive } from "@/lib/sarvam/demo-auth";

export interface DocAiParseResult {
  ok: boolean;
  mode: "demo" | "live";
  isLive: boolean;
  title: string;
  markdown: string | null;
  pageCount: number;
  requestId?: string;
  message: string;
}

export interface DocAiOptions {
  fetchFn?: typeof fetch;
  signal?: AbortSignal;
  apiKeyOverride?: string | null;
  liveEnabledOverride?: boolean;
}

export async function parseStudyMaterialWithDocAi(
  input: {
    fileName: string;
    mimeType: string;
    bytes: Uint8Array;
  },
  options: DocAiOptions = {}
): Promise<DocAiParseResult> {
  const normalizedMime = input.mimeType.split(";")[0]?.trim().toLowerCase() ?? "";

  // Plain-text / Markdown notes parse locally at ₹0 without hitting Document AI
  if (
    normalizedMime === "text/plain" ||
    normalizedMime === "text/markdown" ||
    /\.(txt|md)$/i.test(input.fileName)
  ) {
    if (input.bytes.byteLength === 0 || input.bytes.byteLength > 200_000) {
      return {
        ok: false,
        mode: "demo",
        isLive: false,
        title: input.fileName,
        markdown: null,
        pageCount: 0,
        message: "Text/Markdown note must be between 1 byte and 200 KB.",
      };
    }
    const text = new TextDecoder("utf-8").decode(input.bytes).trim();
    return {
      ok: true,
      mode: "demo",
      isLive: false,
      title: input.fileName.replace(/\.(txt|md)$/i, ""),
      markdown: text,
      pageCount: 1,
      message: "Parsed text/Markdown note locally (zero API credits used).",
    };
  }

  const check = validateStudyMaterialUpload(normalizedMime, input.bytes.byteLength);
  if (!check.valid) {
    return {
      ok: false,
      mode: "demo",
      isLive: false,
      title: input.fileName,
      markdown: null,
      pageCount: 0,
      message: check.reason ?? "Invalid study material upload.",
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
      ok: false,
      mode: "demo",
      isLive: false,
      title: input.fileName,
      markdown: null,
      pageCount: 0,
      message:
        "Document AI live parsing is disabled in demo mode. Select one of the built-in sample study notes or upload/paste .txt/.md notes.",
    };
  }

  const fetchFn = options.fetchFn ?? fetch;
  try {
    const form = new FormData();
    form.append(
      "file",
      new Blob([Buffer.from(input.bytes)], { type: normalizedMime }),
      input.fileName || "notes.pdf"
    );
    form.append("language", "en-IN");
    form.append("output_format", "md");

    const createRes = await fetchFn(SARVAM_ENDPOINTS.docAiParse, {
      method: "POST",
      headers: { "api-subscription-key": apiKey },
      body: form,
      signal: options.signal,
    });
    if (!createRes.ok) {
      return {
        ok: false,
        mode: "demo",
        isLive: false,
        title: input.fileName,
        markdown: null,
        pageCount: 0,
        message: `Document AI returned HTTP ${createRes.status}.`,
      };
    }
    const raw: unknown = await createRes.json();
    const parsed = DocAiParseJobSchema.safeParse(raw);
    if (!parsed.success) {
      return {
        ok: false,
        mode: "demo",
        isLive: false,
        title: input.fileName,
        markdown: null,
        pageCount: 0,
        message: "Received an unexpected Document AI response format.",
      };
    }
    if (parsed.data.status === "completed" && parsed.data.markdown) {
      return {
        ok: true,
        mode: "live",
        isLive: true,
        title: input.fileName.replace(/\.(pdf|png|jpe?g)$/i, ""),
        markdown: parsed.data.markdown,
        pageCount: parsed.data.page_count ?? 1,
        requestId: parsed.data.job_id,
        message: "Parsed with Sarvam Document AI.",
      };
    }
    return {
      ok: false,
      mode: "demo",
      isLive: false,
      title: input.fileName,
      markdown: null,
      pageCount: 0,
      requestId: parsed.data.job_id,
      message: `Document AI job ${parsed.data.job_id} is ${parsed.data.status}.`,
    };
  } catch {
    return {
      ok: false,
      mode: "demo",
      isLive: false,
      title: input.fileName,
      markdown: null,
      pageCount: 0,
      message: "Document AI request timed out or failed.",
    };
  }
}
