"use client";

import { useEffect, useState } from "react";
import { BookOpenCheck, Check, Cpu, LayoutGrid, Sparkles } from "lucide-react";
import { AdaptiveCheckPanel } from "@/components/AdaptiveCheckPanel";
import { JudgeWalkthroughBar, type WalkthroughStepId } from "@/components/JudgeWalkthroughBar";
import { LandingDashboard } from "@/components/LandingDashboard";
import { LanguageSelector } from "@/components/LanguageSelector";
import { LessonViewer } from "@/components/LessonViewer";
import { ProgressDashboard } from "@/components/ProgressDashboard";
import { QuizPanel } from "@/components/QuizPanel";
import { StudyStudio } from "@/components/StudyStudio";
import { TeachBackPanel } from "@/components/TeachBackPanel";
import { V3LabPanel, type V3Tool } from "@/components/V3LabPanel";
import {
  applyMisconceptionEvaluation,
  buildAdaptivePlan,
  clearMisconceptionsByTransfer,
  startNewDiagnosticSession,
  type AdaptiveCheckResult,
} from "@/lib/adaptive/engine";
import { LANGUAGE_BY_CODE, type PlatformLanguage } from "@/lib/languages";
import { LESSONS } from "@/lib/lessons";
import {
  buildLocalizedLessonView,
  resolveLessonSummary,
  resolveLessonTitle,
} from "@/lib/locales/loader";
import {
  getPlatformUiStrings,
  isAiTranslatedLanguage,
  toCoreLanguage,
} from "@/lib/locales/platform-ui";
import { isCustomLessonId } from "@/lib/mastery-utils";
import { scheduleReview } from "@/lib/review";
import {
  createDefaultProgressStore,
  loadProgress,
  resetProgress,
  saveProgress,
  upsertAdaptiveProgress,
  upsertLessonProgress,
} from "@/lib/storage";
import type {
  AdaptiveProgressRecord,
  Lesson,
  LessonProgressRecord,
  LocalProgressStore,
  QuizGradeResult,
  TeachBackEvaluation,
} from "@/lib/types";

type ActiveTab =
  | "dashboard"
  | "studio"
  | "v3lab"
  | "diagnostic"
  | "learn"
  | "teachBack"
  | "quiz"
  | "transfer"
  | "progress";

