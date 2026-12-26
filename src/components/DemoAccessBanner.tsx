"use client";

import { useEffect, useState } from "react";
import { Lock, LogOut, ShieldCheck, Unlock } from "lucide-react";
import type { PlatformLanguage } from "@/lib/languages";
import { toCoreLanguage } from "@/lib/locales/platform-ui";
import type { Language } from "@/lib/types";

interface DemoAccessBannerProps {
  language: PlatformLanguage;
}

interface AuthStatus {
  authorized: boolean;
  demoAuthConfigured: boolean;
  killSwitchActive: boolean;
  liveAvailable: boolean;
  liveBudget: {
    used: number;
    limit: number;
    remaining: number;
  };
}

const COPY: Record<
  Language,
  {
    demoTitle: string;
    demoDesc: string;
    liveTitle: string;
    liveDesc: (remaining: number, limit: number) => string;
    killSwitchDesc: string;
    unlockBtn: string;
    signOutBtn: string;
    placeholder: string;
    submitBtn: string;
    invalidMsg: string;
  }
> = {
  en: {
    demoTitle: "Demo Mode Active",
    demoDesc:
      "Unlimited offline lessons, playgrounds, quizzes, and demo teach-back feedback. Live Sarvam AI is restricted to authorized demo sessions.",
    liveTitle: "Protected Live Sarvam Mode",
    liveDesc: (rem, limit) =>
      `Authorized session active (${rem}/${limit} global live calls remaining).`,
    killSwitchDesc:
      "Emergency kill switch is active — all live Sarvam calls are paused.",
    unlockBtn: "Demo Access Code",
    signOutBtn: "Lock Live Mode",
    placeholder: "Enter demo access code",
    submitBtn: "Unlock",
    invalidMsg: "Unable to unlock live mode. Check the access code.",
  },
  hi: {
    demoTitle: "डेमो मोड सक्रिय",
    demoDesc:
      "असीमित ऑफ़लाइन पाठ, प्लेग्राउंड, क्विज़ और डेमो फ़ीडबैक। लाइव Sarvam AI केवल अधिकृत डेमो सत्रों के लिए है।",
    liveTitle: "संरक्षित लाइव Sarvam मोड",
    liveDesc: (rem, limit) =>
      `अधिकृत सत्र सक्रिय (${rem}/${limit} लाइव कॉल शेष)।`,
    killSwitchDesc:
      "आपातकालीन किल स्विच सक्रिय है — सभी लाइव Sarvam कॉल रुकी हुई हैं।",
    unlockBtn: "डेमो एक्सेस कोड",
    signOutBtn: "लाइव मोड लॉक करें",
    placeholder: "डेमो एक्सेस कोड दर्ज करें",
    submitBtn: "अनलॉक",
    invalidMsg: "लाइव मोड अनलॉक नहीं हो सका। एक्सेस कोड जाँचें।",
  },
  te: {
    demoTitle: "డెమో మోడ్ యాక్టివ్",
    demoDesc:
      "అపరిమిత ఆఫ్‌లైన్ పాఠాలు, ప్లేగ్రౌండ్స్, క్విజ్‌లు మరియు డెమో ఫీడ్‌బ్యాక్. లైవ్ Sarvam AI కేవలం అనుమతి ఉన్న డెమో సెషన్లకు మాత్రమే.",
    liveTitle: "సురక్షిత లైవ్ Sarvam మోడ్",
    liveDesc: (rem, limit) =>
      `అనుమతించబడిన సెషన్ యాక్టివ్ (${rem}/${limit} లైవ్ కాల్స్ మిగిలి ఉన్నాయి).`,
    killSwitchDesc:
      "ఎమర్జెన్సీ కిల్ స్విచ్ యాక్టివ్‌లో ఉంది — అన్ని లైవ్ Sarvam కాల్స్ నిలిపివేయబడ్డాయి.",
    unlockBtn: "డెమో యాక్సెస్ కోడ్",
    signOutBtn: "లైవ్ మోడ్ లాక్ చేయండి",
    placeholder: "డెమో యాక్సెస్ కోడ్ నమోదు చేయండి",
    submitBtn: "అన్‌లాక్",
    invalidMsg: "లైవ్ మోడ్ అన్‌లాక్ కాలేదు. కోడ్‌ను తనిఖీ చేయండి.",
  },
};

