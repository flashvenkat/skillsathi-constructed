import type { PlatformLanguage } from "@/lib/languages";
import type { Lesson } from "@/lib/types";

export interface LocalePackFile {
  language: PlatformLanguage;
  sarvamCode: string;
  model: string;
  generatedAt: string;
  status: string;
  sourceStringCount: number;
  translatedStringCount: number;
  sourceChars: number;
  tokenIssues: number;
  mismatchBatches?: number;
  strings: Record<string, string>;
}

export interface LocalizedLessonView {
  id: string;
  topic: string;
  estimatedMinutes: number;
  title: string;
  summary: string;
  teachBackPrompt: string;
  isAiTranslated: boolean;
  sections: Array<{
    id: string;
    title: string;
    body: string;
    codeExample?: string;
    codeCaption?: string;
  }>;
  practicalExamples: Array<{
    id: string;
    title: string;
    command: string;
    explanation: string;
  }>;
  commonMistakes: Array<{
    id: string;
    mistake: string;
    fix: string;
  }>;
  rubric: Array<{
    id: string;
    title: string;
    description: string;
  }>;
  quizQuestions: Array<{
    id: string;
    prompt: string;
    explanation: string;
    options: Array<{
      id: string;
      text: string;
    }>;
  }>;
  rawLesson: Lesson;
}
