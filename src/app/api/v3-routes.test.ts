import { afterEach, describe, expect, it } from "vitest";
import { POST as dictatePost } from "@/app/api/dictate/route";
import { POST as dubbingPost } from "@/app/api/dubbing/route";
import { GET as healthGet } from "@/app/api/health/route";
import { GET as docJobGet } from "@/app/api/notes/doc-job/route";
import { POST as voiceAgentPost } from "@/app/api/voice-agent/route";

const ORIGINAL_ENV = { ...process.env };

afterEach(() => {
  process.env = { ...ORIGINAL_ENV };
});

describe("SkillSathi 3.0 API routes & security guards", () => {
  it("reports 10/10 live-verified + 2 supporting utilities honestly on /api/health", async () => {
    const res = await healthGet();
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      sarvam: {
        models: { tts: string; dictate: string };
        productStatus: {
          liveVerified: string[];
          offlineReadyPendingLive: string[];
          supportingUtilitiesNotCounted: string[];
        };
      };
    };
    expect(body.sarvam.models.tts).toBe("sarvam-latest-tts");
    expect(body.sarvam.models.dictate).toBe("dictate-v1");
    expect(body.sarvam.productStatus.liveVerified.length).toBe(10);
    expect(body.sarvam.productStatus.offlineReadyPendingLive).toEqual([]);
    expect(body.sarvam.productStatus.supportingUtilitiesNotCounted).toEqual([
      "lid",
      "transliterate",
    ]);
  });

  it("formats typed Dictate demo notes cleanly and blocks unauthorized live bypass", async () => {
    const okRes = await dictatePost(
      new Request("http://localhost/api/dictate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: "Um chmod 600 secures keys.", language: "en" }),
      })
    );
    expect(okRes.status).toBe(200);
    const okJson = (await okRes.json()) as { cleanedText: string; isLive: boolean };
    expect(okJson.isLive).toBe(false);
    expect(okJson.cleanedText).toContain("chmod 600");

    const fd = new FormData();
    fd.append("requireLive", "true");
    fd.append("durationSeconds", "5");
    fd.append("file", new Blob([new Uint8Array([1, 2, 3])], { type: "audio/wav" }), "test.wav");
    const blocked = await dictatePost(
      new Request("http://localhost/api/dictate", { method: "POST", body: fd })
    );
    expect(blocked.status).toBe(403);
  });

  it("blocks unauthorized live Voice Agents, Dubbing, and Document AI job polling", async () => {
    const vivaBlocked = await voiceAgentPost(
      new Request("http://localhost/api/voice-agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "start",
          lessonId: "linux-permissions-01",
          language: "en",
          requireLive: true,
        }),
      })
    );
    expect(vivaBlocked.status).toBe(403);

    const signedBlocked = await voiceAgentPost(
      new Request("http://localhost/api/voice-agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "signed-session", maxDurationSeconds: 60 }),
      })
    );
    expect(signedBlocked.status).toBe(403);

    const dubBlocked = await dubbingPost(
      new Request("http://localhost/api/dubbing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobName: "demo",
          sourceLanguage: "en-IN",
          targetLanguages: ["hi-IN"],
          durationSeconds: 30,
          requireLive: true,
        }),
      })
    );
    expect(dubBlocked.status).toBe(403);

    const dubDemo = await dubbingPost(
      new Request("http://localhost/api/dubbing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobName: "demo",
          sourceLanguage: "en-IN",
          targetLanguages: ["hi-IN", "ta-IN"],
          durationSeconds: 60,
        }),
      })
    );
    expect(dubDemo.status).toBe(200);
    const dubBody = (await dubDemo.json()) as {
      estimatedCostInr: number;
      requestPayload: { editor_flow: boolean };
    };
    expect(dubBody.estimatedCostInr).toBe(80);
    expect(dubBody.requestPayload.editor_flow).toBe(false);

    const docBadId = await docJobGet(new Request("http://localhost/api/notes/doc-job?jobId=bad!"));
    expect(docBadId.status).toBe(400);

    const docBlocked = await docJobGet(
      new Request("http://localhost/api/notes/doc-job?jobId=01a2acf1-5a4f-73b3-a5f4-63320e5fa435")
    );
    expect(docBlocked.status).toBe(403);

    process.env.SARVAM_KILL_SWITCH = "true";
    const docKilled = await docJobGet(
      new Request("http://localhost/api/notes/doc-job?jobId=01a2acf1-5a4f-73b3-a5f4-63320e5fa435")
    );
    expect(docKilled.status).toBe(503);
  });
});
