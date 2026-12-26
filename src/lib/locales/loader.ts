import type { PlatformLanguage } from "@/lib/languages";
import { isAiTranslatedLanguage, toCoreLanguage } from "@/lib/locales/platform-ui";
import type { LocalePackFile, LocalizedLessonView } from "@/lib/locales/types";
import type { Lesson, LocalizedText } from "@/lib/types";
import bnPack from "@/lib/locales/bn.json";
import guPack from "@/lib/locales/gu.json";
import knPack from "@/lib/locales/kn.json";
import mlPack from "@/lib/locales/ml.json";
import mrPack from "@/lib/locales/mr.json";
import orPack from "@/lib/locales/or.json";
import paPack from "@/lib/locales/pa.json";
import taPack from "@/lib/locales/ta.json";

const TRANSLATED_PACKS: Partial<Record<PlatformLanguage, LocalePackFile>> = {
  ta: taPack as LocalePackFile,
  kn: knPack as LocalePackFile,
  ml: mlPack as LocalePackFile,
  mr: mrPack as LocalePackFile,
  bn: bnPack as LocalePackFile,
  gu: guPack as LocalePackFile,
  pa: paPack as LocalePackFile,
  or: orPack as LocalePackFile,
};

export function getTranslatedPack(lang: PlatformLanguage): LocalePackFile | null {
  return TRANSLATED_PACKS[lang] ?? null;
}

export function getAllTranslatedPacks(): LocalePackFile[] {
  return Object.values(TRANSLATED_PACKS).filter((p): p is LocalePackFile => Boolean(p));
}

function resolveField(
  lang: PlatformLanguage,
  key: string,
  fallback: LocalizedText
): string {
  if (lang === "en" || lang === "hi" || lang === "te") {
    return fallback[lang];
  }
  const pack = TRANSLATED_PACKS[lang];
  const translated = pack?.strings[key];
  if (translated && translated.trim().length > 0) {
    return translated;
  }
  return fallback[toCoreLanguage(lang)];
}

export function resolveLessonTitle(lesson: Lesson, lang: PlatformLanguage): string {
  return resolveField(lang, `lessons.${lesson.id}.title`, lesson.title);
}

export function resolveLessonSummary(lesson: Lesson, lang: PlatformLanguage): string {
  return resolveField(lang, `lessons.${lesson.id}.summary`, lesson.summary);
}

/**
 * Builds a complete, display-ready localized view of any built-in or custom lesson
 * across all 11 platform languages (EN/HI/TE verified + 8 Sarvam Translate packs).
 * Falls back cleanly to English if a key is absent (e.g., user-generated Study Studio lessons).
 */
export function buildLocalizedLessonView(
  lesson: Lesson,
  lang: PlatformLanguage
): LocalizedLessonView {
  const p = `lessons.${lesson.id}`;
  const pack = TRANSLATED_PACKS[lang];
  const hasPackHit = Boolean(pack?.strings[`${p}.title`]);

  return {
    id: lesson.id,
    topic: lesson.topic,
    estimatedMinutes: lesson.estimatedMinutes,
    title: resolveField(lang, `${p}.title`, lesson.title),
    summary: resolveField(lang, `${p}.summary`, lesson.summary),
    teachBackPrompt: resolveField(lang, `${p}.teachBackPrompt`, lesson.teachBackPrompt),
    isAiTranslated: isAiTranslatedLanguage(lang) && hasPackHit,
    sections: lesson.sections.map((s) => ({
      id: s.id,
      title: resolveField(lang, `${p}.sections.${s.id}.title`, s.title),
      body: resolveField(lang, `${p}.sections.${s.id}.body`, s.body),
      codeExample: s.codeExample,
      codeCaption: s.codeCaption
        ? resolveField(lang, `${p}.sections.${s.id}.codeCaption`, s.codeCaption)
        : undefined,
    })),
    practicalExamples: lesson.practicalExamples.map((ex) => ({
      id: ex.id,
      title: resolveField(lang, `${p}.examples.${ex.id}.title`, ex.title),
      command: ex.command,
      explanation: resolveField(lang, `${p}.examples.${ex.id}.explanation`, ex.explanation),
    })),
    commonMistakes: lesson.commonMistakes.map((m) => ({
      id: m.id,
      mistake: resolveField(lang, `${p}.mistakes.${m.id}.mistake`, m.mistake),
      fix: resolveField(lang, `${p}.mistakes.${m.id}.fix`, m.fix),
    })),
    rubric: lesson.rubric.map((r) => ({
      id: r.id,
      title: resolveField(lang, `${p}.rubric.${r.id}.title`, r.title),
      description: resolveField(lang, `${p}.rubric.${r.id}.description`, r.description),
    })),
    quizQuestions: lesson.quiz.questions.map((q) => ({
      id: q.id,
      prompt: resolveField(lang, `${p}.quiz.${q.id}.prompt`, q.prompt),
      explanation: resolveField(lang, `${p}.quiz.${q.id}.explanation`, q.explanation),
      options: q.options.map((o) => ({
        id: o.id,
        text: resolveField(lang, `${p}.quiz.${q.id}.options.${o.id}`, o.text),
      })),
    })),
    rawLesson: lesson,
  };
}
