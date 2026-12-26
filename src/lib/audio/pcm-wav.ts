/**
 * Client-side 16 kHz mono 16-bit PCM WAV encoder for reliable browser STT uploads.
 * Eliminates browser MediaRecorder container/codec mismatches (e.g. WebM/Opus, OGG/Opus, MP4)
 * while matching Sarvam's recommended 16 kHz mono WAV format.
 * Zero external dependencies; never persists audio.
 */

export const TARGET_STT_SAMPLE_RATE = 16000;

export function downsampleToMono(
  channels: Float32Array[],
  sourceSampleRate: number,
  targetSampleRate = TARGET_STT_SAMPLE_RATE
): Float32Array {
  if (channels.length === 0) {
    return new Float32Array(0);
  }
  const length = channels[0]?.length ?? 0;
  if (length === 0 || sourceSampleRate <= 0 || targetSampleRate <= 0) {
    return new Float32Array(0);
  }

  // Mix all channels down to mono
  const mono = new Float32Array(length);
  const channelCount = channels.length;
  for (let i = 0; i < length; i += 1) {
    let sum = 0;
    for (let c = 0; c < channelCount; c += 1) {
      sum += channels[c]?.[i] ?? 0;
    }
    mono[i] = sum / channelCount;
  }

  if (sourceSampleRate === targetSampleRate) {
    return mono;
  }

  const ratio = sourceSampleRate / targetSampleRate;
  const targetLength = Math.max(1, Math.round(length / ratio));
  const out = new Float32Array(targetLength);

  if (ratio > 1) {
    // Box-filter averaging when downsampling to reduce aliasing
    for (let i = 0; i < targetLength; i += 1) {
      const start = Math.floor(i * ratio);
      const end = Math.min(length, Math.floor((i + 1) * ratio));
      const span = Math.max(1, end - start);
      let sum = 0;
      for (let j = start; j < start + span && j < length; j += 1) {
        sum += mono[j] ?? 0;
      }
      out[i] = sum / span;
    }
  } else {
    // Linear interpolation when upsampling
    for (let i = 0; i < targetLength; i += 1) {
      const srcIdx = i * ratio;
      const low = Math.floor(srcIdx);
      const high = Math.min(length - 1, low + 1);
      const frac = srcIdx - low;
      const a = mono[low] ?? 0;
      const b = mono[high] ?? a;
      out[i] = a + (b - a) * frac;
    }
  }

  return out;
}

export function encodePcm16Wav(
  samples: Float32Array,
  sampleRate = TARGET_STT_SAMPLE_RATE
): Uint8Array {
  const numChannels = 1;
  const bytesPerSample = 2;
  const dataByteLength = samples.length * bytesPerSample;
  const buffer = new ArrayBuffer(44 + dataByteLength);
  const view = new DataView(buffer);

  const writeAscii = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i += 1) {
      view.setUint8(offset + i, text.charCodeAt(i));
    }
  };

  // RIFF header
  writeAscii(0, "RIFF");
  view.setUint32(4, 36 + dataByteLength, true);
  writeAscii(8, "WAVE");

  // fmt chunk (PCM = 1)
  writeAscii(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * bytesPerSample, true);
  view.setUint16(32, numChannels * bytesPerSample, true);
  view.setUint16(34, 16, true);

  // data chunk
  writeAscii(36, "data");
  view.setUint32(40, dataByteLength, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i += 1) {
    const raw = samples[i] ?? 0;
    const clamped = Math.max(-1, Math.min(1, Number.isFinite(raw) ? raw : 0));
    const int16 = clamped < 0 ? Math.round(clamped * 0x8000) : Math.round(clamped * 0x7fff);
    view.setInt16(offset, int16, true);
    offset += 2;
  }

  return new Uint8Array(buffer);
}

/**
 * Decodes a browser-recorded audio Blob (WebM/Opus, OGG/Opus, MP4, WAV) in memory
 * and encodes it as a 16 kHz mono 16-bit PCM WAV Blob.
 */
export async function convertBlobToPcm16Wav(blob: Blob): Promise<Blob> {
  const AudioCtx =
    typeof window !== "undefined"
      ? window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      : undefined;

  if (!AudioCtx) {
    throw new Error("Web Audio API unavailable");
  }

  const audioCtx = new AudioCtx();
  try {
    const arrayBuffer = await blob.arrayBuffer();
    const decoded = await audioCtx.decodeAudioData(arrayBuffer);
    const channels: Float32Array[] = [];
    for (let c = 0; c < decoded.numberOfChannels; c += 1) {
      channels.push(decoded.getChannelData(c));
    }
    const mono16k = downsampleToMono(
      channels,
      decoded.sampleRate,
      TARGET_STT_SAMPLE_RATE
    );
    const wavBytes = encodePcm16Wav(mono16k, TARGET_STT_SAMPLE_RATE);
    const copy = new Uint8Array(wavBytes.byteLength);
    copy.set(wavBytes);
    return new Blob([copy], { type: "audio/wav" });
  } finally {
    await audioCtx.close().catch(() => undefined);
  }
}
