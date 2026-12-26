# Jury Defence Guide & Mock Evaluation — ConstructEd 2026

**Note**: Internal self-audit scores are **estimates** for preparation, not official ConstructEd judging results.

---

## 1. Internal Rubric Self-Assessment

| Criterion (Weight) | Internal Estimate | Key Evidence | Remaining Weakness |
| :--- | :---: | :--- | :--- |
| **Educational Problem (30%)** | `26 / 30` | Peer-reviewed citations (Bloom, Black & Wiliam, Roediger & Karpicke, Sweller, McDermott & Shaffer) + concrete ECE Ohm's Law misconception scenario | No primary survey data from students yet |
| **Creativity & Originality (25%)** | `22 / 25` | Closed-loop Diagnostic → Concept Graph → Explainable Recommendations → Zero-execution Circuit Lab → Teach-Back + Anti-stuffing → Transfer Check | Heuristic offline evaluator in public Demo Mode |
| **Solution / Prototype Quality (25%)** | `22 / 25` | Full Next.js 15 app, real-time SVG Circuit Lab with $0\ \Omega$ guard, 11 languages, passing lint/typecheck/Vitest/build/E2E | Public ConstructEd deploy & video pending owner approval |
| **Evaluation & Planning (20%)** | `17 / 20` | Reproducible 36-case synthetic benchmark (`35/36`, `25/26` vs `15/26` baseline) + honest limitations | No human-participant efficacy study yet |
| **Total** | **`87 / 100`** | Strong, honest, evidence-backed prototype | — |

---

## 2. Top 10 Jury Questions & Concise Answers

1. **How is this different from ChatGPT Study Mode or Khanmigo?** — SkillSathi is not chat-first: it enforces a deterministic pre-diagnostic, an inspectable prerequisite concept graph, explainable recommendation cards, zero-execution interactive labs, anti-keyword-stuffing rubric scoring, and a non-overlapping Transfer post-check—all running offline at `₹0`.
2. **Did you build all of this during ConstructEd?** — No, and we disclose that transparently: SkillSathi 5.0 existed before ConstructEd (permitted by `/rules`). For ConstructEd 2026, we built the ECE Ohm's Law module, Circuit Lab, Prerequisite Concept Graph, Explainable Recommendations, and 36-case synthetic benchmark on an isolated branch.
3. **Why does the public demo not call live LLMs?** — To protect API keys and budgets (`₹0` public access) and guarantee zero-downtime deterministic evaluation; live Sarvam adapters remain server-side behind `SARVAM_LIVE_ENABLED`.
4. **How do you prevent students from gaming Teach-Back with buzzwords?** — `looksLikeKeywordStuffing` rejects explanations lacking genuine explanatory verbs/connectors (`score = 0`), verified `4/4` in our benchmark vs `0/4` for the naive baseline.
5. **Can a student clear a misconception just by guessing?** — No. Selective clearing requires either a `>= 20`-char Teach-Back satisfying the *linked* rubric criterion (`score >= 33`) or passing the corresponding Transfer question.
6. **What happens if a user enters `0 Ω` in the Circuit Lab?** — `computeOhmsLaw` blocks division by zero, flags a short-circuit hazard (`I → ∞`), and never returns `Infinity` or `NaN`.
7. **Have you tested this with real students?** — No. We explicitly label our 36-case evaluation as a synthetic software benchmark; a consented 10–20 student ECE pilot is our immediate post-hackathon step.
8. **How do you handle Indian languages without breaking formulas like `I = V/R`?** — Technical tokens are preserved verbatim, core EN/HI/TE content is authored directly, and the 8 additional Indic packs carry a visible `AI-translated` badge.
9. **What student data do you store?** — Zero raw audio, prose explanations, or PII are stored; only numeric scores, concept IDs, misconception flags, and timestamps stay in local browser storage.
10. **What is next after ConstructEd?** — Conduct the consented ECE pilot study, add series/parallel KVL/KCL labs, and complete native-speaker review of the 8 Indic packs.
