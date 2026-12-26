import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import { evaluateTeachBackDemo } from "@/lib/evaluate-demo";
import { validateAndScoreRubric } from "@/lib/rubric-scoring";
import {
  getSarvamApiKey,
  getSarvamConfigStatus,
  SARVAM_ENDPOINTS,
  SARVAM_LANGUAGE_CODES,
  SARVAM_LIMITS,
  SARVAM_MODELS,
} from "@/lib/sarvam/config";
import { isKillSwitchActive } from "@/lib/sarvam/demo-auth";
import { recordProviderOutcome } from "@/lib/sarvam/rate-limit";
import type { Language, Lesson, TeachBackEvaluation } from "@/lib/types";

export type TtsVariant = "flash" | "expressive";

export interface PythonTtsRunnerInput {
  text: string;
  language_code: string;
  variant: TtsVariant;
}

export interface PythonTtsRunnerOutput {
  ok: boolean;
  request_id?: string | null;
  audios?: string[];
  status_code?: number | null;
  error_type?: string;
  message?: string;
}

export interface AdapterOptions {
  fetchFn?: typeof fetch;
  pythonTtsRunner?: (
    input: PythonTtsRunnerInput,
    apiKey: string,
    signal: AbortSignal
  ) => Promise<PythonTtsRunnerOutput>;
  signal?: AbortSignal;
  /** Explicit override for unit testing live/mocked adapter paths without mutating process.env */
  apiKeyOverride?: string | null;
  liveEnabledOverride?: boolean;
}

export type ProviderErrorCode =
  | "auth_error"
  | "quota_exhausted"
  | "timeout"
  | "cancelled"
  | "invalid_response"
  | "http_error";

export const ALLOWED_AUDIO_MIME_TYPES = new Set([
  "audio/wav",
  "audio/x-wav",
  "audio/webm",
  "audio/mpeg",
  "audio/mp3",
  "audio/ogg",
  "audio/mp4",
]);

export function normalizeAudioMimeType(mimeType: string): string {
  return mimeType.split(";")[0]?.trim().toLowerCase() ?? "";
}

const MIME_EXTENSION_MAP: Record<string, string> = {
  "audio/wav": "wav",
  "audio/x-wav": "wav",
  "audio/webm": "webm",
  "audio/mpeg": "mp3",
  "audio/mp3": "mp3",
  "audio/ogg": "ogg",
  "audio/mp4": "m4a",
};

export function getAudioFilenameForMimeType(mimeType: string): string {
  const normalized = normalizeAudioMimeType(mimeType);
  const ext = MIME_EXTENSION_MAP[normalized] ?? "webm";
  return `teachback.${ext}`;
}

async function readSafeProviderErrorHint(response: Response): Promise<string | null> {
  if (response.status !== 400) return null;
  try {
    const text = await response.text();
    if (!text) return null;
    let rawMessage: string | null = null;
    try {
      const parsed: unknown = JSON.parse(text);
      if (parsed && typeof parsed === "object") {
        const record = parsed as Record<string, unknown>;
        if (record.error && typeof record.error === "object") {
          const errObj = record.error as Record<string, unknown>;
          if (typeof errObj.message === "string") rawMessage = errObj.message;
        } else if (typeof record.message === "string") {
          rawMessage = record.message;
        } else if (typeof record.detail === "string") {
          rawMessage = record.detail;
        }
      }
    } catch {
      rawMessage = null;
    }
    if (!rawMessage) return null;
    const cleaned = rawMessage.replace(/[\r\n\t]+/g, " ").trim().slice(0, 120);
    if (!cleaned || /api[-_]?key|subscription|sk[_-]/i.test(cleaned)) return null;
    return cleaned;
  } catch {
    return null;
  }
}

