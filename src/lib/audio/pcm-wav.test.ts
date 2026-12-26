import { describe, expect, it } from "vitest";
import {
  downsampleToMono,
  encodePcm16Wav,
  TARGET_STT_SAMPLE_RATE,
} from "@/lib/audio/pcm-wav";

describe("PCM16 WAV encoder for browser STT", () => {
  it("encodes valid 16 kHz mono 16-bit RIFF/WAVE bytes", () => {
    const samples = new Float32Array([0, 0.5, -0.5, 1.5, -1.5, Number.NaN]);
    const wav = encodePcm16Wav(samples, TARGET_STT_SAMPLE_RATE);
    const view = new DataView(wav.buffer, wav.byteOffset, wav.byteLength);

    expect(wav.byteLength).toBe(44 + samples.length * 2);
    expect(String.fromCharCode(...wav.slice(0, 4))).toBe("RIFF");
    expect(String.fromCharCode(...wav.slice(8, 12))).toBe("WAVE");
    expect(String.fromCharCode(...wav.slice(12, 16))).toBe("fmt ");
    expect(String.fromCharCode(...wav.slice(36, 40))).toBe("data");

    expect(view.getUint32(4, true)).toBe(36 + samples.length * 2);
    expect(view.getUint16(20, true)).toBe(1); // PCM
    expect(view.getUint16(22, true)).toBe(1); // mono
    expect(view.getUint32(24, true)).toBe(16000); // sampleRate
    expect(view.getUint32(28, true)).toBe(32000); // byteRate = 16000 * 1 * 2
    expect(view.getUint16(32, true)).toBe(2); // blockAlign
    expect(view.getUint16(34, true)).toBe(16); // bitsPerSample
    expect(view.getUint32(40, true)).toBe(samples.length * 2);

    // Clamping & NaN safety
    expect(view.getInt16(44, true)).toBe(0);
    expect(view.getInt16(44 + 6, true)).toBe(32767);
    expect(view.getInt16(44 + 8, true)).toBe(-32768);
    expect(view.getInt16(44 + 10, true)).toBe(0);
  });

  it("mixes stereo 48 kHz audio down to mono 16 kHz", () => {
    const length = 4800; // 0.1s at 48 kHz
    const left = new Float32Array(length).fill(0.6);
    const right = new Float32Array(length).fill(0.2);

    const mono16k = downsampleToMono([left, right], 48000, 16000);
    expect(mono16k.length).toBe(1600); // 0.1s at 16 kHz
    expect(mono16k[0]).toBeCloseTo(0.4, 5);
    expect(mono16k[1599]).toBeCloseTo(0.4, 5);
  });

  it("handles empty channel arrays safely", () => {
    expect(downsampleToMono([], 48000, 16000).length).toBe(0);
    expect(downsampleToMono([new Float32Array(0)], 48000, 16000).length).toBe(0);
  });
});
