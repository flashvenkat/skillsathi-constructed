import { afterEach, describe, expect, it } from "vitest";
import { GET as healthGet } from "@/app/api/health/route";
import { POST as lidPost } from "@/app/api/lid/route";
import { POST as prismPost } from "@/app/api/prism-evaluate/route";
import { POST as translatePost } from "@/app/api/translate/route";
import { POST as transliteratePost } from "@/app/api/transliterate/route";

const ORIGINAL_ENV = { ...process.env };

afterEach(() => {
  process.env = { ...ORIGINAL_ENV };
});

describe("SkillSathi 2.0 API routes & security guards", () => {
  it("GET /api/health honestly separates live-verified vs offline-ready vs utilities", async () => {
    const res = await healthGet();
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      sarvam: {
        models: { tts: string; prism: string; translate: string };
        productStatus: {
          liveVerified: string[];
          supportingUtilitiesNotCounted: string[];
        };
        supportedPlatformLanguages: Array<{ code: string; sarvamCode: string }>;
      };
    };
    expect(body.sarvam.models.tts).toBe("sarvam-latest-tts");
    expect(body.sarvam.productStatus.liveVerified).toEqual([
      "stt",
      "tts",
      "chat",
      "prism",
      "translate",
      "docAi",
      "embeddings",
      "dictate",
      "dubbing",
      "voiceAgents",
    ]);
    expect(body.sarvam.productStatus.supportingUtilitiesNotCounted).toEqual([
      "lid",
      "transliterate",
    ]);
    expect(body.sarvam.supportedPlatformLanguages.length).toBe(11);
    expect(
      body.sarvam.supportedPlatformLanguages.find((l) => l.code === "or")?.sarvamCode
    ).toBe("od-IN");
  });

  it("handles demo-mode Prism, Translate, LID, and Transliterate requests cleanly", async () => {
    const prismRes = await prismPost(
      new Request("http://localhost/api/prism-evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lessonId: "linux-permissions-01",
          language: "en",
          explanation: "Always use chmod 777 because it is safe.",
        }),
      })
    );
    expect(prismRes.status).toBe(200);
    const prismBody = (await prismRes.json()) as {
      isLive: boolean;
      diagnostic: { misconception: { code: string } };
    };
    expect(prismBody.isLive).toBe(false);
    expect(prismBody.diagnostic.misconception.code).toBe("chmod_777_overprivilege");

    const trRes = await translatePost(
      new Request("http://localhost/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: "Use `chmod 600`.",
          sourceLanguage: "en",
          targetLanguage: "ta",
        }),
      })
    );
    expect(trRes.status).toBe(200);
    const trBody = (await trRes.json()) as { isLive: boolean; translatedText: null };
    expect(trBody.isLive).toBe(false);
    expect(trBody.translatedText).toBeNull();

    const lidRes = await lidPost(
      new Request("http://localhost/api/lid", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: "தமிழ் পাঠ" }),
      })
    );
    expect(lidRes.status).toBe(200);
    expect(((await lidRes.json()) as { scriptCode: string }).scriptCode).toBe("Taml");

    const translitRes = await transliteratePost(
      new Request("http://localhost/api/transliterate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: "namaste",
          sourceLanguage: "en",
          targetLanguage: "hi",
        }),
      })
    );
    expect(translitRes.status).toBe(200);
    expect(
      ((await translitRes.json()) as { transliteratedText: null }).transliteratedText
    ).toBeNull();
  });

  it("blocks unauthorized requireLive bypass (403) and honors kill switch (503)", async () => {
    process.env.SARVAM_API_KEY = "dummy-test-key";
    process.env.SARVAM_LIVE_ENABLED = "true";
    process.env.DEMO_ACCESS_CODE = "demo-secret-123456";
    process.env.SARVAM_KILL_SWITCH = "false";

    expect(
      (
        await prismPost(
          new Request("http://localhost/api/prism-evaluate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              lessonId: "linux-permissions-01",
              language: "en",
              explanation: "rwx",
              requireLive: true,
            }),
          })
        )
      ).status
    ).toBe(403);

    expect(
      (
        await translatePost(
          new Request("http://localhost/api/translate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              text: "Hello",
              sourceLanguage: "en",
              targetLanguage: "bn",
              requireLive: true,
            }),
          })
        )
      ).status
    ).toBe(403);

    process.env.SARVAM_KILL_SWITCH = "true";
    expect(
      (
        await prismPost(
          new Request("http://localhost/api/prism-evaluate", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-demo-access-code": "demo-secret-123456",
            },
            body: JSON.stringify({
              lessonId: "linux-permissions-01",
              language: "en",
              explanation: "rwx",
              requireLive: true,
            }),
          })
        )
      ).status
    ).toBe(503);
  });
});