function combineSignals(
  timeoutMs: number,
  externalSignal?: AbortSignal
): { signal: AbortSignal; cleanup: () => void } {
  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort(new DOMException("Request timed out", "TimeoutError"));
  }, timeoutMs);

  const onExternalAbort = () => {
    controller.abort(
      externalSignal?.reason ?? new DOMException("Request cancelled", "AbortError")
    );
  };

  if (externalSignal) {
    if (externalSignal.aborted) {
      onExternalAbort();
    } else {
      externalSignal.addEventListener("abort", onExternalAbort, { once: true });
    }
  }

  return {
    signal: controller.signal,
    cleanup: () => {
      clearTimeout(timer);
      externalSignal?.removeEventListener("abort", onExternalAbort);
    },
  };
}

function classifyHttpError(status: number): ProviderErrorCode {
  if (status === 401 || status === 403) return "auth_error";
  if (status === 429) return "quota_exhausted";
  return "http_error";
}

function classifyThrownError(err: unknown): ProviderErrorCode {
  if (err instanceof DOMException) {
    if (err.name === "TimeoutError") return "timeout";
    if (err.name === "AbortError") return "cancelled";
  }
  return "http_error";
}

export interface SttInput {
  language: Language;
  audioBytes?: Uint8Array;
  mimeType?: string;
  durationSeconds?: number;
}

export interface SttResult {
  ok: boolean;
  mode: "demo" | "live";
  isLive: boolean;
  liveVerified: boolean;
  transcript: string | null;
  languageCode: string;
  latencyMs?: number;
  requestId?: string;
  errorCode?: ProviderErrorCode;
  message: string;
}

const SarvamSttResponseSchema = z.object({
  request_id: z.string().optional(),
  transcript: z.string(),
  language_code: z.string().optional(),
});

