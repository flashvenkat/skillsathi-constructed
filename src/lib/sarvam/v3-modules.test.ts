import zlib from "node:zlib";
import { describe, expect, it, vi } from "vitest";
import {
  cleanupTypedStudyNotesDemo,
  dictateStudyNotesWithSarvam,
  estimateDictateCostInr,
  validateDictateUpload,
} from "@/lib/sarvam/dictate";
import {
  extractMarkdownFromZipBuffer,
  fetchDocAiCompletedMarkdown,
} from "@/lib/sarvam/doc-ai-lifecycle";
import {
  buildDubbingPayload,
  createDubbingJobWithSarvam,
  estimateDubbingCostInr,
  isSafeSignedHttpsUrl,
} from "@/lib/sarvam/dubbing";
import {
  bytesToBase64,
  base64ToBytes,
  decodePcm16ToFloat32,
  float32ToPcm16Bytes,
  resampleLinear,
  SAMVAAD_LANGUAGE_NAMES,
} from "@/lib/audio/samvaad-browser";
import {
  createVivaSessionBlueprint,
  estimateVoiceAgentCostInr,
  fetchSamvaadSignedSessionUrl,
  isSafeSamvaadWssUrl,
  respondVivaTurnDemo,
} from "@/lib/sarvam/voice-agents";

function buildMinimalZip(fileName: string, content: string, deflate = false): Uint8Array {
  const nameBuf = Buffer.from(fileName, "utf8");
  const dataRaw = Buffer.from(content, "utf8");
  const dataBuf = deflate ? zlib.deflateRawSync(dataRaw) : dataRaw;

  const header = Buffer.alloc(30);
  header.writeUInt32LE(0x04034b50, 0); // Local file header signature
  header.writeUInt16LE(20, 4); // Version needed
  header.writeUInt16LE(0, 6); // Flags
  header.writeUInt16LE(deflate ? 8 : 0, 8); // Compression method
  header.writeUInt16LE(0, 10);
  header.writeUInt16LE(0, 12);
  header.writeUInt32LE(0, 14);
  header.writeUInt32LE(dataBuf.length, 18); // Compressed size
  header.writeUInt32LE(dataRaw.length, 22); // Uncompressed size
  header.writeUInt16LE(nameBuf.length, 26); // Filename length
  header.writeUInt16LE(0, 28); // Extra length

  return new Uint8Array(Buffer.concat([header, nameBuf, dataBuf]));
}

