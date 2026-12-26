import fs from "node:fs";
import path from "node:path";

/**
 * Best-effort in-memory rate limiting + persistent local-file global live-call budget.
 * Note: File-backed counters persist across Node.js restarts on the same container disk;
 * for multi-instance or redeploy-proof hard quotas, use Redis or an API gateway.
 */

export type RouteKind =
  | "stt"
  | "dictate"
  | "tts"
  | "evaluate"
  | "prism"
  | "translate"
  | "lid"
  | "transliterate"
  | "doc_ai"
  | "embeddings"
  | "voice_agent"
  | "dubbing";

export interface UsageCounters {
  sttRequests: number;
  ttsRequests: number;
  evaluateRequests: number;
  demoFallbacks: number;
  rateLimited: number;
  duplicateBlocked: number;
  authErrors: number;
  quotaErrors: number;
}

interface SessionWindow {
  timestamps: number[];
  totalUsed: number;
}

const WINDOW_MS = 60_000; // 1 minute sliding window
const MAX_REQUESTS_PER_WINDOW = 12;
const MAX_SESSION_BUDGET = 40;
const DEFAULT_GLOBAL_LIVE_CAP = 50;

const sessions = new Map<string, SessionWindow>();
const inFlightKeys = new Set<string>();

const counters: UsageCounters = {
  sttRequests: 0,
  ttsRequests: 0,
  evaluateRequests: 0,
  demoFallbacks: 0,
  rateLimited: 0,
  duplicateBlocked: 0,
  authErrors: 0,
  quotaErrors: 0,
};

function getUsageFilePath(): string {
  const custom = process.env.SARVAM_USAGE_FILE?.trim();
  if (custom) return custom;
  return path.resolve(process.cwd(), ".skillsathi-live-usage.json");
}

export function getGlobalLiveLimit(): number {
  const raw = process.env.SARVAM_MAX_GLOBAL_LIVE_CALLS?.trim();
  if (!raw) return DEFAULT_GLOBAL_LIVE_CAP;
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed >= 0 ? parsed : DEFAULT_GLOBAL_LIVE_CAP;
}

export function readPersistedGlobalLiveCalls(): number | null {
  try {
    const file = getUsageFilePath();
    if (!fs.existsSync(file)) return 0;
    const raw = JSON.parse(fs.readFileSync(file, "utf8")) as {
      globalLiveCalls?: unknown;
    };
    if (
      typeof raw.globalLiveCalls === "number" &&
      Number.isInteger(raw.globalLiveCalls) &&
      raw.globalLiveCalls >= 0
    ) {
      return raw.globalLiveCalls;
    }
    return null; // Corrupted file -> fail closed
  } catch {
    return null; // Unreadable file -> fail closed
  }
}

function writePersistedGlobalLiveCalls(count: number): boolean {
  try {
    const file = getUsageFilePath();
    const tmpFile = `${file}.tmp`;
    fs.writeFileSync(
      tmpFile,
      JSON.stringify({
        globalLiveCalls: count,
        updatedAt: new Date().toISOString(),
      }),
      "utf8"
    );
    fs.renameSync(tmpFile, file);
    return true;
  } catch {
    return false; // Unwritable storage -> fail closed
  }
}

export interface GlobalLiveBudgetStatus {
  used: number;
  limit: number;
  remaining: number;
  storageHealthy: boolean;
}

export function getGlobalLiveBudgetStatus(): GlobalLiveBudgetStatus {
  const limit = getGlobalLiveLimit();
  const used = readPersistedGlobalLiveCalls();
  if (used === null) {
    return {
      used: limit,
      limit,
      remaining: 0,
      storageHealthy: false,
    };
  }
  return {
    used,
    limit,
    remaining: Math.max(0, limit - used),
    storageHealthy: true,
  };
}

/**
 * Synchronous atomic read-check-write inside Node's single-threaded event loop
 * to prevent concurrent double-reservation races. Fails closed on any I/O or parse error.
 */
export function tryConsumeGlobalLiveCall(): boolean {
  const status = getGlobalLiveBudgetStatus();
  if (!status.storageHealthy || status.used >= status.limit) {
    counters.quotaErrors += 1;
    return false;
  }
  const written = writePersistedGlobalLiveCalls(status.used + 1);
  if (!written) {
    counters.quotaErrors += 1;
    return false;
  }
  return true;
}