export async function transcribeWithSarvam(
  input: SttInput,
  options: AdapterOptions = {}
): Promise<SttResult> {
  const languageCode = SARVAM_LANGUAGE_CODES[input.language];

  if (
    input.durationSeconds !== undefined &&
    (input.durationSeconds <= 0 ||
      input.durationSeconds > SARVAM_LIMITS.sttMaxDurationSeconds)
  ) {
    return {
      ok: false,
      mode: "demo",
      isLive: false,
      liveVerified: false,
      transcript: null,
      languageCode,
      message: `Audio duration must be between 1 and ${SARVAM_LIMITS.sttMaxDurationSeconds} seconds.`,
    };
  }

  if (input.audioBytes && input.audioBytes.byteLength === 0) {
    return {
      ok: false,
      mode: "demo",
      isLive: false,
      liveVerified: false,
      transcript: null,
      languageCode,
      message: "Audio recording is empty. Please record again or use typed input.",
    };
  }

  if (
    input.audioBytes &&
    input.audioBytes.byteLength > SARVAM_LIMITS.sttMaxBytes
  ) {
    return {
      ok: false,
      mode: "demo",
      isLive: false,
      liveVerified: false,
      transcript: null,
      languageCode,
      message: "Audio file exceeds the 5 MB size limit.",
    };
  }

  if (
    input.mimeType &&
    !ALLOWED_AUDIO_MIME_TYPES.has(normalizeAudioMimeType(input.mimeType))
  ) {
    return {
      ok: false,
      mode: "demo",
      isLive: false,
      liveVerified: false,
      transcript: null,
      languageCode,
      message: "Unsupported audio format.",
    };
  }

  const status = getSarvamConfigStatus();
  const apiKey =
    options.apiKeyOverride !== undefined
      ? options.apiKeyOverride
      : getSarvamApiKey();
  const liveReady =
    options.liveEnabledOverride !== undefined
      ? options.liveEnabledOverride && Boolean(apiKey) && !isKillSwitchActive()
      : status.liveReady && !isKillSwitchActive();

  if (!liveReady || !apiKey || !input.audioBytes) {
    return {
      ok: false,
      mode: "demo",
      isLive: false,
      liveVerified: false,
      transcript: null,
      languageCode,
      message:
        "Live Sarvam STT is not active. SkillSathi never fabricates transcripts for audio — please use typed teach-back input.",
    };
  }

  const fetchFn = options.fetchFn ?? fetch;
  const normalizedMime = normalizeAudioMimeType(input.mimeType ?? "audio/webm") || "audio/webm";
  const filename = getAudioFilenameForMimeType(normalizedMime);
  const formData = new FormData();
  const blob = new Blob([Buffer.from(input.audioBytes)], {
    type: normalizedMime,
  });
  formData.append("file", blob, filename);
  formData.append("model", SARVAM_MODELS.stt);
  formData.append("mode", "transcribe");
  formData.append("language_code", languageCode);

  const { signal, cleanup } = combineSignals(
    SARVAM_LIMITS.sttTimeoutMs,
    options.signal
  );
  const startedAt = Date.now();

  try {
    const response = await fetchFn(SARVAM_ENDPOINTS.stt, {
      method: "POST",
      headers: {
        "api-subscription-key": apiKey,
      },
      body: formData,
      signal,
    });

    if (!response.ok) {
      const errorCode = classifyHttpError(response.status);
      if (errorCode === "auth_error") recordProviderOutcome("auth_error");
      if (errorCode === "quota_exhausted") recordProviderOutcome("quota_exhausted");
      const detail = await readSafeProviderErrorHint(response);
      return {
        ok: false,
        mode: "demo",
        isLive: false,
        liveVerified: false,
        transcript: null,
        languageCode,
        errorCode,
        message:
          errorCode === "auth_error"
            ? "Sarvam authentication failed. Please verify SARVAM_API_KEY and use typed input."
            : errorCode === "quota_exhausted"
              ? "Sarvam quota limit reached. Please use typed input."
              : detail
                ? `Sarvam STT returned HTTP ${response.status} (${detail}). Please use typed input.`
                : `Sarvam STT returned HTTP ${response.status}. Please use typed input.`,
      };
    }

    const json: unknown = await response.json();
    const parsed = SarvamSttResponseSchema.safeParse(json);
    if (!parsed.success) {
      return {
        ok: false,
        mode: "demo",
        isLive: false,
        liveVerified: false,
        transcript: null,
        languageCode,
        errorCode: "invalid_response",
        message:
          "Received an unexpected STT response format. Please type your explanation.",
      };
    }

    return {
      ok: true,
      mode: "live",
      isLive: true,
      liveVerified: true,
      transcript: parsed.data.transcript,
      languageCode: parsed.data.language_code ?? languageCode,
      latencyMs: Date.now() - startedAt,
      requestId: parsed.data.request_id,
      message: "Transcribed with Sarvam Saaras.",
    };
  } catch (err) {
    const errorCode = classifyThrownError(err);
    return {
      ok: false,
      mode: "demo",
      isLive: false,
      liveVerified: false,
      transcript: null,
      languageCode,
      errorCode,
      message:
        errorCode === "cancelled"
          ? "Speech transcription was cancelled."
          : "Sarvam STT request timed out or failed. Please use typed input.",
    };
  } finally {
    cleanup();
  }
}

export interface TtsInput {
  language: Language;
  text: string;
  variant?: TtsVariant;
}

export interface TtsResult {
  ok: boolean;
  mode: "demo" | "live";
  isLive: boolean;
  liveVerified: boolean;
  audioBase64: string | null;
  mimeType: string | null;
  languageCode: string;
  latencyMs?: number;
  requestId?: string;
  errorCode?: ProviderErrorCode;
  message: string;
}

const SarvamTtsResponseSchema = z.object({
  request_id: z.string().optional(),
  audios: z.array(z.string().min(1)).min(1),
});

const PythonTtsBridgeOutputSchema = z.object({
  ok: z.boolean(),
  request_id: z.string().nullable().optional(),
  audios: z.array(z.string().min(1)).optional(),
  status_code: z.number().nullable().optional(),
  error_type: z.string().optional(),
  message: z.string().optional(),
});

