"use client";

import { useState } from "react";
import { ShieldAlert, Terminal } from "lucide-react";
import type { PlatformLanguage } from "@/lib/languages";
import { getPlatformUiStrings, toCoreLanguage } from "@/lib/locales/platform-ui";

interface LinuxPermissionPlaygroundProps {
  language: PlatformLanguage;
}

import type { Language } from "@/lib/types";

type Role = "owner" | "group" | "others";
type Bit = "r" | "w" | "x";

type Matrix = Record<Role, Record<Bit, boolean>>;

const INITIAL_MATRIX: Matrix = {
  owner: { r: true, w: true, x: false },
  group: { r: true, w: false, x: false },
  others: { r: false, w: false, x: false },
};

const LABELS: Record<
  Language,
  {
    title: string;
    subtitle: string;
    displayOnly: string;
    scopeHeader: string;
    roleLabels: Record<Role, string>;
    bitLabels: Record<Bit, string>;
    octalLabel: string;
    symbolicLabel: string;
    previewLabel: string;
    presetsLabel: string;
    warning777: string;
    warningSecretGroup: string;
    safeNote: string;
  }
> = {
  en: {
    title: "Interactive Linux Permission Playground",
    subtitle:
      "Toggle permissions to see real-time octal and symbolic notation.",
    displayOnly: "Display-only simulator — no shell commands are executed.",
    scopeHeader: "Scope",
    roleLabels: {
      owner: "Owner (u)",
      group: "Group (g)",
      others: "Others (o)",
    },
    bitLabels: {
      r: "Read (4)",
      w: "Write (2)",
      x: "Execute (1)",
    },
    octalLabel: "Octal Mode",
    symbolicLabel: "Symbolic",
    previewLabel: "Safe Command Preview",
    presetsLabel: "Presets",
    warning777:
      "Caution: 777 grants read, write, and execute to everyone on the system, violating least privilege.",
    warningSecretGroup:
      "Note: 640 allows group read. For secret files (API keys, private keys), prefer 600 unless group read is explicitly required.",
    safeNote:
      "Least-privilege check: directory write (w) generally also requires execute/search (x) to create or remove entries.",
  },
  hi: {
    title: "इंटरैक्टिव Linux अनुमति प्लेग्राउंड",
    subtitle:
      "रियल-टाइम octal और symbolic मान देखने के लिए अनुमतियाँ बदलें।",
    displayOnly: "केवल सिम्युलेटर — कोई भी शेल कमांड नहीं चलाया जाता।",
    scopeHeader: "दायरा",
    roleLabels: {
      owner: "Owner (u)",
      group: "Group (g)",
      others: "Others (o)",
    },
    bitLabels: {
      r: "Read (4)",
      w: "Write (2)",
      x: "Execute (1)",
    },
    octalLabel: "Octal मान",
    symbolicLabel: "Symbolic",
    previewLabel: "सुरक्षित कमांड प्रीव्यू",
    presetsLabel: "प्रीसेट",
    warning777:
      "सावधानी: 777 सिस्टम के हर उपयोगकर्ता को पढ़ना, लिखना और चलाना दे देता है।",
    warningSecretGroup:
      "नोट: 640 ग्रुप को पढ़ने देता है। गोपनीय फ़ाइलों (API कुंजी) के लिए 600 बेहतर है जब तक ग्रुप रीड ज़रूरी न हो।",
    safeNote:
      "न्यूनतम अधिकार जाँच: डायरेक्टरी में एंट्री जोड़ने/हटाने के लिए write (w) के साथ execute (x) भी ज़रूरी होता है।",
  },
  te: {
    title: "ఇంటరాక్టివ్ Linux అనుమతుల ప్లేగ్రౌండ్",
    subtitle:
      "రియల్-టైమ్ octal మరియు symbolic విలువలను చూడటానికి అనుమతులను మార్చండి.",
    displayOnly: "కేవలం సిమ్యులేటర్ — ఏ షెల్ కమాండ్ అమలు కాదు.",
    scopeHeader: "పరిధి",
    roleLabels: {
      owner: "Owner (u)",
      group: "Group (g)",
      others: "Others (o)",
    },
    bitLabels: {
      r: "Read (4)",
      w: "Write (2)",
      x: "Execute (1)",
    },
    octalLabel: "Octal విలువ",
    symbolicLabel: "Symbolic",
    previewLabel: "సురక్షిత కమాండ్ ప్రివ్యూ",
    presetsLabel: "ప్రీసెట్స్",
    warning777:
      "హెచ్చరిక: 777 సిస్టమ్‌లోని ప్రతి ఒక్కరికీ read, write, execute ఇస్తుంది.",
    warningSecretGroup:
      "గమనిక: 640 group కు చదివే అనుమతి ఇస్తుంది. రహస్య ఫైళ్లకు తప్పనిసరి అయితే తప్ప 600 వాడండి.",
    safeNote:
      "డైరెక్టరీలో ఫైళ్లు సృష్టించడానికి/తొలగించడానికి write (w) తో పాటు execute (x) కూడా అవసరం.",
  },
};