export interface RateLimitCheckResult {
  allowed: boolean;
  reason?: "rate_limited" | "session_budget_exceeded" | "duplicate_in_flight";
  retryAfterSeconds?: number;
}

export function extractSessionKey(request: Request): string {
  const headerId = request.headers.get("x-skillsathi-session")?.trim();
  if (headerId && headerId.length <= 64) {
    return `sess:${headerId}`;
  }
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded ? `ip:${forwarded}` : "default-local";
}

export function checkAndAcquireRequestSlot(
  sessionKey: string,
  route: RouteKind,
  dedupeKey: string,
  nowMs: number = Date.now()
): RateLimitCheckResult {
  const fullDedupe = `${sessionKey}:${route}:${dedupeKey}`;
  if (inFlightKeys.has(fullDedupe)) {
    counters.duplicateBlocked += 1;
    return { allowed: false, reason: "duplicate_in_flight" };
  }

  const existing = sessions.get(sessionKey) ?? { timestamps: [], totalUsed: 0 };
  const recent = existing.timestamps.filter((t) => nowMs - t < WINDOW_MS);

  if (existing.totalUsed >= MAX_SESSION_BUDGET) {
    counters.rateLimited += 1;
    return { allowed: false, reason: "session_budget_exceeded" };
  }

  if (recent.length >= MAX_REQUESTS_PER_WINDOW) {
    counters.rateLimited += 1;
    const oldest = recent[0] ?? nowMs;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((WINDOW_MS - (nowMs - oldest)) / 1000)
    );
    return {
      allowed: false,
      reason: "rate_limited",
      retryAfterSeconds,
    };
  }

  recent.push(nowMs);
  sessions.set(sessionKey, {
    timestamps: recent,
    totalUsed: existing.totalUsed + 1,
  });

  inFlightKeys.add(fullDedupe);
  if (route === "stt") counters.sttRequests += 1;
  if (route === "tts") counters.ttsRequests += 1;
  if (route === "evaluate" || route === "prism") counters.evaluateRequests += 1;

  return { allowed: true };
}

export function releaseRequestSlot(
  sessionKey: string,
  route: RouteKind,
  dedupeKey: string
): void {
  inFlightKeys.delete(`${sessionKey}:${route}:${dedupeKey}`);
}

export function recordProviderOutcome(
  outcome: "demo_fallback" | "auth_error" | "quota_exhausted"
): void {
  if (outcome === "demo_fallback") counters.demoFallbacks += 1;
  if (outcome === "auth_error") counters.authErrors += 1;
  if (outcome === "quota_exhausted") counters.quotaErrors += 1;
}

export function getUsageCounters(): UsageCounters {
  return { ...counters };
}

const LOGIN_WINDOW_MS = 15 * 60_000; // 15 minutes
const MAX_LOGIN_ATTEMPTS_PER_WINDOW = 5;
const loginAttempts = new Map<string, number[]>();

export function checkLoginRateLimit(
  sessionKey: string,
  nowMs: number = Date.now()
): { allowed: boolean; retryAfterSeconds?: number } {
  const existing = loginAttempts.get(sessionKey) ?? [];
  const recent = existing.filter((t) => nowMs - t < LOGIN_WINDOW_MS);
  if (recent.length >= MAX_LOGIN_ATTEMPTS_PER_WINDOW) {
    const oldest = recent[0] ?? nowMs;
    return {
      allowed: false,
      retryAfterSeconds: Math.max(
        1,
        Math.ceil((LOGIN_WINDOW_MS - (nowMs - oldest)) / 1000)
      ),
    };
  }
  recent.push(nowMs);
  loginAttempts.set(sessionKey, recent);
  return { allowed: true };
}

export function resetRateLimiterForTests(): void {
  sessions.clear();
  inFlightKeys.clear();
  loginAttempts.clear();
  counters.sttRequests = 0;
  counters.ttsRequests = 0;
  counters.evaluateRequests = 0;
  counters.demoFallbacks = 0;
  counters.rateLimited = 0;
  counters.duplicateBlocked = 0;
  counters.authErrors = 0;
  counters.quotaErrors = 0;
}
