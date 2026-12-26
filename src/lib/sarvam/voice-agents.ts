import { z } from "zod";
import { toSarvamLanguageCode, type PlatformLanguage } from "@/lib/languages";
import { LESSONS } from "@/lib/lessons";
import { SARVAM_ENDPOINTS, SARVAM_LIMITS } from "@/lib/sarvam/config";
import { isKillSwitchActive } from "@/lib/sarvam/demo-auth";

/**
 * Sarvam Voice Agents (Samvaad) integration boundary.
 * Official SDKs: @sarvam/voice-agents-sdk/browser, @sarvam/voice-agents-embed, sarvam-conv-ai-sdk.
 * Analytics API: GET /api/analytics/v1/{org_id}/{workspace_id}/{app_id} (X-API-Key header).
 * Pricing (official docs, excl. GST): ₹3.50 / min Pay-As-You-Go (60-sec pulses; covers STT+LLM+TTS).
 * SECURITY: Never expose API keys in browser code; configure agent session server-side only.
 */

export const VoiceAgentSessionConfigSchema = z.object({
  lessonId: z.string().min(1).max(100),
  language: z.string().min(2).max(10),
  sarvamLanguageCode: z.string().min(2).max(12),
  mode: z.enum(["demo_simulator", "live_proxy_configured"]),
  maxDurationSeconds: z.number().int().positive().max(SARVAM_LIMITS.voiceAgentMaxSessionSeconds),
  estimatedMaxCostInr: z.number().nonnegative(),
  systemPersona: z.string().min(1),
  openingQuestion: z.string().min(1),
  analyticsConfigured: booleanOrFalse(),
});

function booleanOrFalse() {
  return z.boolean();
}

export interface VivaTurn {
  role: "tutor" | "learner";
  text: string;
  coachNote?: string;
}

export interface VoiceAgentEnvStatus {
  appConfigured: boolean;
  analyticsConfigured: boolean;
  killSwitchActive: boolean;
}

export function getVoiceAgentEnvStatus(): VoiceAgentEnvStatus {
  const appId = process.env.SARVAM_VOICE_AGENT_APP_ID?.trim() ?? "";
  const orgId = process.env.SARVAM_VOICE_AGENT_ORG_ID?.trim() ?? "";
  const workspaceId = process.env.SARVAM_VOICE_AGENT_WORKSPACE_ID?.trim() ?? "";
  const apiKey =
    process.env.SARVAM_VOICE_AGENT_API_KEY?.trim() ||
    process.env.SARVAM_API_KEY?.trim() ||
    "";
  return {
    appConfigured: Boolean(appId && orgId && workspaceId && apiKey),
    analyticsConfigured: Boolean(appId && orgId && workspaceId && apiKey),
    killSwitchActive: isKillSwitchActive(),
  };
}

export const SAMVAAD_APP_RUNTIME_BASE = "https://apps.sarvam.ai/api/app-runtime";

export const SamvaadSignedUrlResponseSchema = z.object({
  url: z.string().min(1),
  reference_id: z.string().min(1),
});

export interface SamvaadSignedSessionResult {
  ok: boolean;
  mode: "demo" | "live";
  isLive: boolean;
  signedUrl?: string;
  referenceId?: string;
  maxDurationSeconds: number;
  estimatedMaxCostInr: number;
  message: string;
}

export function isSafeSamvaadWssUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "wss:") return false;
    const host = parsed.hostname.toLowerCase();
    return host.endsWith(".sarvam.ai") || host === "sarvam.ai";
  } catch {
    return false;
  }
}

/**
 * Fetches a single-use signed WebSocket URL from Sarvam Voice Agents (Samvaad)
 * strictly on the server using X-API-Key. Permanent API keys NEVER reach the browser.
 */
