import { z } from "zod";
import { toSarvamLanguageCode, type PlatformLanguage } from "@/lib/languages";
import {
  getSarvamApiKey,
  getSarvamConfigStatus,
  SARVAM_ENDPOINTS,
  SARVAM_LIMITS,
} from "@/lib/sarvam/config";
import { isKillSwitchActive } from "@/lib/sarvam/demo-auth";

/**
 * Sarvam Content Studio Dubbing API adapter (async REST pipeline).
 * Endpoints (all authenticated via api-subscription-key):
 *   POST https://api.sarvam.ai/dubbing/jobs                -> { job_id, upload_url }
 *   PUT  <upload_url>                                      -> raw media bytes
 *   POST https://api.sarvam.ai/dubbing/jobs/{id}/start     -> start pipeline
 *   GET  https://api.sarvam.ai/dubbing/jobs/{id}/live-status
 *   GET  https://api.sarvam.ai/dubbing/jobs/{id}/export-status
 * Pricing (official docs, excl. GST, Pay-As-You-Go):
 *   editor_flow: false -> ₹40 / minute of source media per target language.
 *   HARD GUARD: editor_flow is ALWAYS locked to false (true doubles cost to ₹80/min).
 */

export const DubbingRegisterSchema = z.enum([
  "formal",
  "common-indic",
  "classic-colloquial",
  "modern-colloquial",
  "academic",
  "auto",
]);

export const DubbingExportOptionSchema = z.enum([
  "video",
  "audio",
  "audio_vocals",
  "srt",
  "vtt",
]);

export const CreateDubbingJobInputSchema = z.object({
  jobName: z.string().trim().min(1).max(80),
  sourceLanguage: z.string().min(2).max(12),
  targetLanguages: z
    .array(z.string().min(2).max(12))
    .min(1)
    .max(SARVAM_LIMITS.dubbingMaxTargetLangs),
  durationSeconds: z
    .number()
    .int()
    .min(5)
    .max(SARVAM_LIMITS.dubbingMaxDurationSeconds),
  numSpeakers: z.number().int().min(1).max(5).default(1),
  voiceCloning: z.boolean().default(true),
  register: DubbingRegisterSchema.default("common-indic"),
  exportOptions: z.array(DubbingExportOptionSchema).min(1).default(["video", "srt"]),
});

export type CreateDubbingJobInput = z.infer<typeof CreateDubbingJobInputSchema>;

export const DubbingCreateResponseSchema = z.object({
  job_id: z.string().min(1).optional(),
  upload_url: z.string().url().optional(),
  status: z.string().optional(),
  data: z
    .object({
      job_id: z.string().min(1),
      upload_url: z.string().url().optional(),
    })
    .optional(),
});

export const DubbingStatusResponseSchema = z.object({
  job_id: z.string().min(1).optional(),
  status: z.string().min(1),
  progress: z.number().min(0).max(100).optional(),
  current_step: z.string().optional(),
});

/**
 * Exact Pay-As-You-Go cost calculation: ₹40/min per target language (billed per second, editor_flow: false).
 */
export function estimateDubbingCostInr(
  durationSeconds: number,
  targetLanguageCount: number
): number {
  const safeSecs = Math.max(0, Math.min(SARVAM_LIMITS.dubbingMaxDurationSeconds, durationSeconds));
  const safeLangs = Math.max(0, Math.min(SARVAM_LIMITS.dubbingMaxTargetLangs, targetLanguageCount));
  return Number((((safeSecs / 60) * 40) * safeLangs).toFixed(2));
}