function calcOctalDigit(bits: Record<Bit, boolean>): number {
  return (bits.r ? 4 : 0) + (bits.w ? 2 : 0) + (bits.x ? 1 : 0);
}

function calcSymbolicTriplet(bits: Record<Bit, boolean>): string {
  return `${bits.r ? "r" : "-"}${bits.w ? "w" : "-"}${bits.x ? "x" : "-"}`;
}

export function LinuxPermissionPlayground({
  language,
}: LinuxPermissionPlaygroundProps) {
  const [matrix, setMatrix] = useState<Matrix>(INITIAL_MATRIX);
  const core = LABELS[toCoreLanguage(language)];
  const p = getPlatformUiStrings(language).playgrounds;
  const t = {
    ...core,
    title: p.linuxTitle,
    subtitle: p.linuxSubtitle,
    displayOnly: p.linuxDisplayOnly,
    scopeHeader: p.linuxScopeHeader,
    octalLabel: p.linuxOctalLabel,
    symbolicLabel: p.linuxSymbolicLabel,
    previewLabel: p.linuxPreviewLabel,
    presetsLabel: p.linuxPresetsLabel,
    warning777: p.linuxWarning777,
    warningSecretGroup: p.linuxWarningSecretGroup,
    safeNote: p.linuxSafeNote,
  };

  const octal = `${calcOctalDigit(matrix.owner)}${calcOctalDigit(matrix.group)}${calcOctalDigit(matrix.others)}`;
  const symbolic = `-${calcSymbolicTriplet(matrix.owner)}${calcSymbolicTriplet(matrix.group)}${calcSymbolicTriplet(matrix.others)}`;
  const activePreset =
    (["600", "640", "750", "777"] as const).find((p) => p === octal) ?? null;

  function toggle(role: Role, bit: Bit) {
    setMatrix((prev) => ({
      ...prev,
      [role]: {
        ...prev[role],
        [bit]: !prev[role][bit],
      },
    }));
  }

  function applyPreset(code: "600" | "640" | "750" | "777") {
    const parseDigit = (d: number): Record<Bit, boolean> => ({
      r: (d & 4) !== 0,
      w: (d & 2) !== 0,
      x: (d & 1) !== 0,
    });
    setMatrix({
      owner: parseDigit(Number(code[0])),
      group: parseDigit(Number(code[1])),
      others: parseDigit(Number(code[2])),
    });
  }

  return (
    <section
      aria-label={t.title}
      className="rounded-xl border border-paper-border bg-paper-card p-6 shadow-sm"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Terminal className="h-5 w-5 text-terracotta" aria-hidden="true" />
            <h3 className="text-lg font-bold text-ink">{t.title}</h3>
          </div>
          <p className="mt-1 text-sm text-ink-muted">{t.subtitle}</p>
        </div>
        <span className="rounded-full border border-ochre-border bg-ochre-soft px-3 py-1 text-xs font-medium text-ochre">
          {t.displayOnly}
        </span>
      </div>

      <div
        className="mt-4 flex flex-wrap items-center gap-2"
        data-active-preset={activePreset ?? "custom"}
      >
        <span className="text-xs font-semibold uppercase tracking-wide text-ink-subtle">
          {t.presetsLabel}:
        </span>
        {(["600", "640", "750", "777"] as const).map((preset) => {
          const isPresetActive = activePreset === preset;
          return (
            <button
              key={preset}
              type="button"
              aria-pressed={isPresetActive}
              onClick={() => applyPreset(preset)}
              className={`rounded-md border px-2.5 py-1 font-mono text-xs font-semibold transition-colors ${
                isPresetActive
                  ? "border-terracotta bg-terracotta-soft text-terracotta"
                  : "border-paper-border bg-paper text-ink-muted hover:text-ink"
              }`}
            >
              {preset}
            </button>
          );
        })}
      </div>

      <div className="mt-5 overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-paper-border text-xs uppercase tracking-wide text-ink-subtle">
              <th className="py-2 pr-4 font-semibold">{t.scopeHeader}</th>
              <th className="px-3 py-2 font-semibold">{t.bitLabels.r}</th>
              <th className="px-3 py-2 font-semibold">{t.bitLabels.w}</th>
              <th className="px-3 py-2 font-semibold">{t.bitLabels.x}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-paper-border">
            {(["owner", "group", "others"] as const).map((role) => (
              <tr key={role}>
                <td className="py-3 pr-4 font-semibold text-ink">
                  {t.roleLabels[role]}
                </td>
                {(["r", "w", "x"] as const).map((bit) => (
                  <td key={bit} className="px-3 py-3">
                    <label className="inline-flex cursor-pointer items-center gap-2">
                      <input
                        type="checkbox"
                        checked={matrix[role][bit]}
                        onChange={() => toggle(role, bit)}
                        aria-label={`${t.roleLabels[role]} ${t.bitLabels[bit]}`}
                        className="h-4 w-4 rounded accent-[#C24E2D]"
                      />
                      <span className="font-mono text-xs text-ink-muted">
                        {matrix[role][bit] ? bit : "-"}
                      </span>
                    </label>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-paper-border bg-paper p-3.5">
          <p className="text-xs font-medium text-ink-subtle">{t.octalLabel}</p>
          <p
            data-testid="linux-octal-output"
            className="mt-1 font-mono text-2xl font-bold text-terracotta"
          >
            {octal}
          </p>
        </div>
        <div className="rounded-lg border border-paper-border bg-paper p-3.5">
          <p className="text-xs font-medium text-ink-subtle">
            {t.symbolicLabel}
          </p>
          <p
            data-testid="linux-symbolic-output"
            className="mt-1 font-mono text-xl font-bold text-ink"
          >
            {symbolic}
          </p>
        </div>
        <div className="rounded-lg border border-paper-border bg-[#231F1C] p-3.5 text-[#FAF6EE]">
          <p className="text-xs font-medium text-[#DFD5C8]">
            {t.previewLabel}
          </p>
          <p className="mt-1 font-mono text-sm font-semibold">
            chmod {octal} app-config.json
          </p>
        </div>
      </div>

      {octal === "777" ? (
        <p className="mt-4 flex items-start gap-2 rounded-lg border border-terracotta-border bg-terracotta-soft px-3.5 py-2.5 text-xs font-medium text-terracotta">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{t.warning777}</span>
        </p>
      ) : octal === "640" ? (
        <p className="mt-4 rounded-lg border border-ochre-border bg-ochre-soft px-3.5 py-2.5 text-xs font-medium text-ochre">
          {t.warningSecretGroup}
        </p>
      ) : (
        <p className="mt-4 rounded-lg border border-paper-border bg-paper-muted px-3.5 py-2.5 text-xs text-ink-muted">
          {t.safeNote}
        </p>
      )}
    </section>
  );
}
