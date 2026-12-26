import { z } from "zod";
import { evaluateTeachBackDemo } from "@/lib/evaluate-demo";
import { validateAndScoreRubric } from "@/lib/rubric-scoring";
import {
  getSarvamApiKey,
  getSarvamConfigStatus,
  SARVAM_ENDPOINTS,
  SARVAM_LIMITS,
  SARVAM_MODELS,
} from "@/lib/sarvam/config";
import { isKillSwitchActive } from "@/lib/sarvam/demo-auth";
import { recordProviderOutcome } from "@/lib/sarvam/rate-limit";
import type { Language, Lesson, TeachBackEvaluation } from "@/lib/types";

/**
 * Sarvam Prism (POST /v2/systemone) — System-1 calibrated decision model.
 * Evaluates rubric criteria via `noul` probabilities, detects learner misconceptions
 * via `choice`, and reports a formative clarity band via `score` (0-3).
 * Never replaces the deterministic mastery engine (0 / 33 / 67 / 100).
 * NOTE: Do NOT send temperature, max_tokens, or stream to /v2/systemone (causes 422).
 */

export const PRISM_RUBRIC_THRESHOLD = 0.65;

export const MISCONCEPTION_OPTIONS = {
  "linux-permissions-01": {
    none: "No major misconception detected.",
    chmod_777_overprivilege: "Learner believes chmod 777 is safe or recommended for files/configs.",
    directory_x_missing: "Learner thinks write (w) alone suffices on directories without execute (x).",
    secret_group_readable: "Learner thinks secret files should remain group-readable (640/644).",
    rwx_reversed: "Learner swaps meanings of read (r=4), write (w=2), and execute (x=1).",
  },
  "python-validation-01": {
    none: "No major misconception detected.",
    eval_unsafe: "Learner suggests using eval() or exec() to parse user input.",
    missing_bounds: "Learner validates integer type but ignores min/max domain bounds.",
    swallow_exception: "Learner catches broad exceptions silently without safe rejection.",
  },
  "phishing-urls-01": {
    none: "No major misconception detected.",
    https_means_safe: "Learner assumes HTTPS padlock alone proves a URL is trustworthy.",
    subdomain_spoof: "Learner trusts the leftmost brand word instead of the registrable domain.",
    userinfo_redirect: "Learner misses how '@' redirects browsers to the host after '@'.",
  },
  "ohms-law-01": {
    none: "No major misconception detected.",
    ohms_resistance_increases_current: "Learner believes increasing resistance increases current at constant voltage.",
    ohms_current_consumed: "Learner believes a resistor consumes or uses up electric current.",
    ohms_voltage_current_confused: "Learner treats voltage and current as interchangeable quantities.",
    ohms_unit_mismatch: "Learner omits kΩ/mA to SI unit conversion or ignores power limits.",
  },
} as const;

export const MISCONCEPTION_TIPS: Record<string, string> = {
  none: "Great conceptual accuracy — keep explaining why each rule prevents risk.",
  chmod_777_overprivilege:
    "Tip: Avoid chmod 777. Grant only the minimum permissions needed (e.g., 600 for secrets, 640 for team configs).",
  directory_x_missing:
    "Tip: For directories, execute (x) is the search/traverse bit — you need both w and x to create or remove entries.",
  secret_group_readable:
    "Tip: Secret files (keys, tokens, .env) should generally use chmod 600 so group and others have no read access.",
  rwx_reversed:
    "Tip: Remember octal weights: r = 4 (read), w = 2 (write), x = 1 (execute). Add them per role: u, g, o.",
  eval_unsafe:
    "Tip: Never use eval() on untrusted input — it executes arbitrary code. Use int(), float(), or json.loads().",
  missing_bounds:
    "Tip: Parsing with int() is only step 1; always check business bounds (e.g., 1 <= age <= 120) or an allowlist.",
  swallow_exception:
    "Tip: Catch specific exceptions like ValueError and return a clear rejection instead of silently ignoring errors.",
  https_means_safe:
    "Tip: Phishing sites also get free HTTPS certificates. Always inspect the registrable domain before the first '/'.",
  subdomain_spoof:
    "Tip: Read right-to-left before the first '/': in login.bank.example.com, the actual owner is example.com.",
  userinfo_redirect:
    "Tip: In URLs with '@', everything before '@' is treated as userinfo — the browser actually navigates after '@'.",
  ohms_resistance_increases_current:
    "Tip: At constant voltage, current and resistance are inversely proportional (I = V / R). Doubling R halves I.",
  ohms_current_consumed:
    "Tip: Charge is conserved in a series loop — the same current enters and exits a resistor while energy dissipates as heat (P = I²R).",
  ohms_voltage_current_confused:
    "Tip: Voltage (V) is potential difference (cause); Current (I) is charge flow rate (effect). A battery can have 12 V with 0 A.",
  ohms_unit_mismatch:
    "Tip: Convert kΩ to Ω (×1000) and mA to A (÷1000) before computing I = V / R and P = VI.",
};