function resolvePythonBin(): string {
  const custom = process.env.SARVAM_PYTHON_BIN?.trim();
  if (custom) return custom;
  const winBin = path.resolve(
    process.cwd(),
    ".venv-sarvam-tts",
    "Scripts",
    "python.exe"
  );
  if (fs.existsSync(winBin)) return winBin;
  const posixBin = path.resolve(
    process.cwd(),
    ".venv-sarvam-tts",
    "bin",
    "python"
  );
  if (fs.existsSync(posixBin)) return posixBin;
  return "python";
}

const MAX_CONCURRENT_TTS_PROCESSES = 2;
let activeTtsProcesses = 0;

async function runPythonTtsBridge(
  input: PythonTtsRunnerInput,
  apiKey: string,
  signal: AbortSignal
): Promise<PythonTtsRunnerOutput> {
  if (activeTtsProcesses >= MAX_CONCURRENT_TTS_PROCESSES) {
    return {
      ok: false,
      error_type: "quota_exhausted",
      message: "TTS worker concurrency limit reached. Please retry shortly.",
    };
  }

  activeTtsProcesses += 1;
  const pythonBin = resolvePythonBin();
  const scriptPath = path.resolve(process.cwd(), "scripts", "tts_bridge.py");

  try {
    return await new Promise<PythonTtsRunnerOutput>((resolve, reject) => {
      const child = spawn(pythonBin, [scriptPath], {
        env: { ...process.env, SARVAM_API_KEY: apiKey },
        stdio: ["pipe", "pipe", "pipe"],
      });

      let stdout = "";
      let stderr = "";
      const onAbort = () => {
        child.kill("SIGKILL");
        reject(signal.reason ?? new DOMException("Request aborted", "AbortError"));
      };

      if (signal.aborted) {
        onAbort();
        return;
      }
      signal.addEventListener("abort", onAbort, { once: true });

      child.stdout.on("data", (chunk: Buffer) => {
        stdout += chunk.toString("utf8");
      });
      child.stderr.on("data", (chunk: Buffer) => {
        stderr += chunk.toString("utf8");
      });
      child.on("error", (err) => {
        signal.removeEventListener("abort", onAbort);
        reject(err);
      });
      child.on("close", () => {
        signal.removeEventListener("abort", onAbort);
        try {
          const parsedJson: unknown = JSON.parse(stdout.trim() || "{}");
          const validated = PythonTtsBridgeOutputSchema.safeParse(parsedJson);
          if (!validated.success) {
            resolve({
              ok: false,
              error_type: "invalid_response",
              message: stderr
                ? "Python TTS bridge returned invalid output."
                : "Python TTS bridge returned malformed JSON.",
            });
            return;
          }
          resolve(validated.data);
        } catch {
          resolve({
            ok: false,
            error_type: "invalid_response",
            message: "Python TTS bridge returned non-JSON output.",
          });
        }
      });

      child.stdin.write(JSON.stringify(input));
      child.stdin.end();
    });
  } finally {
    activeTtsProcesses = Math.max(0, activeTtsProcesses - 1);
  }
}