export async function fetchSamvaadSignedSessionUrl(
  options: {
    userIdentifier?: string;
    version?: number;
    maxDurationSeconds?: number;
    fetchFn?: typeof fetch;
    signal?: AbortSignal;
    apiKeyOverride?: string | null;
    orgIdOverride?: string;
    workspaceIdOverride?: string;
    appIdOverride?: string;
  } = {}
): Promise<SamvaadSignedSessionResult> {
  const maxDurationSeconds = Math.max(
    30,
    Math.min(SARVAM_LIMITS.voiceAgentMaxSessionSeconds, options.maxDurationSeconds ?? 60)
  );
  const estCost = estimateVoiceAgentCostInr(maxDurationSeconds);

  if (isKillSwitchActive()) {
    return {
      ok: false,
      mode: "demo",
      isLive: false,
      maxDurationSeconds,
      estimatedMaxCostInr: estCost,
      message: "Emergency kill switch is active.",
    };
  }

  const orgId = options.orgIdOverride ?? process.env.SARVAM_VOICE_AGENT_ORG_ID?.trim() ?? "";
  const workspaceId =
    options.workspaceIdOverride ?? process.env.SARVAM_VOICE_AGENT_WORKSPACE_ID?.trim() ?? "";
  const appId = options.appIdOverride ?? process.env.SARVAM_VOICE_AGENT_APP_ID?.trim() ?? "";
  const apiKey =
    options.apiKeyOverride !== undefined
      ? options.apiKeyOverride
      : process.env.SARVAM_VOICE_AGENT_API_KEY?.trim() || "";

  if (!orgId || !workspaceId || !appId || !apiKey) {
    return {
      ok: false,
      mode: "demo",
      isLive: false,
      maxDurationSeconds,
      estimatedMaxCostInr: estCost,
      message:
        "Missing server-side Samvaad configuration (ORG_ID, WORKSPACE_ID, APP_ID, or SARVAM_VOICE_AGENT_API_KEY).",
    };
  }

  const versionQuery = options.version ? `&version=${encodeURIComponent(String(options.version))}` : "";
  const endpoint = `${SAMVAAD_APP_RUNTIME_BASE}/orgs/${encodeURIComponent(orgId)}/workspaces/${encodeURIComponent(workspaceId)}/apps/${encodeURIComponent(appId)}/url?interaction_type=call${versionQuery}`;

  const fetchFn = options.fetchFn ?? fetch;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), SARVAM_LIMITS.voiceAgentTimeoutMs);
  const onAbort = () => controller.abort();
  options.signal?.addEventListener("abort", onAbort, { once: true });

  try {
    const res = await fetchFn(endpoint, {
      method: "GET",
      headers: { "X-API-Key": apiKey },
      signal: controller.signal,
    });
    if (!res.ok) {
      return {
        ok: false,
        mode: "demo",
        isLive: false,
        maxDurationSeconds,
        estimatedMaxCostInr: estCost,
        message:
          res.status === 401 || res.status === 403
            ? "Samvaad rejected SARVAM_VOICE_AGENT_API_KEY (ensure a Voice Agents key from /samvaad/deploy/with-code is set server-side)."
            : `Samvaad signed URL request returned HTTP ${res.status}.`,
      };
    }

    const parsed = SamvaadSignedUrlResponseSchema.safeParse(await res.json());
    if (!parsed.success || !isSafeSamvaadWssUrl(parsed.data.url)) {
      return {
        ok: false,
        mode: "demo",
        isLive: false,
        maxDurationSeconds,
        estimatedMaxCostInr: estCost,
        message: "Received an invalid or unsafe WebSocket URL from Samvaad.",
      };
    }

    const anonId = (options.userIdentifier ?? `learner-${Date.now()}`).replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 48);
    const sep = parsed.data.url.includes("?") ? "&" : "?";
    const signedUrl = `${parsed.data.url}${sep}user_identifier=${encodeURIComponent(anonId)}&user_identifier_type=custom&input_sample_rate=16000&output_sample_rate=16000&interaction_type=call`;

    return {
      ok: true,
      mode: "live",
      isLive: true,
      signedUrl,
      referenceId: parsed.data.reference_id,
      maxDurationSeconds,
      estimatedMaxCostInr: estCost,
      message: "Single-use Samvaad voice session ready.",
    };
  } catch {
    return {
      ok: false,
      mode: "demo",
      isLive: false,
      maxDurationSeconds,
      estimatedMaxCostInr: estCost,
      message: "Samvaad signed URL request timed out or failed.",
    };
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener("abort", onAbort);
  }
}

/**
 * Computes exact Samvaad 60-second pulse billing estimate (₹3.50 / pulse PAYG).
 */
export function estimateVoiceAgentCostInr(durationSeconds: number): number {
  const pulses = Math.max(1, Math.ceil(Math.max(1, durationSeconds) / 60));
  return Number((pulses * 3.5).toFixed(2));
}

export function buildVoiceAgentAnalyticsUrl(): string | null {
  const orgId = process.env.SARVAM_VOICE_AGENT_ORG_ID?.trim();
  const workspaceId = process.env.SARVAM_VOICE_AGENT_WORKSPACE_ID?.trim();
  const appId = process.env.SARVAM_VOICE_AGENT_APP_ID?.trim();
  if (!orgId || !workspaceId || !appId) return null;
  return `${SARVAM_ENDPOINTS.voiceAgentsAnalytics}/${encodeURIComponent(orgId)}/${encodeURIComponent(workspaceId)}/${encodeURIComponent(appId)}`;
}

