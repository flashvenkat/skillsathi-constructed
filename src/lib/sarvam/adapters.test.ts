import { describe, expect, it } from "vitest";
import { linuxPermissions01 } from "@/lib/lessons/linux-permissions-01";
import {
  evaluateWithSarvam,
  getAudioFilenameForMimeType,
  normalizeAudioMimeType,
  synthesizeWithSarvam,
  transcribeWithSarvam,
} from "@/lib/sarvam/adapters";

describe("Sarvam adapters", () => {
  it("falls back to demo mode when live is disabled or key is missing", async () => {
    const evalRes = await evaluateWithSarvam(
      linuxPermissions01,
      "en",
      "r read w write x execute owner group others chmod 640",
      { apiKeyOverride: null, liveEnabledOverride: false }
    );
    expect(evalRes.mode).toBe("demo");
    expect(evalRes.isLive).toBe(false);
    expect(evalRes.liveVerified).toBe(false);

    const sttRes = await transcribeWithSarvam(
      { language: "hi", audioBytes: new Uint8Array([1, 2, 3]), mimeType: "audio/webm" },
      { apiKeyOverride: null, liveEnabledOverride: false }
    );
    expect(sttRes.ok).toBe(false);
    expect(sttRes.transcript).toBeNull();
    expect(sttRes.isLive).toBe(false);

    const ttsRes = await synthesizeWithSarvam(
      { language: "te", text: "నమస్కారం" },
      { apiKeyOverride: null, liveEnabledOverride: false }
    );
    expect(ttsRes.mode).toBe("demo");
    expect(ttsRes.audioBase64).toBeNull();
    expect(ttsRes.isLive).toBe(false);
  });

  it("enforces STT audio size, duration, and MIME limits", async () => {
    const overDuration = await transcribeWithSarvam({
      language: "en",
      durationSeconds: 31,
      audioBytes: new Uint8Array([1, 2]),
    });
    expect(overDuration.ok).toBe(false);
    expect(overDuration.message).toContain("30");

    const overSize = await transcribeWithSarvam({
      language: "en",
      audioBytes: new Uint8Array(5 * 1024 * 1024 + 1),
      mimeType: "audio/wav",
    });
    expect(overSize.ok).toBe(false);
    expect(overSize.message).toContain("5 MB");

    const badMime = await transcribeWithSarvam({
      language: "en",
      audioBytes: new Uint8Array([1, 2]),
      mimeType: "text/plain",
    });
    expect(badMime.ok).toBe(false);
  });

  it("handles mocked live STT, TTS, and Chat Evaluation responses", async () => {
    const mockSttFetch: typeof fetch = async () =>
      new Response(
        JSON.stringify({
          request_id: "req-1",
          transcript: "chmod 640 sets rw for owner",
          language_code: "en-IN",
        }),
        { status: 200 }
      );

    const sttRes = await transcribeWithSarvam(
      {
        language: "en",
        audioBytes: new Uint8Array([1, 2, 3]),
        mimeType: "audio/webm;codecs=opus",
        durationSeconds: 5,
      },
      {
        fetchFn: mockSttFetch,
        apiKeyOverride: "test-key",
        liveEnabledOverride: true,
      }
    );
    expect(sttRes.ok).toBe(true);
    expect(sttRes.isLive).toBe(true);
    expect(sttRes.transcript).toBe("chmod 640 sets rw for owner");
    expect(typeof sttRes.latencyMs).toBe("number");

    const mockTtsFetch: typeof fetch = async () =>
      new Response(
        JSON.stringify({
          request_id: "req-2",
          audios: ["UklGRg=="],
        }),
        { status: 200 }
      );

    const ttsRes = await synthesizeWithSarvam(
      { language: "hi", text: "नमस्ते" },
      {
        fetchFn: mockTtsFetch,
        apiKeyOverride: "test-key",
        liveEnabledOverride: true,
      }
    );
    expect(ttsRes.ok).toBe(true);
    expect(ttsRes.isLive).toBe(true);
    expect(ttsRes.audioBase64).toBe("UklGRg==");

    const mockEvalFetch: typeof fetch = async () =>
      new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  score: 92,
                  summary: "Clear explanation of rwx, u/g/o, and 640.",
                  rubricResults: [
                    { criterionId: "rubric-rwx", met: true, note: "Explained rwx" },
                    { criterionId: "rubric-ugo", met: true, note: "Explained u/g/o" },
                    { criterionId: "rubric-chmod-640", met: true, note: "Explained 640" },
                  ],
                }),
              },
            },
          ],
        }),
        { status: 200 }
      );

    const evalRes = await evaluateWithSarvam(
      linuxPermissions01,
      "en",
      "rwx for ugo and chmod 640",
      {
        fetchFn: mockEvalFetch,
        apiKeyOverride: "test-key",
        liveEnabledOverride: true,
      }
    );
    expect(evalRes.isLive).toBe(true);
    expect(evalRes.score).toBe(100);
  });

  it("computes 100 deterministically even when provider returns raw score 3 for 3 met criteria, and rejects duplicate/unknown rubric IDs", async () => {
    const score3Fetch: typeof fetch = async () =>
      new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  score: 3,
                  summary: "All three criteria satisfied.",
                  rubricResults: [
                    { criterionId: "rubric-rwx", met: true, note: "ok" },
                    { criterionId: "rubric-ugo", met: true, note: "ok" },
                    { criterionId: "rubric-chmod-640", met: true, note: "ok" },
                  ],
                }),
              },
            },
          ],
        }),
        { status: 200 }
      );

    const resScore3 = await evaluateWithSarvam(
      linuxPermissions01,
      "en",
      "rwx for ugo and chmod 640",
      { fetchFn: score3Fetch, apiKeyOverride: "k", liveEnabledOverride: true }
    );
    expect(resScore3.isLive).toBe(true);
    expect(resScore3.score).toBe(100);

    const duplicateIdFetch: typeof fetch = async () =>
      new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  score: 100,
                  summary: "Duplicate IDs.",
                  rubricResults: [
                    { criterionId: "rubric-rwx", met: true, note: "ok" },
                    { criterionId: "rubric-rwx", met: true, note: "ok" },
                    { criterionId: "rubric-ugo", met: true, note: "ok" },
                  ],
                }),
              },
            },
          ],
        }),
        { status: 200 }
      );

    const dupRes = await evaluateWithSarvam(
      linuxPermissions01,
      "en",
      "rwx for ugo and chmod 640",
      { fetchFn: duplicateIdFetch, apiKeyOverride: "k", liveEnabledOverride: true }
    );
    expect(dupRes.isLive).toBe(false);
    expect(dupRes.errorCode).toBe("invalid_response");

    const unknownIdFetch: typeof fetch = async () =>
      new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  score: 100,
                  summary: "Unknown ID.",
                  rubricResults: [
                    { criterionId: "rubric-rwx", met: true, note: "ok" },
                    { criterionId: "rubric-ugo", met: true, note: "ok" },
                    { criterionId: "rubric-fake", met: true, note: "ok" },
                  ],
                }),
              },
            },
          ],
        }),
        { status: 200 }
      );

    const unknownRes = await evaluateWithSarvam(
      linuxPermissions01,
      "en",
      "rwx for ugo and chmod 640",
      { fetchFn: unknownIdFetch, apiKeyOverride: "k", liveEnabledOverride: true }
    );
    expect(unknownRes.isLive).toBe(false);
    expect(unknownRes.errorCode).toBe("invalid_response");
  });

  it("falls back safely to demo mode on provider timeout, HTTP 500, or malformed AI JSON", async () => {
    const timeoutFetch: typeof fetch = async () => {
      throw new DOMException("The operation was aborted", "TimeoutError");
    };

    const timeoutRes = await evaluateWithSarvam(
      linuxPermissions01,
      "en",
      "rwx owner group others chmod 640",
      {
        fetchFn: timeoutFetch,
        apiKeyOverride: "test-key",
        liveEnabledOverride: true,
      }
    );
    expect(timeoutRes.isLive).toBe(false);
    expect(timeoutRes.mode).toBe("demo");
    expect(timeoutRes.fallbackReason).toContain("timed out");

    const badJsonFetch: typeof fetch = async () =>
      new Response(
        JSON.stringify({
          choices: [{ message: { content: "not valid json" } }],
        }),
        { status: 200 }
      );

    const badJsonRes = await evaluateWithSarvam(
      linuxPermissions01,
      "en",
      "rwx owner group others chmod 640",
      {
        fetchFn: badJsonFetch,
        apiKeyOverride: "test-key",
        liveEnabledOverride: true,
      }
    );
    expect(badJsonRes.isLive).toBe(false);
    expect(badJsonRes.mode).toBe("demo");
    expect(badJsonRes.fallbackReason).toContain("Non-JSON");
  });

  it("handles 401 auth errors, 429 quota exhaustion, cancellation, and 500-char TTS limit", async () => {
    const authFetch: typeof fetch = async () =>
      new Response("Unauthorized", { status: 401 });
    const authRes = await transcribeWithSarvam(
      {
        language: "en",
        audioBytes: new Uint8Array([1, 2, 3]),
        mimeType: "audio/wav",
        durationSeconds: 3,
      },
      {
        fetchFn: authFetch,
        apiKeyOverride: "bad-key",
        liveEnabledOverride: true,
      }
    );
    expect(authRes.ok).toBe(false);
    expect(authRes.errorCode).toBe("auth_error");

    const quotaFetch: typeof fetch = async () =>
      new Response("Too Many Requests", { status: 429 });
    const quotaRes = await synthesizeWithSarvam(
      { language: "en", text: "Hello" },
      {
        fetchFn: quotaFetch,
        apiKeyOverride: "valid-key",
        liveEnabledOverride: true,
      }
    );
    expect(quotaRes.ok).toBe(false);
    expect(quotaRes.errorCode).toBe("quota_exhausted");

    const overLimitTts = await synthesizeWithSarvam({
      language: "en",
      text: "a".repeat(501),
    });
    expect(overLimitTts.ok).toBe(false);
    expect(overLimitTts.message).toContain("500");

    const controller = new AbortController();
    controller.abort();
    const cancelRes = await evaluateWithSarvam(
      linuxPermissions01,
      "en",
      "rwx owner group others chmod 640",
      {
        signal: controller.signal,
        apiKeyOverride: "valid-key",
        liveEnabledOverride: true,
      }
    );
    expect(cancelRes.isLive).toBe(false);
    expect(cancelRes.errorCode).toBe("cancelled");
  });

  it("normalizes browser MIME types, maps extensions, rejects empty audio, and surfaces safe HTTP 400 details", async () => {
    expect(normalizeAudioMimeType("audio/webm;codecs=opus")).toBe("audio/webm");
    expect(normalizeAudioMimeType("AUDIO/OGG; codecs=opus")).toBe("audio/ogg");
    expect(getAudioFilenameForMimeType("audio/webm;codecs=opus")).toBe("teachback.webm");
    expect(getAudioFilenameForMimeType("audio/wav")).toBe("teachback.wav");
    expect(getAudioFilenameForMimeType("audio/ogg;codecs=opus")).toBe("teachback.ogg");
    expect(getAudioFilenameForMimeType("audio/mp4")).toBe("teachback.m4a");
    expect(getAudioFilenameForMimeType("audio/mpeg")).toBe("teachback.mp3");

    let capturedCount = 0;
    const emptyRes = await transcribeWithSarvam(
      {
        language: "en",
        audioBytes: new Uint8Array(0),
        mimeType: "audio/webm;codecs=opus",
        durationSeconds: 1,
      },
      {
        fetchFn: async () => {
          capturedCount += 1;
          return new Response("{}", { status: 200 });
        },
        apiKeyOverride: "test-key",
        liveEnabledOverride: true,
      }
    );
    expect(emptyRes.ok).toBe(false);
    expect(emptyRes.message).toContain("empty");
    expect(capturedCount).toBe(0);

    // Inspect exact outbound FormData part headers for WebM/Opus and WAV
    const capturedUploads: Array<{ name: string; type: string }> = [];
    const inspectFetch: typeof fetch = async (_url, init) => {
      const form = init?.body as FormData;
      const file = form.get("file") as File;
      capturedUploads.push({ name: file.name, type: file.type });
      return new Response(
        JSON.stringify({ request_id: "req-fmt", transcript: "ok", language_code: "en-IN" }),
        { status: 200 }
      );
    };

    await transcribeWithSarvam(
      {
        language: "en",
        audioBytes: new Uint8Array([0x1a, 0x45, 0xdf, 0xa3]),
        mimeType: "audio/webm;codecs=opus",
        durationSeconds: 2,
      },
      { fetchFn: inspectFetch, apiKeyOverride: "k", liveEnabledOverride: true }
    );
    await transcribeWithSarvam(
      {
        language: "hi",
        audioBytes: new Uint8Array([0x52, 0x49, 0x46, 0x46]),
        mimeType: "audio/wav",
        durationSeconds: 2,
      },
      { fetchFn: inspectFetch, apiKeyOverride: "k", liveEnabledOverride: true }
    );
    await transcribeWithSarvam(
      {
        language: "te",
        audioBytes: new Uint8Array([0x4f, 0x67, 0x67, 0x53]),
        mimeType: "audio/ogg; codecs=opus",
        durationSeconds: 2,
      },
      { fetchFn: inspectFetch, apiKeyOverride: "k", liveEnabledOverride: true }
    );
    expect(capturedUploads).toEqual([
      { name: "teachback.webm", type: "audio/webm" },
      { name: "teachback.wav", type: "audio/wav" },
      { name: "teachback.ogg", type: "audio/ogg" },
    ]);

    // Safe HTTP 400 detail surfaced without fabricating transcript
    const badReqFetch: typeof fetch = async () =>
      new Response(
        JSON.stringify({ error: { message: "Unsupported audio codec header" } }),
        { status: 400 }
      );
    const badReqRes = await transcribeWithSarvam(
      {
        language: "en",
        audioBytes: new Uint8Array([1, 2, 3]),
        mimeType: "audio/webm",
        durationSeconds: 2,
      },
      { fetchFn: badReqFetch, apiKeyOverride: "k", liveEnabledOverride: true }
    );
    expect(badReqRes.ok).toBe(false);
    expect(badReqRes.transcript).toBeNull();
    expect(badReqRes.message).toContain("HTTP 400");
    expect(badReqRes.message).toContain("Unsupported audio codec header");

    // Redact secret-like provider messages
    const leakFetch: typeof fetch = async () =>
      new Response(
        JSON.stringify({ error: { message: "Invalid api_key sk_live_12345" } }),
        { status: 400 }
      );
    const leakRes = await transcribeWithSarvam(
      {
        language: "en",
        audioBytes: new Uint8Array([1, 2, 3]),
        mimeType: "audio/wav",
        durationSeconds: 2,
      },
      { fetchFn: leakFetch, apiKeyOverride: "k", liveEnabledOverride: true }
    );
    expect(leakRes.message).not.toContain("sk_live_12345");
  });

  it("supports isolated Python TTS runner for flash and expressive variants", async () => {
    const seenVariants: string[] = [];
    const mockPythonRunner = async (input: {
      text: string;
      language_code: string;
      variant: "flash" | "expressive";
    }) => {
      seenVariants.push(input.variant);
      return {
        ok: true,
        request_id: "py-req-1",
        audios: ["UklGRg=="],
      };
    };

    const flashRes = await synthesizeWithSarvam(
      { language: "en", text: "Hello interactive tutor.", variant: "flash" },
      {
        pythonTtsRunner: mockPythonRunner,
        apiKeyOverride: "valid-key",
        liveEnabledOverride: true,
      }
    );
    expect(flashRes.ok).toBe(true);
    expect(flashRes.isLive).toBe(true);
    expect(flashRes.audioBase64).toBe("UklGRg==");

    const exprRes = await synthesizeWithSarvam(
      { language: "hi", text: "नमस्ते", variant: "expressive" },
      {
        pythonTtsRunner: mockPythonRunner,
        apiKeyOverride: "valid-key",
        liveEnabledOverride: true,
      }
    );
    expect(exprRes.ok).toBe(true);
    expect(seenVariants).toEqual(["flash", "expressive"]);
  });
});
