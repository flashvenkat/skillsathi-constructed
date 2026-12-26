/**
 * Client-safe offline sample study notes for Study Studio demo mode.
 * Zero server/Node.js imports.
 */

export interface SampleStudyNote {
  id: string;
  title: string;
  language: "en" | "hi";
  pageCount: number;
  markdown: string;
}

export const OFFLINE_SAMPLE_STUDY_NOTES: readonly SampleStudyNote[] = [
  {
    id: "sample-linux-acl",
    title: "Linux Permissions Cheat Sheet (Sample Note)",
    language: "en",
    pageCount: 1,
    markdown:
      "# Linux File Permissions\n- Owner (u), Group (g), Others (o)\n- Read r=4, Write w=2, Execute x=1\n- Secret keys use `chmod 600`; shared read-only team configs use `chmod 640`.\n- Directories require `x` (traverse) along with `w` to create or delete entries.",
  },
  {
    id: "sample-python-safety",
    title: "Python Safe Parsing Notes (Sample Note)",
    language: "hi",
    pageCount: 1,
    markdown:
      "# Python Input Validation\n- `eval()` का उपयोग कभी न करें।\n- पहले `strip()` और `int()` से टाइप जाँचें और `ValueError` हैंडल करें।\n- हमेशा सीमा जाँच (range check) और allowlist लागू करें।",
  },
] as const;