export function DemoAccessBanner({ language }: DemoAccessBannerProps) {
  const c = COPY[toCoreLanguage(language)];
  const [status, setStatus] = useState<AuthStatus | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function refreshStatus() {
    try {
      const res = await fetch("/api/demo-auth", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as AuthStatus;
      setStatus(data);
    } catch {
      // Leave banner in default demo state if endpoint unavailable
    }
  }

  useEffect(() => {
    void refreshStatus();
  }, []);

  async function handleUnlock(e: React.FormEvent) {
    e.preventDefault();
    if (!code.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/demo-auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accessCode: code.trim() }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? c.invalidMsg);
        return;
      }
      setCode("");
      setShowForm(false);
      await refreshStatus();
    } catch {
      setError(c.invalidMsg);
    } finally {
      setBusy(false);
    }
  }

  async function handleSignOut() {
    setBusy(true);
    try {
      await fetch("/api/demo-auth", { method: "DELETE" });
      await refreshStatus();
    } finally {
      setBusy(false);
    }
  }

  const isLiveAuthorized = Boolean(
    status?.authorized && status?.liveAvailable && !status?.killSwitchActive
  );

  return (
    <div
      className={`rounded-xl border px-4 py-3 text-xs ${
        isLiveAuthorized
          ? "border-forest-border bg-forest-soft/70 text-forest"
          : "border-paper-border bg-paper-muted/70 text-ink-muted"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-start gap-2">
          {isLiveAuthorized ? (
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
          ) : (
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-ochre" aria-hidden="true" />
          )}
          <div>
            <p className="font-semibold text-ink">
              {isLiveAuthorized ? c.liveTitle : c.demoTitle}
            </p>
            <p className="mt-0.5 leading-relaxed">
              {status?.killSwitchActive
                ? c.killSwitchDesc
                : isLiveAuthorized && status
                  ? c.liveDesc(status.liveBudget.remaining, status.liveBudget.limit)
                  : c.demoDesc}
            </p>
          </div>
        </div>

        {status?.demoAuthConfigured && !status.killSwitchActive && (
          isLiveAuthorized || status.authorized ? (
            <button
              type="button"
              disabled={busy}
              onClick={handleSignOut}
              className="inline-flex items-center gap-1 rounded-md border border-paper-border bg-paper-card px-2.5 py-1.5 font-semibold text-ink hover:border-terracotta"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{c.signOutBtn}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowForm((v) => !v)}
              className="inline-flex items-center gap-1 rounded-md border border-paper-border bg-paper-card px-2.5 py-1.5 font-semibold text-ink hover:border-terracotta"
            >
              <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{c.unlockBtn}</span>
            </button>
          )
        )}
      </div>

      {showForm && !status?.authorized && (
        <form onSubmit={handleUnlock} className="mt-3 flex flex-wrap gap-2">
          <input
            type="password"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder={c.placeholder}
            aria-label={c.placeholder}
            autoComplete="off"
            className="min-w-[180px] flex-1 rounded-md border border-paper-border bg-paper-card px-3 py-1.5 text-xs text-ink"
          />
          <button
            type="submit"
            disabled={busy || !code.trim()}
            className="rounded-md bg-terracotta px-3 py-1.5 font-semibold text-white hover:bg-terracotta-hover disabled:opacity-50"
          >
            {c.submitBtn}
          </button>
          {error && (
            <p className="w-full font-medium text-terracotta" role="alert">
              {error}
            </p>
          )}
        </form>
      )}
    </div>
  );
}
