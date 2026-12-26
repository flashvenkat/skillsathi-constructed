import type { PlatformLanguage } from "@/lib/languages";

export const SAMVAAD_SAMPLE_RATE = 16000;

export const SAMVAAD_LANGUAGE_NAMES: Record<PlatformLanguage, string> = {
  en: "English",
  hi: "Hindi",
  te: "Telugu",
  ta: "Tamil",
  kn: "Kannada",
  ml: "Malayalam",
  mr: "Marathi",
  bn: "Bengali",
  gu: "Gujarati",
  pa: "Punjabi",
  or: "Odia",
};

export function resampleLinear(input: Float32Array, srcRate: number, dstRate: number): Float32Array {
  if (input.length === 0 || srcRate === dstRate || srcRate <= 0 || dstRate <= 0) {
    return input;
  }
  const ratio = srcRate / dstRate;
  const outLen = Math.max(1, Math.floor(input.length / ratio));
  const out = new Float32Array(outLen);
  for (let i = 0; i < outLen; i++) {
    const srcIdx = i * ratio;
    const i0 = Math.floor(srcIdx);
    const i1 = Math.min(i0 + 1, input.length - 1);
    const frac = srcIdx - i0;
    const s0 = input[i0] ?? 0;
    const s1 = input[i1] ?? 0;
    out[i] = s0 + (s1 - s0) * frac;
  }
  return out;
}

export function float32ToPcm16Bytes(samples: Float32Array): Uint8Array {
  const bytes = new Uint8Array(samples.length * 2);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i] ?? 0));
    const v = Math.round(s < 0 ? s * 32768 : s * 32767);
    bytes[i * 2] = v & 0xff;
    bytes[i * 2 + 1] = (v >> 8) & 0xff;
  }
  return bytes;
}