export async function synthesizeWithSarvam(
  input: TtsInput,
  options: AdapterOptions = {}
): Promise<TtsResult> {
  const languageCode = SARVAM_LANGUAGE_CODES[input.language];
  const variant: TtsVariant = input.variant ?? "flash";
  const trimmed = input.text.trim();

  if (trimmed.length === 0 || trimmed.length > SARVAM_LIMITS.ttsMaxChars) {
    return {
      ok: false,
      mode: "demo",
      isLive: false,
      liveVerified: false,
      audioBase64: null,
      mimeType: null,
      languageCode,
      message: `TTS text must be between 1 and ${SARVAM_LIMITS.ttsMaxChars} characters.`,
    };
  }

  const status = getSarvamConfigStatus();
  const apiKey =
    options.apiKeyOverride !== undefined
      ? options.apiKeyOverride
      : getSarvamApiKey();
  const liveReady =
    options.liveEnabledOverride !== undefined
      ? options.liveEnabledOverride && Boolean(apiKey) && !isKillSwitchActive()
      : status.liveReady && !isKillSwitchActive();

  if (!liveReady || !apiKey) {
    return {
      ok: true,
      mode: "demo",
      isLive: false,
      liveVerified: false,
      audioBase64: null,
      mimeType: null,
      languageCode,
      message:
        "TTS boundary verified in demo mode (Sarvam's latest TTS model, 500-char limit). Live audio playback is pending API activation.",
    };
  }

  const { signal, cleanup } = combineSignals(
    SARVAM_LIMITS.ttsTimeoutMs,
    options.signal
  );
  const startedAt = Date.now();

  try {
    // Support injected fetchFn for legacy unit tests, or use the isolated Python SDK bridge
    if (options.fetchFn && !options.pythonTtsRunner) {
      const response = await options.fetchFn(SARVAM_ENDPOINTS.tts, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "api-subscription-key": apiKey,
        },
        body: JSON.stringify({
          text: trimmed,
          target_language_code: languageCode,
          model: SARVAM_MODELS.tts,
          speech_sample_rate: 24000,
          output_audio_codec: "wav",
        }),
        signal,
      });

      if (!response.ok) {
        const errorCode = classifyHttpError(response.status);
        if (errorCode === "auth_error") recordProviderOutcome("auth_error");
        if (errorCode === "quota_exhausted") recordProviderOutcome("quota_exhausted");
        return {
          ok: false,
          mode: "demo",
          isLive: false,
          liveVerified: false,
          audioBase64: null,
          mimeType: null,
          languageCode,
          errorCode,
          message:
            errorCode === "auth_error"
              ? "Sarvam TTS authentication failed."
              : errorCode === "quota_exhausted"
                ? "Sarvam TTS quota limit reached."
                : `Sarvam TTS returned HTTP ${response.status}.`,
        };
      }

      const json: unknown = await response.json();
      const parsed = SarvamTtsResponseSchema.safeParse(json);
      if (!parsed.success) {
        return {
          ok: false,
          mode: "demo",
          isLive: false,
          liveVerified: false,
          audioBase64: null,
          mimeType: null,
          languageCode,
          errorCode: "invalid_response",
          message: "Received an unexpected TTS response format.",
        };
      }

      return {
        ok: true,
        mode: "live",
        isLive: true,
        liveVerified: true,
        audioBase64: parsed.data.audios[0] ?? null,
        mimeType: "audio/wav",
        languageCode,
        latencyMs: Date.now() - startedAt,
        requestId: parsed.data.request_id,
        message: "Synthesized with Sarvam's latest TTS model.",
      };
    }

    const runner = options.pythonTtsRunner ?? runPythonTtsBridge;
    const bridgeResult = await runner(
      {
        text: trimmed,
        language_code: languageCode,
        variant,
      },
      apiKey,
      signal
    );

    if (!bridgeResult.ok || !bridgeResult.audios?.[0]) {
      const errorCode: ProviderErrorCode =
        bridgeResult.error_type === "auth_error"
          ? "auth_error"
          : bridgeResult.error_type === "quota_exhausted"
            ? "quota_exhausted"
            : bridgeResult.error_type === "timeout"
              ? "timeout"
              : bridgeResult.error_type === "invalid_response"
                ? "invalid_response"
                : "http_error";
      if (errorCode === "auth_error") recordProviderOutcome("auth_error");
      if (errorCode === "quota_exhausted") recordProviderOutcome("quota_exhausted");

      return {
        ok: false,
        mode: "demo",
        isLive: false,
        liveVerified: false,
        audioBase64: null,
        mimeType: null,
        languageCode,
        errorCode,
        message: bridgeResult.message ?? "Sarvam Python TTS bridge failed.",
      };
    }

    return {
      ok: true,
      mode: "live",
      isLive: true,
      liveVerified: true,
      audioBase64: bridgeResult.audios[0],
      mimeType: "audio/wav",
      languageCode,
      latencyMs: Date.now() - startedAt,
      requestId: bridgeResult.request_id ?? undefined,
      message: "Synthesized with Sarvam's latest TTS model.",
    };
  } catch (err) {
    const errorCode = classifyThrownError(err);
    return {
      ok: false,
      mode: "demo",
      isLive: false,
      liveVerified: false,
      audioBase64: null,
      mimeType: null,
      languageCode,
      errorCode,
      message:
        errorCode === "cancelled"
          ? "TTS request cancelled."
          : "Sarvam TTS request timed out or failed.",
    };
  } finally {
    cleanup();
  }
}

