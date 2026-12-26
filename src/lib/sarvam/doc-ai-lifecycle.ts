import zlib from "node:zlib";
import { z } from "zod";
import {
  getSarvamApiKey,
  getSarvamConfigStatus,
  SARVAM_LIMITS,
} from "@/lib/sarvam/config";
import { isKillSwitchActive } from "@/lib/sarvam/demo-auth";
import { getDocAiDownloadUrl, getDocAiStatusUrl } from "@/lib/sarvam/doc-ai";
import { isSafeSignedHttpsUrl } from "@/lib/sarvam/dubbing";

export const DocAiJobIdSchema = z
  .string()
  .trim()
  .regex(/^[a-zA-Z0-9-]{8,64}$/, "Invalid Document AI job ID format.");

export const DocAiStatusPayloadSchema = z.object({
  job_id: z.string().optional(),
  status: z.enum(["pending", "queued", "running", "processing", "completed", "failed"]),
  page_count: z.number().int().nonnegative().optional(),
  error: z.string().optional(),
});

export const DocAiDownloadPayloadSchema = z.object({
  download_url: z.string().url().optional(),
  url: z.string().url().optional(),
});

export interface DocAiLifecycleResult {
  ok: boolean;
  mode: "demo" | "live";
  isLive: boolean;
  jobId: string;
  status: string;
  pageCount: number;
  markdown: string | null;
  fileName?: string;
  message: string;
}

/**
 * Pure-Node ZIP parser reading the Central Directory first (handles data-descriptor
 * ZIPs where local file headers set compressedSize=0, as produced by Document AI)
 * with fallback to local file header scanning for minimal synthetic archives.
 * Enforces `maxBytes` against raw ZIP and inflated bytes to prevent zip bombs.
 */