const VIVA_QUESTIONS: Record<string, string[]> = {
  "linux-permissions-01": [
    "In one sentence, what do read (4), write (2), and execute (1) allow on a file?",
    "Why should API keys or private keys normally use chmod 600 instead of chmod 640 or 777?",
    "If a directory has read (r) and write (w) but no execute (x), what happens when you try to cd into it or create a file?",
  ],
  "python-validation-01": [
    "Why is calling eval() on untrusted user input dangerous in Python?",
    "How do you safely parse an age string like ' 25 ' and enforce bounds between 1 and 120?",
    "Why is an allowlist safer than a blocklist for validating user roles or languages?",
  ],
  "phishing-urls-01": [
    "In https://login.mybank.verify-session.example/auth, which domain actually owns the page?",
    "How does the @ symbol trick users inside a URL?",
    "Does seeing https:// and a browser padlock guarantee a website is legitimate?",
  ],
};

export function createVivaSessionBlueprint(
  lessonId: string,
  language: PlatformLanguage,
  maxDurationSeconds: number = 120
) {
  const lesson = LESSONS.find((l) => l.id === lessonId) ?? LESSONS[0]!;
  const env = getVoiceAgentEnvStatus();
  const boundedDuration = Math.max(
    30,
    Math.min(SARVAM_LIMITS.voiceAgentMaxSessionSeconds, maxDurationSeconds)
  );
  const questions = VIVA_QUESTIONS[lesson.id] ?? VIVA_QUESTIONS["linux-permissions-01"]!;

  return {
    lessonId: lesson.id,
    language,
    sarvamLanguageCode: toSarvamLanguageCode(language),
    mode: env.appConfigured && !env.killSwitchActive ? "live_proxy_configured" : "demo_simulator",
    maxDurationSeconds: boundedDuration,
    estimatedMaxCostInr: estimateVoiceAgentCostInr(boundedDuration),
    systemPersona: `You are SkillSathi Viva Tutor for "${lesson.title.en}". Respond concisely in ${language} (${toSarvamLanguageCode(language)}), ask one conceptual question at a time, never execute learner code, and coach misconceptions fairly including code-mixed answers.`,
    openingQuestion: questions[0]!,
    analyticsConfigured: env.analyticsConfigured,
  };
}

/**
 * Deterministic offline Viva turn responder for demo visitors (zero API cost,
 * honestly labeled as Demo Viva Simulator — never pretends to be live Samvaad!).
 */
export function respondVivaTurnDemo(
  lessonId: string,
  learnerText: string,
  turnIndex: number
): {
  reply: string;
  coachNote: string;
  done: boolean;
  mode: "demo";
  isLive: false;
} {
  const lower = learnerText.toLowerCase();
  const questions = VIVA_QUESTIONS[lessonId] ?? VIVA_QUESTIONS["linux-permissions-01"]!;
  let coachNote = "Good effort — try connecting the concept to a concrete example.";

  if (lessonId === "linux-permissions-01") {
    if (lower.includes("777") && !lower.includes("avoid") && !lower.includes("danger") && !lower.includes("not")) {
      coachNote = "Misconception spotted: 777 gives everyone rwx access. Prefer 600 for secrets or 640 for non-secret team configs.";
    } else if (lower.includes("600") || lower.includes("least privilege") || (lower.includes("execute") && lower.includes("cd"))) {
      coachNote = "Strong point! You highlighted least-privilege / execute traversal accurately.";
    }
  } else if (lessonId === "python-validation-01") {
    if (lower.includes("eval") && (lower.includes("danger") || lower.includes("execute") || lower.includes("never") || lower.includes("not"))) {
      coachNote = "Accurate! Untrusted eval() enables arbitrary code execution; use int() or json.loads().";
    } else if (lower.includes("allowlist") || lower.includes("valueerror") || lower.includes("range")) {
      coachNote = "Good security mindset — explicit parsing, bounds, and allowlists stop malformed inputs.";
    }
  } else if (lessonId === "phishing-urls-01") {
    if (lower.includes("verify-session") || lower.includes("@") || lower.includes("padlock") || lower.includes("encrypt")) {
      coachNote = "Sharp check! HTTPS only encrypts transit; always inspect the registrable domain before the first slash.";
    }
  }

  const nextIdx = turnIndex + 1;
  if (nextIdx >= questions.length) {
    return {
      reply:
        "Viva practice round complete! Head to the Quiz tab to lock in your deterministic mastery score and spaced review schedule.",
      coachNote,
      done: true,
      mode: "demo",
      isLive: false,
    };
  }

  return {
    reply: questions[nextIdx]!,
    coachNote,
    done: false,
    mode: "demo",
    isLive: false,
  };
}