const SarvamStructuredEvalSchema = z.object({
  score: z.number().finite().optional(),
  summary: z.string().min(1).max(600),
  rubricResults: z
    .array(
      z.object({
        criterionId: z.string().min(1),
        met: z.boolean(),
        note: z.string().min(1).max(300),
      })
    )
    .length(3),
});

const SarvamChatResponseSchema = z.object({
  id: z.string().optional(),
  choices: z
    .array(
      z.object({
        message: z.object({
          content: z.string().min(1),
        }),
      })
    )
    .min(1),
  usage: z
    .object({
      prompt_tokens: z.number().optional(),
      completion_tokens: z.number().optional(),
      total_tokens: z.number().optional(),
    })
    .optional(),
});

export interface EvaluateResult extends TeachBackEvaluation {
  liveVerified: boolean;
  latencyMs?: number;
  requestId?: string;
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
  };
  errorCode?: ProviderErrorCode;
  fallbackReason?: string;
}

export async function evaluateWithSarvam(
  lesson: Lesson,
  language: Language,
  explanation: string,
  options: AdapterOptions = {}
): Promise<EvaluateResult> {
  const status = getSarvamConfigStatus();
  const apiKey =
    options.apiKeyOverride !== undefined
      ? options.apiKeyOverride
      : getSarvamApiKey();
  const liveReady =
    options.liveEnabledOverride !== undefined
      ? options.liveEnabledOverride && Boolean(apiKey) && !isKillSwitchActive()
      : status.liveReady && !isKillSwitchActive();

  if (!liveReady || !apiKey) {
    return {
      ...evaluateTeachBackDemo(lesson, explanation),
      liveVerified: false,
    };
  }

  const fetchFn = options.fetchFn ?? fetch;
  const rubricPrompt = lesson.rubric
    .map((r) => `- ${r.id}: ${r.title.en} (${r.description.en})`)
    .join("\n");

  const { signal, cleanup } = combineSignals(
    SARVAM_LIMITS.evaluateTimeoutMs,
    options.signal
  );
  const startedAt = Date.now();

  try {
    const response = await fetchFn(SARVAM_ENDPOINTS.chat, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "api-subscription-key": apiKey,
      },
      body: JSON.stringify({
        model: SARVAM_MODELS.chat,
        temperature: 0.2,
        max_tokens: 500,
        messages: [
          {
            role: "system",
            content:
              "You are SkillSathi, an encouraging technical coach. Evaluate the learner's teach-back against the 3 rubric criteria. Never penalize concise correct answers or EN/HI/TE code-mixing. Return ONLY valid JSON matching {score, summary, rubricResults:[{criterionId, met, note}]} where score is an integer 0-100 (e.g. 100 when all 3 rubric criteria are met, 67 when 2 are met, 33 when 1 is met).",
          },
          {
            role: "user",
            content: `Lesson: ${lesson.title.en}\nLanguage: ${language}\nRubric:\n${rubricPrompt}\n\nLearner explanation:\n${explanation}`,
          },
        ],
      }),
      signal,
    });

    if (!response.ok) {
      const errorCode = classifyHttpError(response.status);
      recordProviderOutcome("demo_fallback");
      if (errorCode === "auth_error") recordProviderOutcome("auth_error");
      if (errorCode === "quota_exhausted") recordProviderOutcome("quota_exhausted");
      return {
        ...evaluateTeachBackDemo(lesson, explanation),
        liveVerified: false,
        errorCode,
        fallbackReason:
          errorCode === "auth_error"
            ? "Sarvam authentication failed; used demo fallback."
            : errorCode === "quota_exhausted"
              ? "Sarvam quota exhausted; used demo fallback."
              : `Provider returned HTTP ${response.status}; used demo fallback.`,
      };
    }

    const rawJson: unknown = await response.json();
    const chatParsed = SarvamChatResponseSchema.safeParse(rawJson);
    if (!chatParsed.success) {
      recordProviderOutcome("demo_fallback");
      return {
        ...evaluateTeachBackDemo(lesson, explanation),
        liveVerified: false,
        errorCode: "invalid_response",
        fallbackReason: "Malformed provider chat response; used demo fallback.",
      };
    }

    const content = chatParsed.data.choices[0]?.message.content ?? "";
    let structuredJson: unknown;
    try {
      structuredJson = JSON.parse(content);
    } catch {
      recordProviderOutcome("demo_fallback");
      return {
        ...evaluateTeachBackDemo(lesson, explanation),
        liveVerified: false,
        errorCode: "invalid_response",
        fallbackReason: "Non-JSON evaluation output from provider; used demo fallback.",
      };
    }

    const evalParsed = SarvamStructuredEvalSchema.safeParse(structuredJson);
    if (!evalParsed.success) {
      recordProviderOutcome("demo_fallback");
      return {
        ...evaluateTeachBackDemo(lesson, explanation),
        liveVerified: false,
        errorCode: "invalid_response",
        fallbackReason: "Evaluation output failed schema validation; used demo fallback.",
      };
    }

    const expectedIds = lesson.rubric.map((r) => r.id);
    const rubricScoring = validateAndScoreRubric(
      expectedIds,
      evalParsed.data.rubricResults
    );
    if (!rubricScoring.valid) {
      recordProviderOutcome("demo_fallback");
      return {
        ...evaluateTeachBackDemo(lesson, explanation),
        liveVerified: false,
        errorCode: "invalid_response",
        fallbackReason: `Rubric ID validation failed (${rubricScoring.reason}); used demo fallback.`,
      };
    }

    return {
      mode: "live",
      isLive: true,
      liveVerified: true,
      score: rubricScoring.score,
      latencyMs: Date.now() - startedAt,
      requestId: chatParsed.data.id,
      usage: chatParsed.data.usage,
      rubricResults: evalParsed.data.rubricResults.map((r) => ({
        criterionId: r.criterionId,
        met: r.met,
        note: {
          en: r.note,
          hi: r.note,
          te: r.note,
        },
      })),
      summary: {
        en: evalParsed.data.summary,
        hi: evalParsed.data.summary,
        te: evalParsed.data.summary,
      },
      disclaimer: {
        en: "Evaluated by Sarvam AI.",
        hi: "Sarvam AI द्वारा मूल्यांकित।",
        te: "Sarvam AI ద్వారా మూల్యాంకనం చేయబడింది.",
      },
    };
  } catch (err) {
    const errorCode = classifyThrownError(err);
    recordProviderOutcome("demo_fallback");
    return {
      ...evaluateTeachBackDemo(lesson, explanation),
      liveVerified: false,
      errorCode,
      fallbackReason:
        errorCode === "cancelled"
          ? "Request cancelled; used demo fallback."
          : "Provider request timed out or failed; used demo fallback.",
    };
  } finally {
    cleanup();
  }
}