export function extractMarkdownFromZipBuffer(
  zipBytes: Uint8Array,
  maxBytes: number = SARVAM_LIMITS.docAiMaxZipBytes
): { ok: true; fileName: string; markdown: string } | { ok: false; reason: string } {
  if (zipBytes.byteLength === 0 || zipBytes.byteLength > maxBytes) {
    return { ok: false, reason: "ZIP payload is empty or exceeds the safety limit." };
  }

  const buf = Buffer.from(zipBytes.buffer, zipBytes.byteOffset, zipBytes.byteLength);

  // Locate End of Central Directory (0x06054b50) if present
  let eocdOffset = -1;
  const searchStart = Math.max(0, buf.length - 65557);
  for (let i = buf.length - 22; i >= searchStart; i -= 1) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }

  if (eocdOffset >= 0) {
    const entryCount = buf.readUInt16LE(eocdOffset + 10);
    let cdOffset = buf.readUInt32LE(eocdOffset + 16);

    for (let idx = 0; idx < entryCount && cdOffset + 46 <= buf.length; idx += 1) {
      if (buf.readUInt32LE(cdOffset) !== 0x02014b50) break;
      const compressionMethod = buf.readUInt16LE(cdOffset + 10);
      const compressedSize = buf.readUInt32LE(cdOffset + 20);
      const uncompressedSize = buf.readUInt32LE(cdOffset + 24);
      const fileNameLen = buf.readUInt16LE(cdOffset + 28);
      const extraLen = buf.readUInt16LE(cdOffset + 30);
      const commentLen = buf.readUInt16LE(cdOffset + 32);
      const localHeaderOffset = buf.readUInt32LE(cdOffset + 42);

      const entryName = buf
        .subarray(cdOffset + 46, cdOffset + 46 + fileNameLen)
        .toString("utf8");
      cdOffset += 46 + fileNameLen + extraLen + commentLen;

      if (!entryName.toLowerCase().endsWith(".md") || entryName.includes("..")) {
        continue;
      }
      if (compressedSize > maxBytes || uncompressedSize > maxBytes) {
        return { ok: false, reason: "ZIP entry exceeds uncompressed safety limit." };
      }
      if (localHeaderOffset + 30 > buf.length || buf.readUInt32LE(localHeaderOffset) !== 0x04034b50) {
        return { ok: false, reason: "Invalid local header referenced by ZIP central directory." };
      }
      const lfhNameLen = buf.readUInt16LE(localHeaderOffset + 26);
      const lfhExtraLen = buf.readUInt16LE(localHeaderOffset + 28);
      const dataStart = localHeaderOffset + 30 + lfhNameLen + lfhExtraLen;
      const dataEnd = dataStart + compressedSize;
      if (dataEnd > buf.length) {
        return { ok: false, reason: "Truncated ZIP entry payload." };
      }
      const rawData = buf.subarray(dataStart, dataEnd);
      try {
        const content =
          compressionMethod === 0
            ? rawData
            : compressionMethod === 8
              ? zlib.inflateRawSync(rawData, { maxOutputLength: maxBytes })
              : null;
        if (!content) {
          return { ok: false, reason: `Unsupported ZIP compression method ${compressionMethod}.` };
        }
        return { ok: true, fileName: entryName, markdown: content.toString("utf8").trim() };
      } catch {
        return { ok: false, reason: "Failed to decompress Markdown entry from ZIP." };
      }
    }
    return { ok: false, reason: "No Markdown (.md) file found in Document AI ZIP output." };
  }

  // Fallback: minimal local file header scan (without central directory)
  let offset = 0;
  while (offset + 30 <= buf.length) {
    if (buf.readUInt32LE(offset) !== 0x04034b50) break;
    const compressionMethod = buf.readUInt16LE(offset + 8);
    const compressedSize = buf.readUInt32LE(offset + 18);
    const uncompressedSize = buf.readUInt32LE(offset + 22);
    const fileNameLen = buf.readUInt16LE(offset + 26);
    const extraLen = buf.readUInt16LE(offset + 28);
    if (uncompressedSize > maxBytes || compressedSize > maxBytes) {
      return { ok: false, reason: "ZIP entry exceeds uncompressed safety limit." };
    }
    const nameStart = offset + 30;
    const dataStart = nameStart + fileNameLen + extraLen;
    const dataEnd = dataStart + compressedSize;
    if (dataEnd > buf.length) {
      return { ok: false, reason: "Truncated ZIP archive." };
    }
    const entryName = buf.subarray(nameStart, nameStart + fileNameLen).toString("utf8");
    const rawData = buf.subarray(dataStart, dataEnd);
    if (entryName.toLowerCase().endsWith(".md") && !entryName.includes("..")) {
      try {
        const content =
          compressionMethod === 0
            ? rawData
            : compressionMethod === 8
              ? zlib.inflateRawSync(rawData, { maxOutputLength: maxBytes })
              : null;
        if (!content) {
          return { ok: false, reason: `Unsupported ZIP compression method ${compressionMethod}.` };
        }
        return { ok: true, fileName: entryName, markdown: content.toString("utf8").trim() };
      } catch {
        return { ok: false, reason: "Failed to decompress Markdown entry from ZIP." };
      }
    }
    offset = dataEnd;
  }

  return { ok: false, reason: "No Markdown (.md) file found in Document AI ZIP output." };
}

