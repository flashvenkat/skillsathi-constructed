# System Architecture — SkillSathi Learning Intelligence Edition

**Baseline**: SkillSathi 5.0 (`49a11e4`, Next.js `15.5.31` App Router, React `19.0.0`, TypeScript `5.7.3`)  
**Branch**: `feat/constructed-2026-learning-intelligence`  

---

## 1. Architectural Principles

1. **Deterministic Assessment Core**: Scoring (`0/33/67/100`), misconception detection/clearing, prerequisite graph traversal, and pre→post transfer delta calculations run deterministically in TypeScript (`src/lib/`), independent of external LLM availability.
2. **Strict Separation of AI Assistance vs. Mastery**: External AI services (Sarvam 105B, Prism, Saaras STT, TTS, Translate, Samvaad v3) are server-side adapters behind `SARVAM_LIVE_ENABLED` and `SARVAM_KILL_SWITCH` guards. Public deployments run in `₹0` deterministic Demo Mode.
3. **Zero-Execution Interactive Simulations**: Client-side simulators (Ohm's Law Circuit Lab, Linux Permission Playground, Python Validation Simulator, Phishing URL Lab) compute exact mathematical/rule states in the browser without shell or server execution.
4. **Privacy-by-Design**: No raw learner audio or prose explanations are persisted in `localStorage` or server logs; only numeric scores, concept IDs, misconception state flags, and timestamps are stored locally.

---

## 2. System Component Diagram

```mermaid
flowchart TB
  UI["Next.js App Router UI (src/app/page.tsx + Components)"]
  UI -->|"1. Diagnostic Pre-Check"| Engine["Adaptive Engine (src/lib/adaptive/engine.ts)"]
  Engine -->|"Prerequisite Graph & Rationale"| Plan["Explainable Recommender (concept-graph.ts)"]
  Plan -->|"2. Priority Lesson Sections"| Lesson["LessonViewer + Interactive Labs"]
  Lesson -->|"Ohm's Law / Linux / Python / Phishing"| Sim["Zero-Execution Simulators"]
  UI -->|"3. Teach-Back (Voice/Text)"| Eval["Evaluation Boundary (/api/evaluate + /api/prism-evaluate)"]
  Eval -->|"Deterministic Rubric + Misconception Guard"| Rubric["rubric-scoring.ts + evaluate-demo.ts"]
  Rubric -->|"Selective Concept-Linked Clearing"| Engine
  UI -->|"4. Quiz + 5. Non-Overlapping Transfer"| Engine
  Engine -->|"Measured Delta + 6 Mastery Tiers"| Analytics["Learning Analytics & 7-Day Planner"]
```

---

## 3. Core Modules

- **Domain & Curriculum (`src/lib/lessons/`)**:
  - `ohms-law-01.ts` *(New for ConstructEd 2026)*: ECE Electrical Circuits & Ohm's Law (`V = IR`, causality $I = V/R$, series/parallel resistance behavior, power/unit safety).
  - `linux-permissions-01.ts`, `python-validation-01.ts`, `phishing-urls-01.ts` *(Preserved from V5)*.
- **Adaptive & Explainable Engine (`src/lib/adaptive/`)**:
  - `question-bank.ts`: Non-overlapping Diagnostic (3 Qs/lesson) + Transfer (3 Qs/lesson) banks.
  - `concept-graph.ts` *(New)*: Directed prerequisite DAG + explainable recommendation generator (gap, evidence, concept, activity, reason, mastery criteria).
  - `engine.ts`: Session-isolated grading (`createSessionId`), 6 Mastery Tiers, selective misconception clearing (`active → corrected`), and Learning Impact Report builder.
  - `revision-planner.ts`: Deterministic 7-day revision scheduler with Markdown/JSON/print export.
- **Interactive Playgrounds (`src/components/playgrounds/`)**:
  - `OhmsLawCircuitLab.tsx` *(New)*: Adjustable voltage ($0\text{–}24\text{ V}$) and resistance ($1\text{–}1000\ \Omega$, plus safe zero/invalid guard), real-time current ($I = V/R$ in $\text{A}$ / $\text{mA}$) and power ($P = VI$), live SVG circuit diagram with current-flow indicator, and dynamic $I\text{–}V$ / $I\text{–}R$ curve visualization.
  - `LinuxPermissionPlayground.tsx`, `PythonValidationSimulator.tsx`, `PhishingUrlLab.tsx` *(Preserved)*.
- **Evaluation & Benchmark (`src/lib/adaptive/benchmark-runner.ts`, `CONSTRUCTED_2026/benchmark_cases.json`)**:
  - Reproducible 36-case synthetic benchmark comparing **Direct-Answer Baseline** vs. **SkillSathi Diagnostic & Adaptive Workflow**.