const PrismResponseSchema = z.object({
  id: z.string().optional(),
  request_id: z.string().optional(),
  answers: z.record(
    z.string(),
    z.object({
      noul: z.number().finite().min(0).max(1).optional(),
      choice: z.string().optional(),
      probabilities: z.record(z.string(), z.number().finite()).optional(),
      score: z.number().finite().min(0).max(10).optional(),
    })
  ),
  usage: z
    .object({
      prompt_tokens: z.number().optional(),
      total_tokens: z.number().optional(),
    })
    .optional(),
});

export interface PrismDiagnostic {
  engine: "prism" | "demo-heuristic";
  rubricProbabilities: Array<{ criterionId: string; probability: number; met: boolean }>;
  misconception: {
    code: string;
    confidence: number;
    tip: string;
  };
  clarityBand: {
    value: number; // 0..3 formative score
    max: 3;
    label: "needs_detail" | "developing" | "clear" | "excellent";
  };
}

export interface PrismEvaluateResult extends TeachBackEvaluation {
  liveVerified: boolean;
  latencyMs?: number;
  requestId?: string;
  usage?: { prompt_tokens?: number; total_tokens?: number };
  errorCode?: "auth_error" | "quota_exhausted" | "timeout" | "cancelled" | "invalid_response" | "http_error";
  fallbackReason?: string;
  diagnostic: PrismDiagnostic;
}

export interface PrismOptions {
  fetchFn?: typeof fetch;
  signal?: AbortSignal;
  apiKeyOverride?: string | null;
  liveEnabledOverride?: boolean;
  threshold?: number;
}

function clarityLabel(val: number): PrismDiagnostic["clarityBand"]["label"] {
  if (val >= 2.5) return "excellent";
  if (val >= 1.75) return "clear";
  if (val >= 0.85) return "developing";
  return "needs_detail";
}