export async function fetchDocAiCompletedMarkdown(
  jobId: string,
  options: {
    fetchFn?: typeof fetch;
    signal?: AbortSignal;
    apiKeyOverride?: string | null;
    liveEnabledOverride?: boolean;
    maxPolls?: number;
  } = {}
): Promise<DocAiLifecycleResult> {
  const checkedId = DocAiJobIdSchema.safeParse(jobId);
  if (!checkedId.success) {
    return {
      ok: false,
      mode: "demo",
      isLive: false,
      jobId,
      status: "invalid_id",
      pageCount: 0,
      markdown: null,
      message: "Invalid Document AI job ID format.",
    };
  }

  const statusCfg = getSarvamConfigStatus();
  const apiKey =
    options.apiKeyOverride !== undefined ? options.apiKeyOverride : getSarvamApiKey();
  const liveReady =
    options.liveEnabledOverride !== undefined
      ? options.liveEnabledOverride && Boolean(apiKey) && !isKillSwitchActive()
      : statusCfg.liveReady && !isKillSwitchActive();

  if (!liveReady || !apiKey) {
    return {
      ok: false,
      mode: "demo",
      isLive: false,
      jobId: checkedId.data,
      status: "demo_disabled",
      pageCount: 0,
      markdown: null,
      message: "Live Document AI job polling is disabled in demo mode.",
    };
  }

  const fetchFn = options.fetchFn ?? fetch;
  const maxPolls = Math.max(1, Math.min(SARVAM_LIMITS.docAiMaxPolls, options.maxPolls ?? 3));

  try {
    let finalStatus = "pending";
    let pageCount = 0;

    for (let attempt = 0; attempt < maxPolls; attempt += 1) {
      const statusRes = await fetchFn(getDocAiStatusUrl(checkedId.data), {
        method: "GET",
        headers: { "api-subscription-key": apiKey },
        signal: options.signal,
      });
      if (!statusRes.ok) {
        return {
          ok: false,
          mode: "demo",
          isLive: false,
          jobId: checkedId.data,
          status: "error",
          pageCount: 0,
          markdown: null,
          message: `Document AI status check returned HTTP ${statusRes.status}.`,
        };
      }
      const parsed = DocAiStatusPayloadSchema.safeParse(await statusRes.json());
      if (!parsed.success) {
        return {
          ok: false,
          mode: "demo",
          isLive: false,
          jobId: checkedId.data,
          status: "error",
          pageCount: 0,
          markdown: null,
          message: "Unexpected Document AI status response format.",
        };
      }
      finalStatus = parsed.data.status;
      pageCount = parsed.data.page_count ?? 1;

      if (finalStatus === "completed") break;
      if (finalStatus === "failed") {
        return {
          ok: false,
          mode: "demo",
          isLive: false,
          jobId: checkedId.data,
          status: "failed",
          pageCount,
          markdown: null,
          message: parsed.data.error ?? "Document AI processing failed.",
        };
      }
    }

    if (finalStatus !== "completed") {
      return {
        ok: true,
        mode: "live",
        isLive: true,
        jobId: checkedId.data,
        status: finalStatus,
        pageCount,
        markdown: null,
        message: `Document AI job is still ${finalStatus} after bounded polling (${maxPolls} check(s)).`,
      };
    }

    const dlMetaRes = await fetchFn(getDocAiDownloadUrl(checkedId.data), {
      method: "GET",
      headers: { "api-subscription-key": apiKey },
      signal: options.signal,
    });
    if (!dlMetaRes.ok) {
      return {
        ok: false,
        mode: "demo",
        isLive: false,
        jobId: checkedId.data,
        status: "download_url_error",
        pageCount,
        markdown: null,
        message: `Document AI download-url returned HTTP ${dlMetaRes.status}.`,
      };
    }

    const dlParsed = DocAiDownloadPayloadSchema.safeParse(await dlMetaRes.json());
    const presignedUrl = dlParsed.success
      ? dlParsed.data.download_url ?? dlParsed.data.url
      : undefined;

    if (!presignedUrl || !isSafeSignedHttpsUrl(presignedUrl)) {
      return {
        ok: false,
        mode: "demo",
        isLive: false,
        jobId: checkedId.data,
        status: "unsafe_download_url",
        pageCount,
        markdown: null,
        message: "Document AI returned a missing or unsafe download URL.",
      };
    }

    const zipRes = await fetchFn(presignedUrl, { method: "GET", signal: options.signal });
    if (!zipRes.ok) {
      return {
        ok: false,
        mode: "demo",
        isLive: false,
        jobId: checkedId.data,
        status: "zip_fetch_error",
        pageCount,
        markdown: null,
        message: `Document AI ZIP download returned HTTP ${zipRes.status}.`,
      };
    }

    const zipBytes = new Uint8Array(await zipRes.arrayBuffer());
    const extracted = extractMarkdownFromZipBuffer(zipBytes);
    if (!extracted.ok) {
      return {
        ok: false,
        mode: "demo",
        isLive: false,
        jobId: checkedId.data,
        status: "extract_error",
        pageCount,
        markdown: null,
        message: extracted.reason,
      };
    }

    return {
      ok: true,
      mode: "live",
      isLive: true,
      jobId: checkedId.data,
      status: "completed",
      pageCount,
      fileName: extracted.fileName,
      markdown: extracted.markdown,
      message: "Extracted Markdown from completed Document AI job.",
    };
  } catch {
    return {
      ok: false,
      mode: "demo",
      isLive: false,
      jobId: checkedId.data,
      status: "error",
      pageCount: 0,
      markdown: null,
      message: "Document AI lifecycle request timed out or failed.",
    };
  }
}
