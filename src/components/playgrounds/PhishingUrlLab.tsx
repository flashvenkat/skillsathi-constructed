"use client";

import { useState } from "react";
import { CheckCircle2, GlobeLock, ShieldAlert } from "lucide-react";
import type { PlatformLanguage } from "@/lib/languages";
import { getPlatformUiStrings, toCoreLanguage } from "@/lib/locales/platform-ui";
import type { Language } from "@/lib/types";

interface PhishingUrlLabProps {
  language: PlatformLanguage;
}

interface UrlCase {
  id: string;
  displayUrl: string;
  registrableDomain: string;
  verdict: "safe" | "phishing";
  reason: Record<Language, string>;
}

const URL_CASES: UrlCase[] = [
  {
    id: "case-subdomain",
    displayUrl: "https://login.mybank.verify-session.example/auth",
    registrableDomain: "verify-session.example",
    verdict: "phishing",
    reason: {
      en: "Subdomain deception: `mybank` is only a subdomain; the real owner is `verify-session.example`.",
      hi: "सबडोमेन धोखाधड़ी: `mybank` केवल सबडोमेन है; असली डोमेन `verify-session.example` है।",
      te: "సబ్‌డొమైన్ మోసం: `mybank` కేవలం సబ్‌డొమైన్; అసలు డొమైన్ `verify-session.example`.",
    },
  },
  {
    id: "case-at-trick",
    displayUrl: "https://portal.example@evil-login.example/signin",
    registrableDomain: "evil-login.example",
    verdict: "phishing",
    reason: {
      en: "`@` userinfo trick: browsers ignore `portal.example` before `@` and connect to `evil-login.example`.",
      hi: "`@` चाल: ब्राउज़र `@` से पहले के हिस्से को अनदेखा कर `evil-login.example` से जुड़ता है।",
      te: "`@` ట్రిక్: బ్రౌజర్ `@` ముందు భాగాన్ని వదిలి `evil-login.example` కు కనెక్ట్ అవుతుంది.",
    },
  },
  {
    id: "case-official",
    displayUrl: "https://student-portal.example/scholarships/status",
    registrableDomain: "student-portal.example",
    verdict: "safe",
    reason: {
      en: "Consistent domain: `student-portal.example` sits directly before the first `/` with no lookalike characters.",
      hi: "सही डोमेन: पहले `/` से ठीक पहले `student-portal.example` है और कोई नकली अक्षर नहीं है।",
      te: "సరైన డొమైన్: మొదటి `/` కు ముందు `student-portal.example` స్పష్టంగా ఉంది.",
    },
  },
  {
    id: "case-typosquat",
    displayUrl: "https://studept-p0rtal.example/reset-password",
    registrableDomain: "studept-p0rtal.example",
    verdict: "phishing",
    reason: {
      en: "Lookalike typosquatting: replaces `o` with `0` and alters spelling (`studept-p0rtal.example`).",
      hi: "मिलता-जुलता डोमेन: `o` की जगह `0` और बदली हुई वर्तनी (`studept-p0rtal.example`)।",
      te: "ఒకేలా కనిపించే డొమైన్: `o` బదులు `0` వాడారు (`studept-p0rtal.example`).",
    },
  },
];

export function PhishingUrlLab({ language }: PhishingUrlLabProps) {
  const [guesses, setGuesses] = useState<Record<string, "safe" | "phishing">>({});
  const coreLang = toCoreLanguage(language);
  const p = getPlatformUiStrings(language).playgrounds;
  const t = {
    title: p.phishTitle,
    subtitle: p.phishSubtitle,
    badge: p.phishBadge,
    safeBtn: p.phishSafeBtn,
    phishBtn: p.phishPhishBtn,
    domainLabel: p.phishDomainLabel,
    correctMsg: p.phishCorrectMsg,
    wrongMsg: p.phishWrongMsg,
  };

  return (
    <section
      aria-label={t.title}
      className="rounded-xl border border-paper-border bg-paper-card p-6 shadow-sm"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <GlobeLock className="h-5 w-5 text-terracotta" aria-hidden="true" />
            <h3 className="text-lg font-bold text-ink">{t.title}</h3>
          </div>
          <p className="mt-1 text-sm text-ink-muted">{t.subtitle}</p>
        </div>
        <span className="rounded-full border border-ochre-border bg-ochre-soft px-3 py-1 text-xs font-medium text-ochre">
          {t.badge}
        </span>
      </div>

      <div className="mt-5 space-y-4">
        {URL_CASES.map((item) => {
          const guess = guesses[item.id];
          const isCorrect = guess === item.verdict;
          return (
            <div
              key={item.id}
              className="rounded-lg border border-paper-border bg-paper p-4"
            >
              <code className="block overflow-x-auto rounded bg-[#231F1C] px-3 py-2 font-mono text-xs text-[#FAF6EE] sm:text-sm">
                {item.displayUrl}
              </code>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setGuesses((prev) => ({ ...prev, [item.id]: "safe" }))
                  }
                  aria-pressed={guess === "safe"}
                  className={`rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    guess === "safe"
                      ? "border-forest bg-forest text-white"
                      : "border-paper-border bg-paper-card text-ink-muted hover:text-ink"
                  }`}
                >
                  {t.safeBtn}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setGuesses((prev) => ({ ...prev, [item.id]: "phishing" }))
                  }
                  aria-pressed={guess === "phishing"}
                  className={`rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    guess === "phishing"
                      ? "border-terracotta bg-terracotta text-white"
                      : "border-paper-border bg-paper-card text-ink-muted hover:text-ink"
                  }`}
                >
                  {t.phishBtn}
                </button>
              </div>

              {guess && (
                <div
                  className={`mt-3 flex items-start gap-2 rounded-lg border px-3.5 py-2.5 text-xs ${
                    isCorrect
                      ? "border-forest-border bg-forest-soft/70 text-forest"
                      : "border-terracotta-border bg-terracotta-soft/70 text-terracotta"
                  }`}
                >
                  {isCorrect ? (
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0"
                      aria-hidden="true"
                    />
                  ) : (
                    <ShieldAlert
                      className="mt-0.5 h-4 w-4 shrink-0"
                      aria-hidden="true"
                    />
                  )}
                  <div className="text-ink">
                    <span className="font-semibold">
                      {isCorrect ? t.correctMsg : t.wrongMsg}{" "}
                    </span>
                    <span>{item.reason[coreLang]} </span>
                    <span className="font-mono text-[11px] text-ink-muted">
                      ({t.domainLabel} {item.registrableDomain})
                    </span>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