export function isSafeSignedHttpsUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    // Reject localhost/private IP literals to prevent SSRF
    if (
      host === "localhost" ||
      host.startsWith("127.") ||
      host.startsWith("10.") ||
      host.startsWith("192.168.") ||
      host === "169.254.169.254" ||
      host.endsWith(".local")
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function buildDubbingPayload(input: CreateDubbingJobInput) {
  return {
    job_name: input.jobName,
    src_lang: input.sourceLanguage,
    target_langs: input.targetLanguages,
    num_speakers: input.numSpeakers,
    voice_cloning: input.voiceCloning,
    register: input.register,
    model_tier: "auto" as const,
    export_options: input.exportOptions,
    editor_flow: false as const, // HARD GUARD: never allow 2x ₹80/min interactive editor flow
  };
}

export function getDubbingStartUrl(jobId: string): string {
  return `${SARVAM_ENDPOINTS.dubbingJobs}/${encodeURIComponent(jobId)}/start`;
}

export function getDubbingLiveStatusUrl(jobId: string): string {
  return `${SARVAM_ENDPOINTS.dubbingJobs}/${encodeURIComponent(jobId)}/live-status`;
}

export function getDubbingExportStatusUrl(jobId: string): string {
  return `${SARVAM_ENDPOINTS.dubbingJobs}/${encodeURIComponent(jobId)}/export-status`;
}

export interface DubbingPlanResult {
  ok: boolean;
  mode: "demo" | "live";
  isLive: boolean;
  jobId?: string;
  uploadUrl?: string;
  status: "planned_demo" | "created" | "error";
  estimatedCostInr: number;
  requestPayload: ReturnType<typeof buildDubbingPayload>;
  message: string;
}

export async function createDubbingJobWithSarvam(
  input: CreateDubbingJobInput,
  options: {
    fetchFn?: typeof fetch;
    signal?: AbortSignal;
    apiKeyOverride?: string | null;
    liveEnabledOverride?: boolean;
  } = {}
): Promise<DubbingPlanResult> {
  const payload = buildDubbingPayload(input);
  const estCost = estimateDubbingCostInr(input.durationSeconds, input.targetLanguages.length);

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
      status: "planned_demo",
      estimatedCostInr: estCost,
      requestPayload: payload,
      message: `Demo mode preview: Dubbing ${input.durationSeconds}s into ${input.targetLanguages.length} language(s) is estimated at ₹${estCost.toFixed(2)} (editor_flow locked to false). No live job created.`,
    };
  }

  const fetchFn = options.fetchFn ?? fetch;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), SARVAM_LIMITS.dubbingTimeoutMs);
  const onAbort = () => controller.abort();
  options.signal?.addEventListener("abort", onAbort, { once: true });

  try {
    const res = await fetchFn(SARVAM_ENDPOINTS.dubbingJobs, {
      method: "POST",
      headers: {
        "api-subscription-key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (!res.ok) {
      return {
        ok: false,
        mode: "demo",
        isLive: false,
        status: "error",
        estimatedCostInr: estCost,
        requestPayload: payload,
        message: `Content Studio Dubbing returned HTTP ${res.status}.`,
      };
    }

    const raw: unknown = await res.json();
    const parsed = DubbingCreateResponseSchema.safeParse(raw);
    const jobId = parsed.success ? (parsed.data.data?.job_id ?? parsed.data.job_id) : undefined;
    const uploadUrl = parsed.success
      ? (parsed.data.data?.upload_url ?? parsed.data.upload_url)
      : undefined;

    if (!parsed.success || !jobId) {
      return {
        ok: false,
        mode: "demo",
        isLive: false,
        status: "error",
        estimatedCostInr: estCost,
        requestPayload: payload,
        message: "Received an unexpected response from Content Studio Dubbing API.",
      };
    }

    if (uploadUrl && !isSafeSignedHttpsUrl(uploadUrl)) {
      return {
        ok: false,
        mode: "demo",
        isLive: false,
        status: "error",
        estimatedCostInr: estCost,
        requestPayload: payload,
        message: "Rejected unsafe non-HTTPS upload URL from Dubbing API.",
      };
    }

    return {
      ok: true,
      mode: "live",
      isLive: true,
      jobId,
      uploadUrl,
      status: "created",
      estimatedCostInr: estCost,
      requestPayload: payload,
      message: "Dubbing job initialized. PUT media bytes to upload_url then call /start.",
    };
  } catch {
    return {
      ok: false,
      mode: "demo",
      isLive: false,
      status: "error",
      estimatedCostInr: estCost,
      requestPayload: payload,
      message: "Content Studio Dubbing request timed out or failed.",
    };
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener("abort", onAbort);
  }
}

export function mapPlatformLangsToDubbingCodes(langs: PlatformLanguage[]): string[] {
  return Array.from(new Set(langs.map((l) => toSarvamLanguageCode(l)))).slice(
    0,
    SARVAM_LIMITS.dubbingMaxTargetLangs
  );
}
