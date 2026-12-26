import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  createDemoSessionToken,
  DEMO_COOKIE_NAME,
  isAuthorizedDemoRequest,
  isKillSwitchActive,
  timingSafeMatch,
  verifyDemoSessionToken,
} from "@/lib/sarvam/demo-auth";
import {
  checkLoginRateLimit,
  getGlobalLiveBudgetStatus,
  resetRateLimiterForTests,
  tryConsumeGlobalLiveCall,
} from "@/lib/sarvam/rate-limit";

const ORIGINAL_ENV = { ...process.env };

afterEach(() => {
  process.env = { ...ORIGINAL_ENV };
});

describe("demo-auth and persistent credit protection", () => {
  it("uses timing-safe comparison and rejects mismatched lengths or wrong codes", () => {
    expect(timingSafeMatch("secret-code-1", "secret-code-1")).toBe(true);
    expect(timingSafeMatch("secret-code-1", "secret-code-2")).toBe(false);
    expect(timingSafeMatch("short", "much-longer-code")).toBe(false);
  });

  it("signs, verifies, rejects tampered, and expires demo session tokens", () => {
    process.env.DEMO_SESSION_SECRET = "test-session-secret-key-12345";
    const now = 1_700_000_000;
    const token = createDemoSessionToken(now);

    expect(verifyDemoSessionToken(token, now + 10)).toBe(true);
    expect(verifyDemoSessionToken(`${token}x`, now + 10)).toBe(false);
    expect(verifyDemoSessionToken(token, now + 4 * 60 * 60 + 1)).toBe(false);
  });

  it("authorizes valid HttpOnly cookie or header and denies when unset or invalid", () => {
    process.env.DEMO_ACCESS_CODE = "hackathon-2026";
    process.env.DEMO_SESSION_SECRET = "test-session-secret-key-12345";
    const now = 1_700_000_000;
    const token = createDemoSessionToken(now);

    const cookieReq = new Request("http://localhost/api/evaluate", {
      headers: { cookie: `${DEMO_COOKIE_NAME}=${encodeURIComponent(token)}` },
    });
    expect(isAuthorizedDemoRequest(cookieReq, now + 10)).toBe(true);

    const headerReq = new Request("http://localhost/api/stt", {
      headers: { "x-demo-access-code": "hackathon-2026" },
    });
    expect(isAuthorizedDemoRequest(headerReq, now + 10)).toBe(true);

    const badReq = new Request("http://localhost/api/stt", {
      headers: { "x-demo-access-code": "wrong-code" },
    });
    expect(isAuthorizedDemoRequest(badReq, now + 10)).toBe(false);

    delete process.env.DEMO_ACCESS_CODE;
    expect(isAuthorizedDemoRequest(headerReq, now + 10)).toBe(false);

    // Weak access code (<12 chars) is rejected
    process.env.DEMO_ACCESS_CODE = "short123";
    expect(isAuthorizedDemoRequest(headerReq, now + 10)).toBe(false);
  });

  it("enforces strict 5-attempts-per-15-min login rate limit", () => {
    resetRateLimiterForTests();
    for (let i = 0; i < 5; i += 1) {
      expect(checkLoginRateLimit("ip:1.2.3.4", 1000 + i).allowed).toBe(true);
    }
    const blocked = checkLoginRateLimit("ip:1.2.3.4", 2000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
  });

  it("detects emergency kill switch, persists global budget, and fails closed on corrupted storage", () => {
    process.env.SARVAM_KILL_SWITCH = "true";
    expect(isKillSwitchActive()).toBe(true);

    const tmpFile = path.join(os.tmpdir(), `skillsathi-usage-${Date.now()}.json`);
    try {
      process.env.SARVAM_USAGE_FILE = tmpFile;
      process.env.SARVAM_MAX_GLOBAL_LIVE_CALLS = "2";

      expect(getGlobalLiveBudgetStatus()).toEqual({
        used: 0,
        limit: 2,
        remaining: 2,
        storageHealthy: true,
      });
      expect(tryConsumeGlobalLiveCall()).toBe(true);
      expect(tryConsumeGlobalLiveCall()).toBe(true);
      expect(tryConsumeGlobalLiveCall()).toBe(false);
      expect(getGlobalLiveBudgetStatus()).toEqual({
        used: 2,
        limit: 2,
        remaining: 0,
        storageHealthy: true,
      });

      // Corrupt the usage file -> MUST fail closed
      fs.writeFileSync(tmpFile, "{corrupt-json", "utf8");
      const corruptStatus = getGlobalLiveBudgetStatus();
      expect(corruptStatus.storageHealthy).toBe(false);
      expect(corruptStatus.remaining).toBe(0);
      expect(tryConsumeGlobalLiveCall()).toBe(false);
    } finally {
      if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
    }
  });
});
