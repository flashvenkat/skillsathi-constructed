import { NextResponse } from "next/server";
import { z } from "zod";
import { getSarvamConfigStatus } from "@/lib/sarvam/config";
import {
  buildClearDemoSessionCookieHeader,
  buildDemoSessionCookieHeader,
  createDemoSessionToken,
  getDemoAccessCode,
  isAuthorizedDemoRequest,
  isKillSwitchActive,
  timingSafeMatch,
} from "@/lib/sarvam/demo-auth";
import {
  checkLoginRateLimit,
  extractSessionKey,
  getGlobalLiveBudgetStatus,
} from "@/lib/sarvam/rate-limit";

const LoginSchema = z.object({
  accessCode: z.string().trim().min(1).max(128),
});

export async function GET(request: Request) {
  const sarvam = getSarvamConfigStatus();
  const killSwitchActive = isKillSwitchActive();
  const demoAuthConfigured = Boolean(getDemoAccessCode());
  const authorized = isAuthorizedDemoRequest(request);
  const liveBudget = getGlobalLiveBudgetStatus();

  return NextResponse.json({
    ok: true,
    authorized,
    demoAuthConfigured,
    killSwitchActive,
    liveAvailable:
      sarvam.liveReady &&
      !killSwitchActive &&
      liveBudget.storageHealthy &&
      liveBudget.remaining > 0,
    liveBudget,
  });
}

export async function POST(request: Request) {
  const sessionKey = extractSessionKey(request);
  const loginGate = checkLoginRateLimit(sessionKey);
  if (!loginGate.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many authentication attempts. Please wait 15 minutes." },
      {
        status: 429,
        headers: {
          "Retry-After": String(loginGate.retryAfterSeconds ?? 900),
        },
      }
    );
  }

  try {
    const expected = getDemoAccessCode();
    if (!expected) {
      return NextResponse.json(
        {
          ok: false,
          error: "Protected live demo access is not configured on this server.",
        },
        { status: 503 }
      );
    }

    const body: unknown = await request.json();
    const parsed = LoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: "Please enter a valid access code." },
        { status: 400 }
      );
    }

    if (!timingSafeMatch(parsed.data.accessCode, expected)) {
      return NextResponse.json(
        { ok: false, error: "Invalid demonstration access code." },
        { status: 401 }
      );
    }

    const token = createDemoSessionToken();
    const response = NextResponse.json({
      ok: true,
      authorized: true,
      liveBudget: getGlobalLiveBudgetStatus(),
    });
    response.headers.set("Set-Cookie", buildDemoSessionCookieHeader(token));
    return response;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Malformed JSON request body." },
      { status: 400 }
    );
  }
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true, authorized: false });
  response.headers.set("Set-Cookie", buildClearDemoSessionCookieHeader());
  return response;
}
