import { afterEach, describe, expect, it } from "vitest";
import { POST as demoAuthPost, DELETE as demoAuthDelete } from "@/app/api/demo-auth/route";
import { POST as evaluatePost } from "@/app/api/evaluate/route";
import { GET as healthGet } from "@/app/api/health/route";
import { POST as sttPost } from "@/app/api/stt/route";
import { POST as ttsPost } from "@/app/api/tts/route";

const ORIGINAL_ENV = { ...process.env };

afterEach(() => {
  process.env = { ...ORIGINAL_ENV };
});

describe("API route handlers", () => {
  it("GET /api/health returns demo/configured status without exposing secrets", async () => {
    const res = await healthGet();
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      ok: boolean;
      isLive: boolean;
      sarvam: { models: { tts: string } };
    };
    expect(body.ok).toBe(true);
    expect(body.isLive).toBe(false);
    expect(body.sarvam.models.tts).toBe("sarvam-latest-tts");
    const serialized = JSON.stringify(body);
    expect(serialized).not.toMatch(/bulbul:v4|0\.1\.54|simran|ishita|kavitha|shubh|roopa/i);
  });

  it("POST /api/evaluate validates input and returns demo feedback", async () => {
    const badReq = new Request("http://localhost/api/evaluate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lessonId: "linux-permissions-01", language: "en", explanation: "" }),
    });
    const badRes = await evaluatePost(badReq);
    expect(badRes.status).toBe(400);

    const missingLessonReq = new Request("http://localhost/api/evaluate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        lessonId: "does-not-exist",
        language: "en",
        explanation: "test",
      }),
    });
    const missingRes = await evaluatePost(missingLessonReq);
    expect(missingRes.status).toBe(404);

    const validReq = new Request("http://localhost/api/evaluate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        lessonId: "python-validation-01",
        language: "te",
        explanation: "int ValueError allowlist eval vaddu json.loads",
      }),
    });
    const validRes = await evaluatePost(validReq);
    expect(validRes.status).toBe(200);
    const validBody = (await validRes.json()) as { ok: boolean; mode: string; score: number };
    expect(validBody.ok).toBe(true);
    expect(validBody.mode).toBe("demo");
    expect(validBody.score).toBe(100);
  });

  it("POST /api/stt never fabricates transcripts and validates input", async () => {
    const badReq = new Request("http://localhost/api/stt", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ language: "xx" }),
    });
    const badRes = await sttPost(badReq);
    expect(badRes.status).toBe(400);

    const demoReq = new Request("http://localhost/api/stt", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ language: "hi", hasAudio: true }),
    });
    const demoRes = await sttPost(demoReq);
    expect(demoRes.status).toBe(501);
    const demoBody = (await demoRes.json()) as { transcript: null; isLive: boolean };
    expect(demoBody.transcript).toBeNull();
    expect(demoBody.isLive).toBe(false);
  });

  it("POST /api/stt accepts multipart browser audio formats and rejects empty files cleanly", async () => {
    const webmForm = new FormData();
    webmForm.append("language", "en");
    webmForm.append("durationSeconds", "3");
    webmForm.append(
      "file",
      new File([new Uint8Array([0x1a, 0x45, 0xdf, 0xa3])], "teachback.webm", {
        type: "audio/webm;codecs=opus",
      })
    );
    const webmRes = await sttPost(
      new Request("http://localhost/api/stt", { method: "POST", body: webmForm })
    );
    expect(webmRes.status).toBe(501);
    const webmBody = (await webmRes.json()) as {
      ok: boolean;
      transcript: null;
      message: string;
    };
    expect(webmBody.ok).toBe(false);
    expect(webmBody.transcript).toBeNull();
    expect(webmBody.message).toContain("never fabricates");

    const wavForm = new FormData();
    wavForm.append("language", "hi");
    wavForm.append("durationSeconds", "4");
    wavForm.append(
      "file",
      new File([new Uint8Array([0x52, 0x49, 0x46, 0x46])], "teachback.wav", {
        type: "audio/wav",
      })
    );
    const wavRes = await sttPost(
      new Request("http://localhost/api/stt", { method: "POST", body: wavForm })
    );
    expect(wavRes.status).toBe(501);

    const emptyForm = new FormData();
    emptyForm.append("language", "en");
    emptyForm.append("durationSeconds", "1");
    emptyForm.append(
      "file",
      new File([new Uint8Array(0)], "teachback.wav", { type: "audio/wav" })
    );
    const emptyRes = await sttPost(
      new Request("http://localhost/api/stt", { method: "POST", body: emptyForm })
    );
    const emptyBody = (await emptyRes.json()) as { ok: boolean; message: string };
    expect(emptyBody.ok).toBe(false);
    expect(emptyBody.message).toContain("empty");
  });

  it("POST /api/tts validates 500-char text length and returns demo status", async () => {
    const tooLongReq = new Request("http://localhost/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ language: "en", text: "a".repeat(501) }),
    });
    const badRes = await ttsPost(tooLongReq);
    expect(badRes.status).toBe(400);

    const okReq = new Request("http://localhost/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ language: "en", text: "Linux permissions summary." }),
    });
    const okRes = await ttsPost(okReq);
    expect(okRes.status).toBe(200);
    const okBody = (await okRes.json()) as { ok: boolean; isLive: boolean; audioBase64: null };
    expect(okBody.ok).toBe(true);
    expect(okBody.isLive).toBe(false);
    expect(okBody.audioBase64).toBeNull();
  });

  it("blocks direct unauthorized live API bypass and honors emergency kill switch", async () => {
    process.env.SARVAM_API_KEY = "dummy-test-key";
    process.env.SARVAM_LIVE_ENABLED = "true";
    process.env.DEMO_ACCESS_CODE = "demo-secret-123";
    process.env.SARVAM_KILL_SWITCH = "false";

    // Unauthorized direct STT call returns 403
    const unauthStt = await sttPost(
      new Request("http://localhost/api/stt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language: "en", hasAudio: true }),
      })
    );
    expect(unauthStt.status).toBe(403);

    // Unauthorized direct TTS/Evaluate with requireLive returns 403
    const unauthTts = await ttsPost(
      new Request("http://localhost/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language: "en", text: "Hello", requireLive: true }),
      })
    );
    expect(unauthTts.status).toBe(403);

    const unauthEval = await evaluatePost(
      new Request("http://localhost/api/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lessonId: "linux-permissions-01",
          language: "en",
          explanation: "rwx for owner group others chmod 640",
          requireLive: true,
        }),
      })
    );
    expect(unauthEval.status).toBe(403);

    // Demo-auth login issues HttpOnly cookie on valid code and rejects bad code
    const badLogin = await demoAuthPost(
      new Request("http://localhost/api/demo-auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accessCode: "wrong" }),
      })
    );
    expect(badLogin.status).toBe(401);

    const okLogin = await demoAuthPost(
      new Request("http://localhost/api/demo-auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accessCode: "demo-secret-123" }),
      })
    );
    expect(okLogin.status).toBe(200);
    expect(okLogin.headers.get("Set-Cookie")).toContain("HttpOnly");

    const signOut = await demoAuthDelete();
    expect(signOut.status).toBe(200);

    // Kill switch blocks authorized live calls with 503
    process.env.SARVAM_KILL_SWITCH = "true";
    const killedTts = await ttsPost(
      new Request("http://localhost/api/tts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-demo-access-code": "demo-secret-123",
        },
        body: JSON.stringify({ language: "en", text: "Hello", requireLive: true }),
      })
    );
    expect(killedTts.status).toBe(503);
  });
});
