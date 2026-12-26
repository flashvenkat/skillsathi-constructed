"use client";

import { Globe } from "lucide-react";
import { LANGUAGE_REGISTRY, type PlatformLanguage } from "@/lib/languages";

interface LanguageSelectorProps {
  language: PlatformLanguage;
  label: string;
  onChange: (lang: PlatformLanguage) => void;
}

const CORE_PILLS: { value: PlatformLanguage; nativeLabel: string; ariaLabel: string }[] = [
  { value: "en", nativeLabel: "EN", ariaLabel: "English" },
  { value: "hi", nativeLabel: "हिन्दी", ariaLabel: "हिन्दी" },
  { value: "te", nativeLabel: "తెలుగు", ariaLabel: "తెలుగు" },
];

export function LanguageSelector({
  language,
  label,
  onChange,
}: LanguageSelectorProps) {
  const isExtended = language !== "en" && language !== "hi" && language !== "te";

  return (
    <div
      className="flex flex-wrap items-center gap-2"
      role="group"
      aria-label={label}
    >
      <span className="hidden text-xs font-medium uppercase tracking-wide text-ink-muted sm:inline">
        {label}
      </span>

      <div className="inline-flex rounded-lg border border-paper-border bg-paper-muted p-0.5">
        {CORE_PILLS.map((opt) => {
          const active = language === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange(opt.value)}
              aria-label={opt.ariaLabel}
              aria-pressed={active}
              className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors sm:px-3 sm:text-sm ${
                active
                  ? "border border-paper-border bg-paper-card text-terracotta shadow-sm"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              {opt.nativeLabel}
            </button>
          );
        })}
      </div>

      <label className="relative inline-flex items-center">
        <span className="sr-only">Select from 10 Indian languages plus English</span>
        <Globe
          className="pointer-events-none absolute left-2 h-3.5 w-3.5 text-terracotta"
          aria-hidden="true"
        />
        <select
          data-testid="platform-language-select"
          aria-label="All 11 languages"
          value={language}
          onChange={(e) => onChange(e.target.value as PlatformLanguage)}
          className={`min-w-[190px] w-auto max-w-[260px] rounded-lg border py-1.5 pl-7 pr-7 text-xs font-semibold transition-colors sm:min-w-[215px] sm:text-sm ${
            isExtended
              ? "border-terracotta bg-terracotta-soft text-terracotta shadow-sm"
              : "border-paper-border bg-paper-card text-ink hover:border-ink-subtle"
          }`}
        >
          {LANGUAGE_REGISTRY.map((lang) => (
            <option key={lang.code} value={lang.code}>
              {lang.nativeName} ({lang.nameEn})
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