export function bytesToBase64(bytes: Uint8Array): string {
  let bin = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

export function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

/**
 * Decodes 16-bit little-endian PCM (optionally wrapped in a RIFF/WAVE header)
 * into normalized Float32 samples for Web Audio playback.
 */
export function decodePcm16ToFloat32(bytes: Uint8Array): Float32Array {
  let data = bytes;
  if (
    bytes.length >= 44 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46
  ) {
    let offset = 12;
    while (offset + 8 <= bytes.length) {
      const id = String.fromCharCode(
        bytes[offset] ?? 0,
        bytes[offset + 1] ?? 0,
        bytes[offset + 2] ?? 0,
        bytes[offset + 3] ?? 0
      );
      const size =
        (bytes[offset + 4] ?? 0) |
        ((bytes[offset + 5] ?? 0) << 8) |
        ((bytes[offset + 6] ?? 0) << 16) |
        ((bytes[offset + 7] ?? 0) << 24);
      if (id === "data") {
        data = bytes.subarray(offset + 8, Math.min(offset + 8 + size, bytes.length));
        break;
      }
      offset += 8 + size + (size % 2);
    }
  }
  const usable = data.length - (data.length % 2);
  const samples = new Float32Array(usable / 2);
  for (let i = 0; i < samples.length; i++) {
    const lo = data[i * 2] ?? 0;
    const hi = data[i * 2 + 1] ?? 0;
    let val = lo | (hi << 8);
    if (val >= 0x8000) val -= 0x10000;
    samples[i] = val / 32768;
  }
  return samples;
}

export interface SamvaadAudioSession {
  startMic: () => Promise<void>;
  playChunk: (base64Audio: string, sampleRate?: number) => void;
  interrupt: () => void;
  stop: () => void;
}

/**
 * Browser-only two-way 16 kHz PCM audio adapter matching @sarvam/voice-agents-sdk.
 * Never persists or logs raw microphone audio.
 */
export function createSamvaadBrowserAudio(ws: WebSocket): SamvaadAudioSession {
  let captureCtx: AudioContext | null = null;
  let playbackCtx: AudioContext | null = null;
  let mediaStream: MediaStream | null = null;
  let sourceNode: MediaStreamAudioSourceNode | null = null;
  let workletNode: AudioWorkletNode | null = null;
  let silentGain: GainNode | null = null;
  let nextPlayTime = 0;
  let stopped = false;
  const activeSources = new Set<AudioBufferSourceNode>();

  const ensurePlaybackCtx = () => {
    if (!playbackCtx && typeof window !== "undefined") {
      playbackCtx = new AudioContext();
    }
    if (playbackCtx && playbackCtx.state === "suspended") {
      void playbackCtx.resume().catch(() => {});
    }
    return playbackCtx;
  };

  const interrupt = () => {
    for (const src of activeSources) {
      try {
        src.stop();
      } catch {}
    }
    activeSources.clear();
    nextPlayTime = 0;
  };

  const startMic = async () => {
    if (stopped || typeof window === "undefined") return;
    ensurePlaybackCtx();
    mediaStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });
    if (stopped) {
      mediaStream.getTracks().forEach((t) => t.stop());
      return;
    }
    captureCtx = new AudioContext();
    if (captureCtx.state === "suspended") {
      await captureCtx.resume().catch(() => {});
    }
    const workletCode = `
      class SamvaadCapture extends AudioWorkletProcessor {
        process(inputs) {
          const ch = inputs[0]?.[0];
          if (ch) this.port.postMessage(ch.slice(0));
          return true;
        }
      }
      registerProcessor('samvaad-capture', SamvaadCapture);
    `;
    const blobUrl = URL.createObjectURL(new Blob([workletCode], { type: "application/javascript" }));
    try {
      await captureCtx.audioWorklet.addModule(blobUrl);
    } finally {
      URL.revokeObjectURL(blobUrl);
    }

    sourceNode = captureCtx.createMediaStreamSource(mediaStream);
    workletNode = new AudioWorkletNode(captureCtx, "samvaad-capture");
    silentGain = captureCtx.createGain();
    silentGain.gain.value = 0;

    let pcmQueue: number[] = [];
    const chunkBytes = Math.floor((SAMVAAD_SAMPLE_RATE * 30) / 1000) * 2; // 30 ms @ 16 kHz = 960 B

    workletNode.port.onmessage = (event: MessageEvent<Float32Array>) => {
      if (stopped || ws.readyState !== WebSocket.OPEN) return;
      const resampled = resampleLinear(
        event.data,
        captureCtx?.sampleRate ?? SAMVAAD_SAMPLE_RATE,
        SAMVAAD_SAMPLE_RATE
      );
      const bytes = float32ToPcm16Bytes(resampled);
      for (let i = 0; i < bytes.length; i++) pcmQueue.push(bytes[i] ?? 0);
      while (pcmQueue.length >= chunkBytes) {
        const frame = new Uint8Array(pcmQueue.slice(0, chunkBytes));
        pcmQueue = pcmQueue.slice(chunkBytes);
        ws.send(
          JSON.stringify({
            type: "client.media.audio_chunk",
            origin: "client",
            timestamp: Date.now() / 1000,
            audio_base64: bytesToBase64(frame),
            format: "audio/wav",
            sample_rate: SAMVAAD_SAMPLE_RATE,
          })
        );
      }
    };

    sourceNode.connect(workletNode);
    workletNode.connect(silentGain);
    silentGain.connect(captureCtx.destination);
  };

  const playChunk = (base64Audio: string, sampleRate = SAMVAAD_SAMPLE_RATE) => {
    if (stopped || !base64Audio) return;
    const ctx = ensurePlaybackCtx();
    if (!ctx) return;
    const pcm = decodePcm16ToFloat32(base64ToBytes(base64Audio));
    if (pcm.length === 0) return;
    const outRate = ctx.sampleRate;
    const samples = sampleRate === outRate ? pcm : resampleLinear(pcm, sampleRate, outRate);
    const buffer = ctx.createBuffer(1, samples.length, outRate);
    buffer.getChannelData(0).set(samples);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.connect(ctx.destination);
    activeSources.add(src);
    src.onended = () => activeSources.delete(src);
    const now = ctx.currentTime;
    if (nextPlayTime < now) nextPlayTime = now;
    src.start(nextPlayTime);
    nextPlayTime += buffer.duration;
  };

  const stop = () => {
    if (stopped) return;
    stopped = true;
    interrupt();
    mediaStream?.getTracks().forEach((t) => t.stop());
    mediaStream = null;
    workletNode?.disconnect();
    workletNode = null;
    silentGain?.disconnect();
    silentGain = null;
    sourceNode?.disconnect();
    sourceNode = null;
    void captureCtx?.close().catch(() => {});
    captureCtx = null;
    void playbackCtx?.close().catch(() => {});
    playbackCtx = null;
  };

  return { startMic, playChunk, interrupt, stop };
}