export default function HomePage() {
  const [platformLanguage, setPlatformLanguage] = useState<PlatformLanguage>("en");
  const [selectedLessonId, setSelectedLessonId] = useState<string>(
    LESSONS[0]?.id ?? "linux-permissions-01"
  );
  const [activeTab, setActiveTab] = useState<ActiveTab>("dashboard");
  const [studioSeed, setStudioSeed] = useState<{ title: string; markdown: string; version: number }>({
    title: "",
    markdown: "",
    version: 0,
  });
  const [store, setStore] = useState<LocalProgressStore>(() =>
    createDefaultProgressStore("en", "en")
  );
  const [customLessons, setCustomLessons] = useState<Lesson[]>([]);
  const [teachBackEval, setTeachBackEval] =
    useState<TeachBackEvaluation | null>(null);
  const [quizResult, setQuizResult] = useState<QuizGradeResult | null>(null);
  const [resetNotice, setResetNotice] = useState(false);
  const [v3InitialTool, setV3InitialTool] = useState<V3Tool>("dictate");
  const [remediationNote, setRemediationNote] = useState<string | null>(null);
  const [judgeTourOpen, setJudgeTourOpen] = useState(false);
  const [lastDiagnostic, setLastDiagnostic] = useState<AdaptiveCheckResult | null>(null);
  const [lastTransfer, setLastTransfer] = useState<AdaptiveCheckResult | null>(null);

  useEffect(() => {
    const loaded = loadProgress();
    setStore(loaded);
    setPlatformLanguage(loaded.platformLanguage ?? loaded.language);
  }, []);

  useEffect(() => {
    document.documentElement.lang = platformLanguage;
  }, [platformLanguage]);

  const allLessons = [...LESSONS, ...customLessons];
  const currentLesson =
    allLessons.find((l) => l.id === selectedLessonId) ?? LESSONS[0];

  if (!currentLesson) {
    return null;
  }

  const ui = getPlatformUiStrings(platformLanguage);
  const fontClass = LANGUAGE_BY_CODE[platformLanguage].fontClass;
  const lessonView = buildLocalizedLessonView(currentLesson, platformLanguage);
  const currentRecord = store.lessons[currentLesson.id];
  const currentAdaptive = store.adaptive?.[currentLesson.id] ?? null;
  const adaptivePlan = buildAdaptivePlan(
    currentLesson.id,
    currentAdaptive && currentAdaptive.diagnosticScore !== null
      ? {
          scorePercent: currentAdaptive.diagnosticScore,
          masteredConceptIds: currentAdaptive.diagnosticMasteredConcepts,
          gapConceptIds: currentAdaptive.diagnosticGapConcepts,
        }
      : null
  );
  const showAiTranslatedChip = isAiTranslatedLanguage(platformLanguage);

  function saveAdaptiveUpdate(
    updater: (prev: AdaptiveProgressRecord) => AdaptiveProgressRecord
  ) {
    const base: AdaptiveProgressRecord = currentAdaptive ?? {
      lessonId: currentLesson!.id,
      diagnosticScore: null,
      diagnosticMasteredConcepts: [],
      diagnosticGapConcepts: [],
      transferScore: null,
      transferMasteredConcepts: [],
      transferGapConcepts: [],
      misconceptionsDetected: [],
      misconceptionsCorrected: [],
      updatedAt: new Date().toISOString(),
    };
    const next = updater(base);
    const nextStore = upsertAdaptiveProgress({
      ...next,
      updatedAt: new Date().toISOString(),
    });
    setStore(nextStore);
  }

  function handleDiagnosticComplete(result: AdaptiveCheckResult) {
    setLastDiagnostic(result);
    // CRITICAL FIX: starting/completing a new diagnostic creates a new sessionId
    // and clears stale prior transfer results (archiving old attempts into history[]).
    setLastTransfer(null);
    const nextRecord = startNewDiagnosticSession(
      currentAdaptive,
      currentLesson!.id,
      result
    );
    const nextStore = upsertAdaptiveProgress(nextRecord);
    setStore(nextStore);
  }

  function handleTransferComplete(result: AdaptiveCheckResult) {
    setLastTransfer(result);
    saveAdaptiveUpdate((prev) => {
      const cleared = clearMisconceptionsByTransfer(prev, result.masteredConceptIds);
      return {
        ...cleared,
        transferScore: result.scorePercent,
        transferMasteredConcepts: result.masteredConceptIds,
        transferGapConcepts: result.gapConceptIds,
      };
    });
  }

  function handleHintUsed() {
    saveAdaptiveUpdate((prev) => ({
      ...prev,
      hintsUsed: (prev.hintsUsed ?? 0) + 1,
    }));
  }

  function handleMisconceptionEvent(event: {
    activeCode: string | null;
    activeLabel?: string;
    explanationLength: number;
    evaluationScore: number;
    metRubricIds: string[];
  }) {
    saveAdaptiveUpdate((prev) => applyMisconceptionEvaluation(prev, event));
  }

  function handleJudgeJump(step: WalkthroughStepId) {
    if (step === "v3lab") {
      setV3InitialTool("matrix");
    }
    setActiveTab(step);
  }

  function handleLanguageChange(nextLang: PlatformLanguage) {
    setPlatformLanguage(nextLang);
    const updated: LocalProgressStore = {
      ...store,
      language: toCoreLanguage(nextLang),
      platformLanguage: nextLang,
    };
    setStore(updated);
    saveProgress(updated);
  }

  function handleSelectLesson(lessonId: string) {
    setSelectedLessonId(lessonId);
    setTeachBackEval(null);
    setQuizResult(null);
    setLastDiagnostic(null);
    setLastTransfer(null);
    setActiveTab("learn");
  }

  function handleLaunchCustomLesson(lesson: Lesson) {
    setCustomLessons((prev) => {
      const rest = prev.filter((l) => l.id !== lesson.id);
      return [lesson, ...rest];
    });
    setSelectedLessonId(lesson.id);
    setTeachBackEval(null);
    setQuizResult(null);
    setLastDiagnostic(null);
    setLastTransfer(null);
    setActiveTab("learn");
  }

  function handleQuizGraded(result: QuizGradeResult) {
    setQuizResult(result);
    const combinedScore = teachBackEval
      ? Math.round((teachBackEval.score + result.scorePercent) / 2)
      : result.scorePercent;

    const now = new Date();
    const nextReview = scheduleReview({
      lessonId: currentLesson!.id,
      score: combinedScore,
      quizCorrect: result.allCorrect,
      previous: currentRecord?.review ?? null,
      now,
    });

    const isCustom = isCustomLessonId(currentLesson!.id);
    const record: LessonProgressRecord = {
      lessonId: currentLesson!.id,
      lastTeachBackScore: teachBackEval?.score ?? null,
      evaluationMode: teachBackEval ? (teachBackEval.isLive ? "live" : "demo") : null,
      evaluationTrust: isCustom ? "custom_untrusted" : "verified_builtin",
      lastQuizResult: {
        correctCount: result.correctCount,
        totalQuestions: result.totalQuestions,
        allCorrect: result.allCorrect,
      },
      review: nextReview,
      updatedAt: now.toISOString(),
    };

    const nextStore = upsertLessonProgress(
      record,
      toCoreLanguage(platformLanguage),
      undefined,
      platformLanguage
    );
    setStore(nextStore);
    setResetNotice(false);
  }

  function handleReset() {
    const cleared = resetProgress();
    const preservedLangStore: LocalProgressStore = {
      ...cleared,
      language: toCoreLanguage(platformLanguage),
      platformLanguage,
    };
    saveProgress(preservedLangStore);
    setStore(preservedLangStore);
    setTeachBackEval(null);
    setQuizResult(null);
    setLastDiagnostic(null);
    setLastTransfer(null);
    setResetNotice(true);
  }

  const tabs: { id: ActiveTab; label: string }[] = [
    { id: "dashboard", label: ui.dashboardTab },
    { id: "studio", label: ui.studioTab },
    { id: "v3lab", label: "AI Lab" },
    { id: "learn", label: ui.steps.learn },
    { id: "teachBack", label: ui.steps.teachBack },
    { id: "quiz", label: ui.steps.quiz },
    { id: "progress", label: ui.steps.progress },
  ];

  return (
    <div className={`min-h-screen overflow-x-hidden bg-paper text-ink ${fontClass}`}>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-terracotta focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:shadow-md"
      >
        Skip to main content
      </a>
      <header className="border-b border-paper-border bg-paper-card">
        <div className="mx-auto flex max-w-5xl flex-col gap-2.5 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setActiveTab("dashboard")}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-terracotta text-white shadow-sm"
              aria-label="SkillSathi Home"
            >
              <BookOpenCheck className="h-5 w-5" aria-hidden="true" />
            </button>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-ink">
                  SkillSathi
                </h1>
                <span className="rounded-full border border-terracotta-border bg-terracotta-soft px-2.5 py-0.5 text-xs font-medium text-terracotta">
                  {ui.hackathonBadge}
                </span>
                {showAiTranslatedChip && (
                  <span
                    data-testid="header-ai-translated-chip"
                    className="rounded-full border border-ochre-border bg-ochre-soft px-2 py-0.5 text-[11px] font-semibold text-ochre"
                  >
                    {ui.aiTranslatedBadge}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-ink-muted">{ui.appTagline}</p>
            </div>
          </div>

          <LanguageSelector
            language={platformLanguage}
            label={ui.languageLabel}
            onChange={handleLanguageChange}
          />
        </div>
      </header>

      <main id="main-content" className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
        {judgeTourOpen && (
          <JudgeWalkthroughBar
            currentTab={activeTab}
            onJump={handleJudgeJump}
            onClose={() => setJudgeTourOpen(false)}
          />
        )}

        {/* Learning Journey Navigation */}
        <nav
          aria-label="Learning journey"
          className="mb-5 grid grid-cols-2 gap-1.5 sm:mb-6 sm:flex sm:flex-wrap sm:items-stretch sm:gap-2"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            const completed =
              !active &&
              ((tab.id === "learn" && Boolean(teachBackEval || quizResult || currentRecord)) ||
                (tab.id === "teachBack" && Boolean(teachBackEval)) ||
                (tab.id === "quiz" && Boolean(quizResult || currentRecord?.lastQuizResult)) ||
                (tab.id === "progress" && Boolean(currentRecord)));
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                aria-current={active ? "step" : undefined}
                data-stage-state={active ? "active" : completed ? "completed" : "pending"}
                className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-2 text-left text-xs font-semibold transition-colors sm:flex-none sm:px-3.5 sm:py-2.5 sm:text-sm ${
                  active
                    ? "border-terracotta bg-terracotta text-white shadow-sm"
                    : completed
                      ? "border-forest-border bg-forest-soft/60 text-forest hover:border-forest"
                      : "border-paper-border bg-paper-card text-ink-muted hover:border-ink-subtle hover:text-ink"
                }`}
              >
                {tab.id === "dashboard" && (
                  <LayoutGrid className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                )}
                {tab.id === "studio" && (
                  <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                )}
                {tab.id === "v3lab" && (
                  <Cpu className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                )}
                {completed && (
                  <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                )}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Active Lesson Pill Selector when inside a lesson flow */}
        {activeTab !== "dashboard" && activeTab !== "studio" && activeTab !== "v3lab" && (
          <section aria-label={ui.lessonsHeading} className="mb-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-ink-subtle">
                {ui.lessonsHeading}:
              </span>
              {allLessons.map((lesson) => {
                const active = lesson.id === currentLesson.id;
                return (
                  <button
                    key={lesson.id}
                    type="button"
                    onClick={() => {
                      setSelectedLessonId(lesson.id);
                      setTeachBackEval(null);
                      setQuizResult(null);
                      setLastDiagnostic(null);
                      setLastTransfer(null);
                    }}
                    aria-pressed={active}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors sm:text-sm ${
                      active
                        ? "border-terracotta bg-terracotta-soft text-terracotta"
                        : "border-paper-border bg-paper-card text-ink-muted hover:text-ink"
                    }`}
                  >
                    {resolveLessonTitle(lesson, platformLanguage)}
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {activeTab === "dashboard" && (
          <LandingDashboard
            lessons={allLessons}
            language={platformLanguage}
            store={store}
            resolveTitle={(lesson) => resolveLessonTitle(lesson, platformLanguage)}
            resolveSummary={(lesson) => resolveLessonSummary(lesson, platformLanguage)}
            onSelectLesson={handleSelectLesson}
            onOpenEvidence={() => {
              setV3InitialTool("matrix");
              setActiveTab("v3lab");
            }}
            onOpenStudio={() => setActiveTab("studio")}
            onStartJudgeTour={() => {
              setJudgeTourOpen(true);
              setActiveTab("diagnostic");
            }}
          />
        )}

        {activeTab === "diagnostic" && (
          <AdaptiveCheckPanel
            key={`dx-${currentLesson.id}`}
            lessonId={currentLesson.id}
            stage="diagnostic"
            language={platformLanguage}
            existingResult={lastDiagnostic}
            onHintUsed={handleHintUsed}
            onComplete={handleDiagnosticComplete}
            onContinue={() => setActiveTab("learn")}
            continueLabel="Open Personalized Lesson"
          />
        )}

        {activeTab === "studio" && (
          <StudyStudio
            key={studioSeed.version}
            language={platformLanguage}
            initialTitle={studioSeed.title}
            initialMarkdown={studioSeed.markdown}
            onLaunchLesson={handleLaunchCustomLesson}
          />
        )}

        {activeTab === "v3lab" && (
          <V3LabPanel
            language={platformLanguage}
            initialTool={v3InitialTool}
            onOpenAppTab={(target) => setActiveTab(target)}
            onSendNotesToStudio={(title, markdown) => {
              setStudioSeed((prev) => ({ title, markdown, version: prev.version + 1 }));
              setActiveTab("studio");
            }}
          />
        )}

        {activeTab === "learn" && (
          <LessonViewer
            lessonView={lessonView}
            language={platformLanguage}
            remediationNote={remediationNote}
            onDismissRemediation={() => setRemediationNote(null)}
            adaptivePlan={adaptivePlan}
            onOpenDiagnostic={() => setActiveTab("diagnostic")}
            onContinue={() => setActiveTab("teachBack")}
          />
        )}

        {activeTab === "teachBack" && (
          <TeachBackPanel
            lessonView={lessonView}
            language={platformLanguage}
            evaluation={teachBackEval}
            onEvaluated={setTeachBackEval}
            onMisconceptionEvent={handleMisconceptionEvent}
            onContinue={() => setActiveTab("quiz")}
            onRemediateInLab={(note) => {
              setRemediationNote(note);
              setActiveTab("learn");
              window.setTimeout(() => {
                document.getElementById("interactive-playground")?.scrollIntoView({
                  behavior: "smooth",
                  block: "start",
                });
              }, 80);
            }}
          />
        )}

        {activeTab === "quiz" && (
          <QuizPanel
            lessonView={lessonView}
            language={platformLanguage}
            gradeResult={quizResult}
            onGraded={handleQuizGraded}
            onTakeTransfer={() => setActiveTab("transfer")}
            onViewProgress={() => setActiveTab("progress")}
          />
        )}

        {activeTab === "transfer" && (
          <AdaptiveCheckPanel
            key={`tr-${currentLesson.id}-${currentAdaptive?.sessionId ?? "init"}`}
            lessonId={currentLesson.id}
            stage="transfer"
            language={platformLanguage}
            existingResult={lastTransfer}
            onHintUsed={handleHintUsed}
            onComplete={handleTransferComplete}
            onContinue={() => setActiveTab("progress")}
            continueLabel="View Learning Impact Report"
          />
        )}

        {activeTab === "progress" && (
          <ProgressDashboard
            language={platformLanguage}
            lessons={allLessons}
            store={store}
            record={currentRecord}
            activeLessonId={currentLesson.id}
            resolveTitle={(lesson) => resolveLessonTitle(lesson, platformLanguage)}
            onReset={handleReset}
            resetNotice={resetNotice}
            onActionNavigate={(targetTab, targetLessonId) => {
              if (targetLessonId) setSelectedLessonId(targetLessonId);
              setActiveTab(targetTab);
            }}
          />
        )}
      </main>
    </div>
  );
}
