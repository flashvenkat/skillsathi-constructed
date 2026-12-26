import { NextResponse } from "next/server";
import { z } from "zod";
import { PlatformLanguageSchema } from "@/lib/languages";
import { getSarvamConfigStatus, SARVAM_LIMITS } from "@/lib/sarvam/config";
import {
  isAuthorizedDemoRequest,
  isKillSwitchActive,
} from "@/lib/sarvam/demo-auth";
import {
  cleanupTypedStudyNotesDemo,
  dictateStudyNotesWithSarvam,
  estimateDictateCostInr,
} from "@/lib/sarvam/dictate";
import {
  checkAndAcquireRequestSlot,
  extractSessionKey,
  releaseRequestSlot,
  tryConsumeGlobalLiveCall,
} from "@/lib/sarvam/rate-limit";

const TypedCleanupSchema = z.object({
  text: z.string().trim().min(1).max(4000),
  language: PlatformLanguageSchema.optional(),
});

export async function POST(request: Request) {
  const authorized = isAuthorizedDemoRequest(request);
  const killSwitch = isKillSwitchActive();
  const liveReady = getSarvamConfigStatus().liveReady;
  const sessionKey = extractSessionKey(request);
  const contentType = request.headers.get("content-type") ?? "";

  // JSON mode: offline/demo typed study-note filler cleanup (₹0, zero fabricated transcripts!)
  if (contentType.includes("application/json")) {
    try {
      const parsed = TypedCleanupSchema.safeParse(await request.json());
      if (!parsed.success) {
        return NextResponse.json(
          { ok: false, error: "Provide 1-4000 characters of study notes to format." },
          { status: 400 }
        );
      }
      return NextResponse.json({
        ok: true,
        mode: "demo",
        isLive: false,
        authorized,
        cleanedText: cleanupTypedStudyNotesDemo(parsed.data.text),
        estimatedCostInr: 0,
        message: "Formatted typed study notes locally (₹0 credits; zero fabricated transcripts).",
      });
    } catch {
      return NextResponse.json({ ok: false, error: "Malformed JSON request." }, { status: 400 });
    }
  }

  // Multipart mode: Sarvam Dictate audio upload
  const dedupeKey = `dictate-${Date.now() % 1000}`;
  const gate = checkAndAcquireRequestSlot(sessionKey, "dictate", dedupeKey);
  if (!gate.allowed) {
    return NextResponse.json(
      { ok: false, mode: "demo", isLive: false, authorized, error: `Blocked (${gate.reason}).` },
      { status: 429 }
    );
  }

  try {
    const form = await request.formData();
    const file = form.get("file");
    const rawLang = String(form.get("language") ?? "en");
    const parsedLang = PlatformLanguageSchema.safeParse(rawLang);
    const language = parsedLang.success ? parsedLang.data : "en";
    const durationSeconds = Number(form.get("durationSeconds") ?? 0);
    const requireLive = String(form.get("requireLive") ?? "") === "true";
    const rawVocab = String(form.get("vocabulary") ?? "").trim();

    if (!(file instanceof File)) {
      return NextResponse.json(
        { ok: false, error: "Missing audio file upload." },
        { status: 400 }
      );
    }

    if (file.size <= 0 || file.size > SARVAM_LIMITS.dictateMaxBytes) {
      return NextResponse.json(
        { ok: false, error: "Audio file must be between 1 byte and 10 MB." },
        { status: 400 }
      );
    }

    let vocabulary: string[] | undefined;
    if (rawVocab) {
      vocabulary = rawVocab
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, SARVAM_LIMITS.dictateMaxVocabTerms);
    }

    if (requireLive && killSwitch) {
      return NextResponse.json(
        { ok: false, error: "Emergency kill switch is active." },
        { status: 503 }
      );
    }
    if (requireLive && (!liveReady || !authorized)) {
      return NextResponse.json(
        { ok: false, error: "Live Sarvam Dictate requires protected demo authorization." },
        { status: 403 }
      );
    }

    const canLive = !killSwitch && liveReady && authorized && tryConsumeGlobalLiveCall();
    if (requireLive && !canLive) {
      return NextResponse.json(
        { ok: false, error: "Global live call budget exhausted." },
        { status: 429 }
      );
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    const result = await dictateStudyNotesWithSarvam(
      {
        audioBytes: bytes,
        mimeType: file.type || "audio/wav",
        fileName: file.name || "dictate-note.wav",
        durationSeconds: Number.isFinite(durationSeconds) && durationSeconds > 0 ? durationSeconds : 10,
        language,
        vocabulary,
      },
      { signal: request.signal, liveEnabledOverride: canLive }
    );

    if (!result.ok && !canLive) {
      return NextResponse.json(
        {
          ...result,
          authorized,
          estimatedCostInr: estimateDictateCostInr(durationSeconds || 10),
        },
        { status: 501 }
      );
    }

    return NextResponse.json(
      { ...result, authorized },
      { status: result.ok ? 200 : 502 }
    );
  } catch {
    return NextResponse.json(
      { ok: false, mode: "demo", isLive: false, authorized, error: "Malformed Dictate upload." },
      { status: 400 }
    );
  } finally {
    releaseRequestSlot(sessionKey, "dictate", dedupeKey);
  }
}
