import crypto from "node:crypto";

export const DEMO_COOKIE_NAME = "skillsathi_demo_session";
const SESSION_TTL_SECONDS = 4 * 60 * 60; // 4 hours

let fallbackProcessSecret: string | null = null;

function getSessionSecret(): string {
  const configured = process.env.DEMO_SESSION_SECRET?.trim();
  if (configured && configured.length >= 16) {
    return configured;
  }
  if (!fallbackProcessSecret) {
    fallbackProcessSecret = crypto.randomBytes(32).toString("hex");
  }
  return fallbackProcessSecret;
}

export function getDemoAccessCode(): string | null {
  const code = process.env.DEMO_ACCESS_CODE?.trim() ?? "";
  // Enforce minimum 12-character entropy for protected live demo access
  return code.length >= 12 ? code : null;
}

export function isKillSwitchActive(): boolean {
  return process.env.SARVAM_KILL_SWITCH === "true";
}

export function timingSafeMatch(input: string, expected: string): boolean {
  const a = Buffer.from(input, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) {
    // Compare against dummy buffer to avoid fast-fail timing leak on length
    crypto.timingSafeEqual(a, a);
    return false;
  }
  return crypto.timingSafeEqual(a, b);
}

export function createDemoSessionToken(
  nowSec: number = Math.floor(Date.now() / 1000)
): string {
  const exp = nowSec + SESSION_TTL_SECONDS;
  const nonce = crypto.randomBytes(8).toString("hex");
  const payload = `${exp}.${nonce}`;
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(payload)
    .digest("hex");
  return `${payload}.${sig}`;
}

export function verifyDemoSessionToken(
  token: string,
  nowSec: number = Math.floor(Date.now() / 1000)
): boolean {
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [expStr, nonce, providedSig] = parts;
  if (!expStr || !nonce || !providedSig) return false;
  const exp = Number(expStr);
  if (!Number.isInteger(exp) || exp <= nowSec) return false;

  const payload = `${expStr}.${nonce}`;
  const expectedSig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(payload)
    .digest("hex");

  return timingSafeMatch(providedSig, expectedSig);
}

function readCookieValue(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null;
  const pairs = cookieHeader.split(";");
  for (const pair of pairs) {
    const idx = pair.indexOf("=");
    if (idx <= 0) continue;
    const key = pair.slice(0, idx).trim();
    if (key === name) {
      return decodeURIComponent(pair.slice(idx + 1).trim());
    }
  }
  return null;
}

/**
 * Server-side check confirming whether a request belongs to an authorized live-demo user.
 * Accepts either a valid signed HttpOnly cookie OR an exact `x-demo-access-code` header.
 * Never returns true when `DEMO_ACCESS_CODE` is unset.
 */
export function isAuthorizedDemoRequest(
  request: Request,
  nowSec: number = Math.floor(Date.now() / 1000)
): boolean {
  const configuredCode = getDemoAccessCode();
  if (!configuredCode) {
    return false;
  }

  const headerCode = request.headers.get("x-demo-access-code")?.trim();
  if (headerCode && timingSafeMatch(headerCode, configuredCode)) {
    return true;
  }

  const cookieToken = readCookieValue(
    request.headers.get("cookie"),
    DEMO_COOKIE_NAME
  );
  if (cookieToken && verifyDemoSessionToken(cookieToken, nowSec)) {
    return true;
  }

  return false;
}

export function buildDemoSessionCookieHeader(token: string): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${DEMO_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${SESSION_TTL_SECONDS}${secure}`;
}

export function buildClearDemoSessionCookieHeader(): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${DEMO_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${secure}`;
}
