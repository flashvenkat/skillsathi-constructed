"use client";

import { useState } from "react";
import {
  BookOpen,
  FileText,
  Loader2,
  Search,
  Sparkles,
  Upload,
  ArrowRight,
  Globe,
} from "lucide-react";
import { OFFLINE_SAMPLE_STUDY_NOTES } from "@/lib/study-samples";
import { PLATFORM_LOCALE_SUMMARIES } from "@/lib/locales/registry";
import { toCoreLanguage } from "@/lib/locales/platform-ui";
import type { PlatformLanguage } from "@/lib/languages";
import type { ExtractedConcept, NoteChunk } from "@/lib/study-studio";
import type { Lesson } from "@/lib/types";

interface StudyStudioProps {
  language: PlatformLanguage;
  onLaunchLesson: (lesson: Lesson) => void;
  initialTitle?: string;
  initialMarkdown?: string;
}

export function StudyStudio({
  language,
  onLaunchLesson,
  initialTitle = "",
  initialMarkdown = "",
}: StudyStudioProps) {
  const [title, setTitle] = useState(initialTitle);
  const [markdown, setMarkdown] = useState(initialMarkdown);
  const [parseNotice, setParseNotice] = useState<string | null>(null);
  const [isParsing, setIsParsing] = useState(false);

  const [query, setQuery] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisMode, setAnalysisMode] = useState<"demo" | "live" | null>(null);
  const [analysisNotice, setAnalysisNotice] = useState<string | null>(null);
  const [chunks, setChunks] = useState<NoteChunk[]>([]);
  const [concepts, setConcepts] = useState<ExtractedConcept[]>([]);
  const [matches, setMatches] = useState<Array<{ id: string; label: string; score: number }>>([]);

  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedLesson, setGeneratedLesson] = useState<Lesson | null>(null);
  const [genNotice, setGenNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleLoadSample(sampleId: string) {
    setIsParsing(true);
    setError(null);
    setParseNotice(null);
    setChunks([]);
    setConcepts([]);
    setGeneratedLesson(null);
    try {
      const res = await fetch("/api/notes/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sampleId }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        title?: string;
        markdown?: string;
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setError(data.error ?? data.message ?? "Could not load sample note.");
        return;
      }
      setTitle(data.title ?? "Sample Study Notes");
      setMarkdown(data.markdown ?? "");
      setParseNotice(data.message ?? "Sample loaded.");
    } catch {
      setError("Network error while loading sample note.");
    } finally {
      setIsParsing(false);
    }
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsParsing(true);
    setError(null);
    setParseNotice(null);
    setChunks([]);
    setConcepts([]);
    setGeneratedLesson(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/notes/parse", { method: "POST", body: form });
      const data = (await res.json()) as {
        ok?: boolean;
        title?: string;
        markdown?: string | null;
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.markdown) {
        setParseNotice(
          data.message ??
            data.error ??
            "Document AI live parsing is disabled. Use a sample note or .txt/.md file."
        );
        return;
      }
      setTitle(data.title ?? file.name);
      setMarkdown(data.markdown);
      setParseNotice(data.message ?? "Notes parsed.");
    } catch {
      setError("Network error while uploading study notes.");
    } finally {
      setIsParsing(false);
      e.target.value = "";
    }
  }

  async function handleAnalyze() {
    if (!markdown.trim()) return;
    setIsAnalyzing(true);
    setError(null);
    setAnalysisNotice(null);
    try {
      const res = await fetch("/api/notes/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          markdown: markdown.trim(),
          query: query.trim() || undefined,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        mode?: "demo" | "live";
        chunks?: NoteChunk[];
        concepts?: ExtractedConcept[];
        semanticMatches?: Array<{ id: string; label: string; score: number }>;
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Analysis failed.");
        return;
      }
      setChunks(data.chunks ?? []);
      setConcepts(data.concepts ?? []);
      setMatches(data.semanticMatches ?? []);
      setAnalysisMode(data.mode ?? "demo");
      setAnalysisNotice(data.message ?? null);
    } catch {
      setError("Network error while analyzing notes.");
    } finally {
      setIsAnalyzing(false);
    }
  }

  async function handleGenerateLesson() {
    if (!markdown.trim()) return;
    setIsGenerating(true);
    setError(null);
    setGenNotice(null);
    try {
      const res = await fetch("/api/notes/generate-lesson", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim() || "Custom Study Notes",
          markdown: markdown.trim(),
          language: toCoreLanguage(language),
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        lesson?: Lesson;
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.lesson) {
        setError(data.error ?? "Lesson generation failed.");
        return;
      }
      setGeneratedLesson(data.lesson);
      setGenNotice(data.message ?? "Lesson ready.");
    } catch {
      setError("Network error while generating lesson.");
    } finally {
      setIsGenerating(false);
    }
  }

  const gapCount = concepts.filter((c) => c.status === "gap").length;
  const coveredCount = concepts.filter((c) => c.status === "covered").length;

  return (
    <div className="space-y-6">
      {/* Header & Sample Notes */}
      <section className="rounded-xl border border-paper-border bg-paper-card p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-bold text-ink">Study Studio</h2>
              <span className="rounded-full border border-ochre-border bg-ochre-soft px-2.5 py-0.5 text-xs font-semibold text-ochre">
                Demo Mode · Offline Sample Workflow
              </span>
            </div>
            <p className="mt-1.5 text-sm text-ink-muted">
              Upload PDF, PNG, JPEG, or Markdown notes → extract cited concepts &amp; knowledge
              gaps → generate a grounded micro-lesson, 5-question quiz, and teach-back rubric.
            </p>
          </div>
        </div>

        {/* Upload + Samples */}
        <div className="mt-5 grid min-w-0 gap-3 sm:grid-cols-2">
          <label className="flex min-w-0 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-paper-border bg-paper px-4 py-5 text-center transition-colors hover:border-terracotta">
            <Upload className="h-5 w-5 text-terracotta" aria-hidden="true" />
            <span className="mt-2 text-sm font-semibold text-ink">
              Upload Study Notes
            </span>
            <span className="mt-0.5 text-xs text-ink-subtle">
              PDF / PNG / JPEG (Document AI, ≤ 5 MB) or .txt / .md (local, ₹0)
            </span>
            <input
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.txt,.md"
              onChange={handleFileUpload}
              className="sr-only"
              aria-label="Upload study notes file"
            />
          </label>

          <div className="min-w-0 rounded-xl border border-paper-border bg-paper p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-subtle">
              Try Offline Sample Notes (₹0 Credits)
            </p>
            <div className="mt-2.5 space-y-2">
              {OFFLINE_SAMPLE_STUDY_NOTES.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  title={sample.title}
                  onClick={() => handleLoadSample(sample.id)}
                  disabled={isParsing}
                  className="flex w-full items-center gap-2 rounded-lg border border-paper-border bg-paper-card px-3 py-2 text-left text-xs font-semibold text-ink transition-colors hover:border-terracotta hover:text-terracotta disabled:opacity-50"
                >
                  <FileText className="h-3.5 w-3.5 shrink-0 text-terracotta" aria-hidden="true" />
                  <span className="truncate">{sample.title}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div aria-live="polite">
          {parseNotice && (
            <p role="status" className="mt-3 text-xs font-medium text-ochre">
              {parseNotice}
            </p>
          )}
        </div>

        {/* Editable Parsed Notes */}
        <div className="mt-5 space-y-3">
          <div>
            <label htmlFor="studio-title" className="text-xs font-semibold text-ink">
              Lesson Title
            </label>
            <input
              id="studio-title"
              type="text"
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Operating Systems File Security Notes"
              className="mt-1 w-full rounded-lg border border-paper-border bg-paper px-3.5 py-2 text-sm text-ink"
            />
          </div>
          <div>
            <label htmlFor="studio-notes" className="text-xs font-semibold text-ink">
              Parsed Study Notes (Editable Markdown)
            </label>
            <textarea
              id="studio-notes"
              rows={5}
              maxLength={15000}
              value={markdown}
              onChange={(e) => setMarkdown(e.target.value)}
              placeholder="Load a sample note, upload a file, or paste your notes here..."
              className="mt-1 w-full rounded-lg border border-paper-border bg-paper px-3.5 py-2.5 font-mono text-xs text-ink"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-subtle"
                aria-hidden="true"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Optional semantic query (e.g., chmod 600 secrets)"
                aria-label="Semantic search query"
                className="w-full rounded-lg border border-paper-border bg-paper pl-8 pr-3 py-2 text-xs text-ink"
              />
            </div>
            <button
              type="button"
              onClick={handleAnalyze}
              disabled={isAnalyzing || !markdown.trim()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-terracotta bg-paper-card px-4 py-2 text-xs font-semibold text-terracotta hover:bg-terracotta-soft disabled:opacity-50"
            >
              {isAnalyzing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Search className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>Analyze &amp; Find Gaps</span>
            </button>
              <button
                type="button"
                onClick={handleGenerateLesson}
                disabled={isGenerating || !markdown.trim()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-terracotta px-4 py-2 text-xs font-semibold text-white hover:bg-terracotta-hover disabled:opacity-50"
              >
                {isGenerating ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{isGenerating ? "Generating..." : "Generate Lesson & Quiz"}</span>
              </button>
              {markdown.trim().length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setTitle("");
                    setMarkdown("");
                    setQuery("");
                    setChunks([]);
                    setConcepts([]);
                    setMatches([]);
                    setGeneratedLesson(null);
                    setParseNotice(null);
                    setAnalysisNotice(null);
                    setGenNotice(null);
                    setError(null);
                  }}
                  className="rounded-lg border border-paper-border bg-paper-card px-3 py-2 text-xs font-medium text-ink-muted hover:text-ink"
                >
                  Clear Notes
                </button>
              )}
          </div>
        </div>

        {error && (
          <p
            role="alert"
            className="mt-3 rounded-lg border border-terracotta-border bg-terracotta-soft px-3.5 py-2 text-xs text-terracotta"
          >
            {error}
          </p>
        )}
      </section>

      {/* Concept Extraction & Knowledge Gaps */}
      {(chunks.length > 0 || concepts.length > 0) && (
        <section
          data-testid="studio-analysis-panel"
          className="rounded-xl border border-paper-border bg-paper-card p-5 shadow-sm sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold text-ink">
              Extracted Concepts &amp; Knowledge Gaps
            </h3>
            <span className="rounded-full border border-paper-border bg-paper-muted px-2.5 py-0.5 text-[11px] font-semibold text-ink-muted">
              {analysisMode === "live"
                ? "Live Token Factory Embeddings"
                : "Demo Lexical Similarity"}{" "}
              · {coveredCount} covered / {gapCount} gaps
            </span>
          </div>
          {analysisNotice && (
            <p className="mt-1.5 text-xs text-ink-muted">{analysisNotice}</p>
          )}
          <p className="mt-1 text-[11px] text-ink-subtle">
            <strong>COVERED</strong> matches existing SkillSathi modules; <strong>GAP</strong> marks
            new terms from your notes to prioritize during teach-back and review.
          </p>

          <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
            {concepts.map((c) => (
              <div
                key={c.id}
                className={`rounded-lg border p-3 ${
                  c.status === "covered"
                    ? "border-forest-border bg-forest-soft/50"
                    : "border-ochre-border bg-ochre-soft/50"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-ink">
                    {c.term}
                  </span>
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                      c.status === "covered"
                        ? "bg-forest text-white"
                        : "bg-ochre text-white"
                    }`}
                  >
                    {c.status}
                  </span>
                </div>
                <p className="mt-1 text-xs text-ink-muted">
                  <span className="font-semibold">[Note {c.sourceChunkId}]</span>{" "}
                  {c.excerpt}
                </p>
              </div>
            ))}
          </div>

          {query.trim() && matches.length > 0 && (
            <div className="mt-4 rounded-lg border border-paper-border bg-paper p-3">
              <p className="text-xs font-semibold text-ink">
                Top Matching Sections for &ldquo;{query.trim()}&rdquo;
              </p>
              <ul className="mt-1.5 space-y-1 text-xs text-ink-muted">
                {matches.map((m) => (
                  <li key={m.id} className="flex items-center justify-between gap-2">
                    <span>
                      <strong className="text-ink">[Note {m.id}]</strong> {m.label}
                    </span>
                    <span className="font-mono text-[11px]">{m.score.toFixed(3)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {/* Generated Lesson Preview & Launch */}
      {generatedLesson && (
        <section
          data-testid="studio-generated-lesson"
          className="rounded-xl border border-forest-border bg-forest-soft/40 p-5 shadow-sm sm:p-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1 rounded-full border border-forest-border bg-paper-card px-2.5 py-0.5 text-[11px] font-semibold text-forest">
                <BookOpen className="h-3 w-3" aria-hidden="true" />
                {generatedLesson.topic}
              </span>
              <h3 className="mt-2 text-lg font-bold text-ink">
                {generatedLesson.title.en}
              </h3>
              <p className="mt-1 text-sm text-ink-muted">
                {generatedLesson.summary.en}
              </p>
              {genNotice && (
                <p className="mt-1.5 text-xs text-ink-subtle">{genNotice}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onLaunchLesson(generatedLesson)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-terracotta px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-terracotta-hover"
            >
              <span>Launch in SkillSathi Loop</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <p className="mt-3 text-xs text-ink-muted">
            Includes <strong>{generatedLesson.sections.length} cited sections</strong>,{" "}
            <strong>{generatedLesson.rubric.length}-part teach-back rubric</strong> (voice +
            Prism), and <strong>{generatedLesson.quiz.questions.length} deterministic quiz questions</strong>{" "}
            connected to adaptive review scheduling.
          </p>
        </section>
      )}

      {/* 11-Language Readiness Matrix */}
      <section className="rounded-xl border border-paper-border bg-paper-card p-5 shadow-sm">
        <div className="flex items-center gap-2">
          <Globe className="h-4 w-4 text-terracotta" aria-hidden="true" />
          <h3 className="text-sm font-bold text-ink">
            10 Indian Languages + English Coverage
          </h3>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {PLATFORM_LOCALE_SUMMARIES.map((loc) => (
            <div
              key={loc.code}
              className={`rounded-lg border px-3 py-2 text-xs ${
                loc.status === "verified"
                  ? "border-forest-border bg-forest-soft/50"
                  : "border-paper-border bg-paper"
              }`}
            >
              <p className="font-semibold text-ink">
                {loc.nativeName}{" "}
                <span className="font-normal text-ink-subtle">({loc.nameEn})</span>
              </p>
              <p className="mt-0.5 text-[11px] text-ink-muted">
                {loc.sarvamCode} ·{" "}
                {loc.status === "verified" ? "Verified ✓" : "AI-translated ✓"}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