describe("SkillSathi 3.0 Sarvam adapters", () => {
  it("validates Sarvam Dictate uploads, cost estimation, mocked live response, and demo cleanup", async () => {
    expect(validateDictateUpload({ mimeType: "audio/webm;codecs=opus", byteLength: 2048, durationSeconds: 20 }).valid).toBe(true);
    expect(validateDictateUpload({ mimeType: "text/plain", byteLength: 100, durationSeconds: 5 }).valid).toBe(false);
    expect(validateDictateUpload({ mimeType: "audio/wav", byteLength: 0, durationSeconds: 5 }).valid).toBe(false);
    expect(validateDictateUpload({ mimeType: "audio/wav", byteLength: 11 * 1024 * 1024, durationSeconds: 5 }).valid).toBe(false);
    expect(validateDictateUpload({ mimeType: "audio/wav", byteLength: 100, durationSeconds: 45 }).valid).toBe(false);
    expect(estimateDictateCostInr(30)).toBe(0.25);

    expect(cleanupTypedStudyNotesDemo("Um chmod 640 gives owner rw. Uh use 600 for secrets.")).toBe(
      "- chmod 640 gives owner rw.\n- use 600 for secrets."
    );
    expect(cleanupTypedStudyNotesDemo("Um, like, chmod 600, you know, secures keys.")).toBe(
      "- chmod 600 secures keys."
    );

    const mockFetch = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          request_id: "req-dict-1",
          model: "dictate-v1-2026-11-04",
          transcript: "um chmod six four zero",
          text: "chmod 640",
          language_code: "en-IN",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );
    const live = await dictateStudyNotesWithSarvam(
      {
        audioBytes: new Uint8Array([1, 2, 3, 4]),
        mimeType: "audio/wav",
        fileName: "note.wav",
        durationSeconds: 10,
        language: "en",
      },
      { fetchFn: mockFetch, apiKeyOverride: "test-key", liveEnabledOverride: true }
    );
    expect(live.ok).toBe(true);
    expect(live.isLive).toBe(true);
    expect(live.cleanedText).toBe("chmod 640");
    expect(live.requestId).toBe("req-dict-1");

    // Disabled live mode never fabricates a transcript
    const demo = await dictateStudyNotesWithSarvam(
      {
        audioBytes: new Uint8Array([1, 2, 3]),
        mimeType: "audio/wav",
        fileName: "note.wav",
        durationSeconds: 10,
      },
      { liveEnabledOverride: false }
    );
    expect(demo.ok).toBe(false);
    expect(demo.rawTranscript).toBeNull();
    expect(demo.cleanedText).toBeNull();
  });

  it("enforces Voice Agents pulse pricing, server-side config check, and Viva coaching", async () => {
    expect(estimateVoiceAgentCostInr(45)).toBe(3.5);
    expect(estimateVoiceAgentCostInr(61)).toBe(7.0);

    const bp = createVivaSessionBlueprint("linux-permissions-01", "ta", 120);
    expect(bp.sarvamLanguageCode).toBe("ta-IN");
    expect(bp.estimatedMaxCostInr).toBe(7.0);
    expect(bp.mode).toBe("demo_simulator");

    const coach = respondVivaTurnDemo("linux-permissions-01", "chmod 777 is safe", 0);
    expect(coach.isLive).toBe(false);
    expect(coach.coachNote).toContain("Misconception spotted");
    expect(coach.done).toBe(false);

    const doneTurn = respondVivaTurnDemo("linux-permissions-01", "execute bit is required", 2);
    expect(doneTurn.done).toBe(true);

    // Server-side signed WebSocket URL proxy checks (zero permanent API key in browser!)
    expect(isSafeSamvaadWssUrl("wss://apps.sarvam.ai/ws/session?sig=abc")).toBe(true);
    expect(isSafeSamvaadWssUrl("ws://apps.sarvam.ai/ws/session")).toBe(false);
    expect(isSafeSamvaadWssUrl("wss://evil.example.com/ws")).toBe(false);

    const mockSignedFetch = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          url: "wss://apps.sarvam.ai/ws/runtime?token=one-time",
          reference_id: "ref-samvaad-1",
        }),
        { status: 200 }
      )
    );
    const session = await fetchSamvaadSignedSessionUrl({
      orgIdOverride: "org-1",
      workspaceIdOverride: "ws-1",
      appIdOverride: "app-1",
      apiKeyOverride: "server-key",
      version: 1,
      maxDurationSeconds: 60,
      fetchFn: mockSignedFetch,
    });
    expect(session.ok).toBe(true);
    expect(session.isLive).toBe(true);
    expect(session.referenceId).toBe("ref-samvaad-1");
    expect(mockSignedFetch).toHaveBeenCalledTimes(1);
    const reqUrl = String(mockSignedFetch.mock.calls[0]?.[0] ?? "");
    expect(reqUrl).toContain("interaction_type=call");
    expect(session.signedUrl).toContain("interaction_type=call");
    expect(session.signedUrl).toContain("input_sample_rate=16000");
    expect(session.signedUrl).toContain("output_sample_rate=16000");
    expect(session.signedUrl).not.toContain("server-key");

    const mock401 = vi.fn<typeof fetch>().mockResolvedValue(new Response("", { status: 401 }));
    const denied = await fetchSamvaadSignedSessionUrl({
      orgIdOverride: "org-1",
      workspaceIdOverride: "ws-1",
      appIdOverride: "app-1",
      apiKeyOverride: "bad-key",
      fetchFn: mock401,
    });
    expect(denied.ok).toBe(false);
    expect(denied.message).toContain("SARVAM_VOICE_AGENT_API_KEY");
  });

  it("locks Dubbing API editor_flow to false, validates SSRF on URLs, and calculates exact cost", async () => {
    expect(estimateDubbingCostInr(60, 3)).toBe(120);
    expect(estimateDubbingCostInr(30, 2)).toBe(40);

    expect(isSafeSignedHttpsUrl("https://storage.googleapis.com/bucket/file.zip")).toBe(true);
    expect(isSafeSignedHttpsUrl("http://storage.googleapis.com/bucket/file.zip")).toBe(false);
    expect(isSafeSignedHttpsUrl("https://169.254.169.254/latest/meta-data")).toBe(false);
    expect(isSafeSignedHttpsUrl("https://localhost:8080/internal")).toBe(false);

    const payload = buildDubbingPayload({
      jobName: "chmod-video",
      sourceLanguage: "en-IN",
      targetLanguages: ["hi-IN", "ta-IN"],
      durationSeconds: 60,
      numSpeakers: 1,
      voiceCloning: true,
      register: "common-indic",
      exportOptions: ["video", "srt"],
    });
    expect(payload.editor_flow).toBe(false);

    const mockUnsafeFetch = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ job_id: "dub-1", upload_url: "https://127.0.0.1/ssrf" }), {
        status: 200,
      })
    );
    const rejected = await createDubbingJobWithSarvam(
      {
        jobName: "ssrf-test",
        sourceLanguage: "en-IN",
        targetLanguages: ["hi-IN"],
        durationSeconds: 30,
        numSpeakers: 1,
        voiceCloning: true,
        register: "common-indic",
        exportOptions: ["video"],
      },
      { fetchFn: mockUnsafeFetch, apiKeyOverride: "test-key", liveEnabledOverride: true }
    );
    expect(rejected.ok).toBe(false);
    expect(rejected.message).toContain("unsafe");
  });

  it("extracts Markdown safely from stored and deflated Document AI ZIPs and polls boundedly", async () => {
    const storedZip = buildMinimalZip("note/note.md", "# Linux\nUse chmod 600.", false);
    const res1 = extractMarkdownFromZipBuffer(storedZip);
    expect(res1.ok).toBe(true);
    if (res1.ok) expect(res1.markdown).toContain("chmod 600");

    const deflatedZip = buildMinimalZip("study.md", "# Python\nAvoid eval().", true);
    const res2 = extractMarkdownFromZipBuffer(deflatedZip);
    expect(res2.ok).toBe(true);
    if (res2.ok) expect(res2.markdown).toContain("Avoid eval()");

    // Path traversal entry rejected
    const badPath = buildMinimalZip("../etc/passwd.md", "nope", false);
    expect(extractMarkdownFromZipBuffer(badPath).ok).toBe(false);

    // Full mocked async lifecycle (status -> download-url -> ZIP)
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ status: "completed", page_count: 1 }), { status: 200 })
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ download_url: "https://storage.example.com/result.zip" }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(new Response(Buffer.from(deflatedZip), { status: 200 }));

    const lc = await fetchDocAiCompletedMarkdown("01a2acf1-5a4f-73b3-a5f4-63320e5fa435", {
      fetchFn: fetchMock,
      apiKeyOverride: "test-key",
      liveEnabledOverride: true,
      maxPolls: 2,
    });
    expect(lc.ok).toBe(true);
    expect(lc.isLive).toBe(true);
    expect(lc.markdown).toContain("Avoid eval()");
  });

  it("round-trips 16 kHz mono PCM16 frames and maps Samvaad languages accurately", () => {
    expect(SAMVAAD_LANGUAGE_NAMES.en).toBe("English");
    expect(SAMVAAD_LANGUAGE_NAMES.hi).toBe("Hindi");
    expect(SAMVAAD_LANGUAGE_NAMES.te).toBe("Telugu");

    const src = new Float32Array([0, 0.5, -0.5, 0.25, -0.25, 0]);
    const resampled = resampleLinear(src, 32000, 16000);
    expect(resampled.length).toBe(3);

    const pcmBytes = float32ToPcm16Bytes(src);
    const decoded = decodePcm16ToFloat32(base64ToBytes(bytesToBase64(pcmBytes)));
    expect(decoded.length).toBe(src.length);
    expect(Math.abs((decoded[1] ?? 0) - 0.5)).toBeLessThan(0.001);
    expect(Math.abs((decoded[2] ?? 0) + 0.5)).toBeLessThan(0.001);

    const wav = new Uint8Array(44 + pcmBytes.length);
    wav.set([0x52, 0x49, 0x46, 0x46], 0);
    wav.set([0x64, 0x61, 0x74, 0x61], 36);
    wav[40] = pcmBytes.length & 0xff;
    wav[41] = (pcmBytes.length >> 8) & 0xff;
    wav.set(pcmBytes, 44);
    expect(decodePcm16ToFloat32(wav).length).toBe(src.length);
  });
});
