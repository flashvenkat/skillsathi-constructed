import { z } from "zod";
import type { PlatformLanguage } from "@/lib/languages";

export const LanguageSchema = z.enum(["en", "hi", "te"]);
export type Language = z.infer<typeof LanguageSchema>;

export const LocalizedTextSchema = z.object({
  en: z.string().min(1),
  hi: z.string().min(1),
  te: z.string().min(1),
});
export type LocalizedText = z.infer<typeof LocalizedTextSchema>;

export const ReviewBandSchema = z.enum(["relearn", "consolidate", "mastered"]);
export type ReviewBand = z.infer<typeof ReviewBandSchema>;

export const ReviewStateSchema = z.object({
  lessonId: z.string().min(1),
  band: ReviewBandSchema,
  step: z.number().int().min(0),
  lastScore: z.number().finite().min(0).max(100),
  lastQuizCorrect: z.boolean(),
  reviewedAt: z.string().datetime(),
  dueAt: z.string().datetime(),
});
export type ReviewState = z.infer<typeof ReviewStateSchema>;

export const QuizOptionSchema = z.object({
  id: z.string().min(1),
  text: LocalizedTextSchema,
});
export type QuizOption = z.infer<typeof QuizOptionSchema>;

export const QuizQuestionSchema = z.object({
  id: z.string().min(1),
  prompt: LocalizedTextSchema,
  options: z.array(QuizOptionSchema).min(2),
  correctOptionId: z.string().min(1),
  explanation: LocalizedTextSchema,
});
export type QuizQuestion = z.infer<typeof QuizQuestionSchema>;

export const TeachBackRubricItemSchema = z.object({
  id: z.string().min(1),
  title: LocalizedTextSchema,
  description: LocalizedTextSchema,
  /**
   * Conceptual stems across EN/HI/TE and code-mixed variants.
   * Used only in clearly-labelled demo heuristic mode; never used to penalize concise answers.
   */
  conceptStems: z.array(z.string().min(1)).min(1),
});
export type TeachBackRubricItem = z.infer<typeof TeachBackRubricItemSchema>;

export const LessonSectionSchema = z.object({
  id: z.string().min(1),
  title: LocalizedTextSchema,
  body: LocalizedTextSchema,
  codeExample: z.string().min(1).optional(),
  codeCaption: LocalizedTextSchema.optional(),
});
export type LessonSection = z.infer<typeof LessonSectionSchema>;

export const PracticalExampleSchema = z.object({
  id: z.string().min(1),
  title: LocalizedTextSchema,
  command: z.string().min(1),
  explanation: LocalizedTextSchema,
});
export type PracticalExample = z.infer<typeof PracticalExampleSchema>;

export const CommonMistakeSchema = z.object({
  id: z.string().min(1),
  mistake: LocalizedTextSchema,
  fix: LocalizedTextSchema,
});
export type CommonMistake = z.infer<typeof CommonMistakeSchema>;

export const LessonSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  topic: z.string().min(1),
  title: LocalizedTextSchema,
  summary: LocalizedTextSchema,
  estimatedMinutes: z.number().int().positive(),
  sections: z.array(LessonSectionSchema).min(1),
  practicalExamples: z.array(PracticalExampleSchema).min(1),
  commonMistakes: z.array(CommonMistakeSchema).min(1),
  teachBackPrompt: LocalizedTextSchema,
  rubric: z.tuple([
    TeachBackRubricItemSchema,
    TeachBackRubricItemSchema,
    TeachBackRubricItemSchema,
  ]),
  quiz: z.object({
    id: z.string().min(1),
    questions: z.array(QuizQuestionSchema).length(5),
  }),
});
export type Lesson = z.infer<typeof LessonSchema>;

export type QuizAnswerStatus =
  | "correct"
  | "incorrect"
  | "missing"
  | "unknown_choice";

export interface QuizQuestionResult {
  questionId: string;
  selectedOptionId: string | null;
  correctOptionId: string;
  status: QuizAnswerStatus;
}

export interface QuizGradeResult {
  lessonId: string;
  totalQuestions: number;
  correctCount: number;
  allCorrect: boolean;
  scorePercent: number;
  questionResults: QuizQuestionResult[];
}

export interface RubricCriterionFeedback {
  criterionId: string;
  met: boolean;
  note: LocalizedText;
}

export interface TeachBackEvaluation {
  mode: "demo" | "live";
  isLive: boolean;
  score: number;
  rubricResults: RubricCriterionFeedback[];
  summary: LocalizedText;
  disclaimer: LocalizedText;
}

export interface LessonProgressRecord {
  lessonId: string;
  lastTeachBackScore: number | null;
  evaluationMode?: "demo" | "live" | null;
  evaluationTrust?: "verified_builtin" | "custom_untrusted" | null;
  lastQuizResult: {
    correctCount: number;
    totalQuestions: number;
    allCorrect: boolean;
  } | null;
  review: ReviewState;
  updatedAt: string;
}

export interface MisconceptionState {
  code: string;
  label: string;
  linkedRubricId: string;
  status: "active" | "corrected";
  detectedAt: string;
  correctedAt?: string;
  evidenceType?: "teach_back_rubric" | "transfer_check";
  repeatCount: number;
}

export interface AdaptiveHistoryEntry {
  sessionId: string;
  completedAt: string;
  diagnosticScore: number | null;
  transferScore: number | null;
  deltaPoints: number | null;
  hintsUsed: number;
}

export interface AdaptiveProgressRecord {
  lessonId: string;
  sessionId?: string;
  sessionStartedAt?: string;
  diagnosticScore: number | null;
  diagnosticMasteredConcepts: string[];
  diagnosticGapConcepts: string[];
  transferScore: number | null;
  transferMasteredConcepts: string[];
  transferGapConcepts: string[];
  misconceptionsDetected: string[];
  misconceptionsCorrected: string[];
  misconceptionStates?: MisconceptionState[];
  hintsUsed?: number;
  attempts?: number;
  history?: AdaptiveHistoryEntry[];
  updatedAt: string;
}

export interface LocalProgressStore {
  version: 1;
  language: Language;
  platformLanguage?: PlatformLanguage;
  lessons: Record<string, LessonProgressRecord>;
  adaptive?: Record<string, AdaptiveProgressRecord>;
}
