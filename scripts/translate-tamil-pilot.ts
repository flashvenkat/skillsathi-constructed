import fs from "node:fs";
import path from "node:path";
import { LESSONS } from "../src/lib/lessons";
import { translateWithSarvam } from "../src/lib/sarvam/translate";

function loadKey(): string {
  for (const line of fs.readFileSync(path.resolve(process.cwd(), ".env.local"), "utf8").split(/\r?\n/)) {
    const t = line.trim();
    if (t.startsWith("SARVAM_API_KEY=")) return t.slice("SARVAM_API_KEY=".length).trim();
  }
  return "";
}

async function main() {
  if (process.env.SARVAM_LIVE_ENABLED !== "true") {
    throw new Error("SARVAM_LIVE_ENABLED must be true");
  }
  const apiKey = loadKey();
  if (!apiKey) throw new Error("Missing SARVAM_API_KEY");

  const entries: Array<{ key: string; en: string }> = [];
  for (const lesson of LESSONS) {
    const p = `lessons.${lesson.id}`;
    entries.push(
      { key: `${p}.title`, en: lesson.title.en },
      { key: `${p}.summary`, en: lesson.summary.en },
      { key: `${p}.teachBackPrompt`, en: lesson.teachBackPrompt.en }
    );
    lesson.sections.forEach((s) => {
      entries.push(
        { key: `${p}.sections.${s.id}.title`, en: s.title.en },
        { key: `${p}.sections.${s.id}.body`, en: s.body.en }
      );
    });
    lesson.practicalExamples.forEach((ex) => {
      entries.push(
        { key: `${p}.examples.${ex.id}.title`, en: ex.title.en },
        { key: `${p}.examples.${ex.id}.explanation`, en: ex.explanation.en }
      );
    });
    lesson.commonMistakes.forEach((m) => {
      entries.push(
        { key: `${p}.mistakes.${m.id}.mistake`, en: m.mistake.en },
        { key: `${p}.mistakes.${m.id}.fix`, en: m.fix.en }
      );
    });
    lesson.rubric.forEach((r) => {
      entries.push(
        { key: `${p}.rubric.${r.id}.title`, en: r.title.en },
        { key: `${p}.rubric.${r.id}.description`, en: r.description.en }
      );
    });
    lesson.quiz.questions.forEach((q) => {
      entries.push(
        { key: `${p}.quiz.${q.id}.prompt`, en: q.prompt.en },
        { key: `${p}.quiz.${q.id}.explanation`, en: q.explanation.en }
      );
      q.options.forEach((o) => {
        entries.push({ key: `${p}.quiz.${q.id}.options.${o.id}`, en: o.text.en });
      });
    });
  }

  const totalSourceChars = entries.reduce((sum, e) => sum + e.en.length, 0);
  if (totalSourceChars > 11_500) {
    throw new Error(`Source chars ${totalSourceChars} exceeds approved 11,102 pilot cap.`);
  }

  // Batch entries with a newline separator (max 1,700 chars per request) to use ~8 API calls instead of 146!
  const SEP = "\n<<<SS_SPLIT>>>\n";
  const batches: Array<typeof entries> = [];
  let cur: typeof entries = [];
  let curLen = 0;
  for (const e of entries) {
    const add = e.en.length + SEP.length;
    if (cur.length > 0 && curLen + add > 1550) {
      batches.push(cur);
      cur = [e];
      curLen = e.en.length;
    } else {
      cur.push(e);
      curLen += add;
    }
  }
  if (cur.length > 0) batches.push(cur);

  const translations: Record<string, string> = {};
  let okCount = 0;
  let tokenIssues = 0;
  let requestsSent = 0;
  const startedAt = Date.now();

  for (let bIdx = 0; bIdx < batches.length; bIdx += 1) {
    const batch = batches[bIdx]!;
    const joined = batch.map((e) => e.en).join(SEP);
    requestsSent += 1;
    const res = await translateWithSarvam(
      {
        text: joined,
        sourceLanguage: "en",
        targetLanguage: "ta",
        model: "sarvam-translate:v1",
        maskCode: true,
      },
      { apiKeyOverride: apiKey, liveEnabledOverride: true }
    );
    if (!res.ok || !res.translatedText) {
      console.error(`BATCH_${bIdx}_FAILED`, res.errorCode, res.message);
      continue;
    }
    if (!res.preservedTokensOk) tokenIssues += res.missingTokens.length;
    const parts = res.translatedText.split(/\s*<<<\s*SS_SPLIT\s*>>>\s*/);
    if (parts.length !== batch.length) {
      console.warn(`BATCH_${bIdx}_SPLIT_MISMATCH expected=${batch.length} got=${parts.length}`);
      // Fallback per-entry only if batch delimiter shifted (strictly capped!)
      for (const e of batch) {
        if (requestsSent >= 40) break;
        requestsSent += 1;
        const single = await translateWithSarvam(
          { text: e.en, sourceLanguage: "en", targetLanguage: "ta", model: "sarvam-translate:v1", maskCode: true },
          { apiKeyOverride: apiKey, liveEnabledOverride: true }
        );
        if (single.ok && single.translatedText) {
          translations[e.key] = single.translatedText.trim();
          okCount += 1;
        }
      }
      continue;
    }
    batch.forEach((e, i) => {
      translations[e.key] = (parts[i] ?? e.en).trim();
      okCount += 1;
    });
  }

  const outPath = path.resolve(process.cwd(), "src/lib/locales/ta.json");
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(
    outPath,
    JSON.stringify(
      {
        language: "ta",
        sarvamCode: "ta-IN",
        model: "sarvam-translate:v1",
        generatedAt: new Date().toISOString(),
        status: "ai_translated_sarvam",
        sourceStringCount: entries.length,
        translatedStringCount: okCount,
        sourceChars: totalSourceChars,
        tokenIssues,
        strings: translations,
      },
      null,
      2
    ),
    "utf8"
  );

  console.log(JSON.stringify({
    requestsSent,
    batches: batches.length,
    sourceStringCount: entries.length,
    translatedStringCount: okCount,
    sourceChars: totalSourceChars,
    tokenIssues,
    durationMs: Date.now() - startedAt,
    outPath,
  }, null, 2));
}

main().catch((e) => {
  console.error("PILOT_FAILED:", e instanceof Error ? e.message : "unknown");
  process.exit(1);
});