function detectDemoMisconception(lessonId: string, explanation: string): string {
  const lower = explanation.toLowerCase();
  if (lessonId === "linux-permissions-01") {
    if (/\b777\b/.test(lower) && /(safe|good|best|recommended|always|use 777)/.test(lower)) {
      return "chmod_777_overprivilege";
    }
    if (/secret|password|key/.test(lower) && /\b644\b|\b640\b/.test(lower) && /(should|recommended|safe)/.test(lower)) {
      return "secret_group_readable";
    }
    if (/directory|folder/.test(lower) && /only write|without x|no execute/.test(lower)) {
      return "directory_x_missing";
    }
  }
  if (lessonId === "python-validation-01") {
    if (
      /\beval\s*\(/.test(lower) &&
      !/\b(never|avoid|don't|do not|unsafe|bad|instead|mat|vaddu)\b/.test(lower)
    ) {
      return "eval_unsafe";
    }
  }
  if (lessonId === "phishing-urls-01") {
    if (/https/.test(lower) && /(always safe|proves safe|means legit|guaranteed safe|guarantees[^.!?]*safe)/.test(lower)) {
      return "https_means_safe";
    }
  }
  if (lessonId === "ohms-law-01") {
    if (
      /(increas\w*\s+resistance|higher\s+resistance|more\s+resistance)[^.!?]*(increas\w*\s+current|more\s+current|higher\s+current)/.test(
        lower
      ) &&
      !/(not|never|decreas|reduc|halv)/.test(lower)
    ) {
      return "ohms_resistance_increases_current";
    }
    if (
      /(resistor|resistance)[^.!?]*(consum\w+|uses?\s+up|eats?\s+up)[^.!?]*current/.test(lower) &&
      !/(not|never|doesn't|does not|conserved)/.test(lower)
    ) {
      return "ohms_current_consumed";
    }
    if (
      (/(voltage|volt)[^.!?]*(same as|interchangeable)[^.!?]*current/.test(lower)) ||
      (/voltage\s+and\s+current\s+are\s+(the\s+same|interchangeable|equal)/.test(lower))
    ) {
      return "ohms_voltage_current_confused";
    }
  }
  return "none";
}

function buildDemoPrismResult(
  lesson: Lesson,
  explanation: string,
  extra?: Partial<Pick<PrismEvaluateResult, "errorCode" | "fallbackReason">>
): PrismEvaluateResult {
  const demo = evaluateTeachBackDemo(lesson, explanation);
  const code = detectDemoMisconception(lesson.id, explanation);
  const metCount = demo.rubricResults.filter((r) => r.met).length;
  const clarityVal = metCount;
  const tip =
    code !== "none"
      ? (MISCONCEPTION_TIPS[code] ?? MISCONCEPTION_TIPS.none!)
      : metCount === 0
        ? "No major misconception detected, but key concepts are still missing — try explaining each rubric point in your own words."
        : metCount < lesson.rubric.length
          ? `No major misconception detected (${metCount}/${lesson.rubric.length} points covered) — add the remaining point(s) highlighted below to strengthen your explanation.`
          : MISCONCEPTION_TIPS.none!;

  return {
    ...demo,
    liveVerified: false,
    ...extra,
    diagnostic: {
      engine: "demo-heuristic",
      rubricProbabilities: demo.rubricResults.map((r) => ({
        criterionId: r.criterionId,
        probability: r.met ? 0.8 : 0.2,
        met: r.met,
      })),
      misconception: {
        code,
        confidence: code === "none" ? 0.65 : 0.78,
        tip,
      },
      clarityBand: {
        value: clarityVal,
        max: 3,
        label: clarityLabel(clarityVal),
      },
    },
  };
}

export async function evaluateWithPrism(
  lesson: Lesson,
  language: Language,
  explanation: string,
  options: PrismOptions = {}
): Promise<PrismEvaluateResult> {
  const threshold = options.threshold ?? PRISM_RUBRIC_THRESHOLD;
  const status = getSarvamConfigStatus();
  const apiKey =
    options.apiKeyOverride !== undefined ? options.apiKeyOverride : getSarvamApiKey();
  const liveReady =
    options.liveEnabledOverride !== undefined
      ? options.liveEnabledOverride && Boolean(apiKey) && !isKillSwitchActive()
      : status.liveReady && !isKillSwitchActive();

  if (!liveReady || !apiKey) {
    return buildDemoPrismResult(lesson, explanation);
  }

  const misconceptionCriteria =
    MISCONCEPTION_OPTIONS[lesson.id as keyof typeof MISCONCEPTION_OPTIONS] ?? {
      none: "No major misconception detected.",
    };

  const questions: Record<string, unknown> = {};
  for (const r of lesson.rubric) {
    questions[r.id] = {
      type: "noul",
      instructions: `Does the learner accurately satisfy this rubric criterion (accept concise or EN/Indic code-mixed explanations)? ${r.title.en}: ${r.description.en}`,
    };
  }
  questions.misconception = {
    type: "choice",
    instructions: "Identify the primary conceptual misconception in the learner's explanation, if any.",
    criteria: misconceptionCriteria,
  };
  questions.clarity = {
    type: "score",
    instructions: "Rate conceptual clarity from 0 (needs detail) to 3 (excellent).",
    criteria: ["needs_detail", "developing", "clear", "excellent"],
  };

  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort(new DOMException("Prism request timed out", "TimeoutError"));
  }, SARVAM_LIMITS.prismTimeoutMs);
  const onAbort = () =>
    controller.abort(options.signal?.reason ?? new DOMException("Cancelled", "AbortError"));
  if (options.signal) {
    if (options.signal.aborted) onAbort();
    else options.signal.addEventListener("abort", onAbort, { once: true });
  }

  const fetchFn = options.fetchFn ?? fetch;
  const startedAt = Date.now();

  try {
    const response = await fetchFn(SARVAM_ENDPOINTS.prism, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "api-subscription-key": apiKey,
      },
      // Intentionally omits temperature, max_tokens, and stream (unsupported -> 422)
      body: JSON.stringify({
        model: SARVAM_MODELS.prism,
        state: {
          lessonId: lesson.id,
          lessonTitle: lesson.title.en,
          language,
          learnerExplanation: explanation,
        },
        questions,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const errorCode =
        response.status === 401 || response.status === 403
          ? "auth_error"
          : response.status === 429
            ? "quota_exhausted"
            : "http_error";
      recordProviderOutcome("demo_fallback");
      if (errorCode === "auth_error") recordProviderOutcome("auth_error");
      if (errorCode === "quota_exhausted") recordProviderOutcome("quota_exhausted");
      return buildDemoPrismResult(lesson, explanation, {
        errorCode,
        fallbackReason: `Prism returned HTTP ${response.status}; used demo fallback.`,
      });
    }

    const raw: unknown = await response.json();
    const parsed = PrismResponseSchema.safeParse(raw);
    if (!parsed.success) {
      recordProviderOutcome("demo_fallback");
      return buildDemoPrismResult(lesson, explanation, {
        errorCode: "invalid_response",
        fallbackReason: "Malformed Prism decision response; used demo fallback.",
      });
    }

    const answers = parsed.data.answers;
    const rubricProbabilities: PrismDiagnostic["rubricProbabilities"] = [];
    for (const r of lesson.rubric) {
      const prob = answers[r.id]?.noul;
      if (prob === undefined) {
        recordProviderOutcome("demo_fallback");
        return buildDemoPrismResult(lesson, explanation, {
          errorCode: "invalid_response",
          fallbackReason: `Missing Prism probability for ${r.id}; used demo fallback.`,
        });
      }
      rubricProbabilities.push({
        criterionId: r.id,
        probability: Number(prob.toFixed(4)),
        met: prob >= threshold,
      });
    }

    const scored = validateAndScoreRubric(
      lesson.rubric.map((r) => r.id),
      rubricProbabilities.map((p) => ({ criterionId: p.criterionId, met: p.met }))
    );
    if (!scored.valid) {
      recordProviderOutcome("demo_fallback");
      return buildDemoPrismResult(lesson, explanation, {
        errorCode: "invalid_response",
        fallbackReason: `Rubric validation failed (${scored.reason}); used demo fallback.`,
      });
    }

    const rawChoice = answers.misconception?.choice;
    const validChoice =
      rawChoice && rawChoice in misconceptionCriteria ? rawChoice : "none";
    const choiceConf = answers.misconception?.probabilities?.[validChoice] ?? 0.5;
    const clarityScore = Math.max(0, Math.min(3, answers.clarity?.score ?? scored.metCount));

    return {
      mode: "live",
      isLive: true,
      liveVerified: true,
      score: scored.score,
      latencyMs: Date.now() - startedAt,
      requestId: parsed.data.request_id ?? parsed.data.id,
      usage: parsed.data.usage,
      rubricResults: rubricProbabilities.map((p) => {
        const pct = Math.round(p.probability * 100);
        const note = `Calibrated confidence: ${pct}% (${p.met ? "met" : "needs review"}).`;
        return {
          criterionId: p.criterionId,
          met: p.met,
          note: { en: note, hi: note, te: note },
        };
      }),
      summary: {
        en: `Prism calibrated check: ${scored.metCount}/${lesson.rubric.length} rubric criteria met (deterministic score ${scored.score}/100).`,
        hi: `Prism कैलिब्रेटेड जाँच: ${scored.metCount}/${lesson.rubric.length} मानदंड पूरे (स्कोर ${scored.score}/100)।`,
        te: `Prism క్యాలిబ్రేటెడ్ తనిఖీ: ${scored.metCount}/${lesson.rubric.length} ప్రమాణాలు పూర్తయ్యాయి (స్కోర్ ${scored.score}/100).`,
      },
      disclaimer: {
        en: "Evaluated with Sarvam Prism calibrated probabilities; final score computed deterministically.",
        hi: "Sarvam Prism कैलिब्रेटेड संभावनाओं द्वारा मूल्यांकित; अंतिम स्कोर नियतात्मक रूप से निकाला गया।",
        te: "Sarvam Prism క్యాలిబ్రేటెడ్ సంభావ్యతలతో మూల్యాంకనం చేయబడింది; తుది స్కోర్ నిర్దిష్టంగా లెక్కించబడింది.",
      },
      diagnostic: {
        engine: "prism",
        rubricProbabilities,
        misconception: {
          code: validChoice,
          confidence: Number(choiceConf.toFixed(4)),
          tip: MISCONCEPTION_TIPS[validChoice] ?? MISCONCEPTION_TIPS.none!,
        },
        clarityBand: {
          value: Number(clarityScore.toFixed(2)),
          max: 3,
          label: clarityLabel(clarityScore),
        },
      },
    };
  } catch (err) {
    const errorCode =
      err instanceof DOMException && err.name === "TimeoutError"
        ? "timeout"
        : err instanceof DOMException && err.name === "AbortError"
          ? "cancelled"
          : "http_error";
    recordProviderOutcome("demo_fallback");
    return buildDemoPrismResult(lesson, explanation, {
      errorCode,
      fallbackReason:
        errorCode === "cancelled"
          ? "Prism request cancelled; used demo fallback."
          : "Prism request timed out or failed; used demo fallback.",
    });
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener("abort", onAbort);
  }
}
