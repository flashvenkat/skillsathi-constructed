# Devpost Submission Copy — ConstructEd 2026

> **Approval Gate**: Do NOT submit to Devpost until Rushendra reviews and approves the final package, public repository, live link, and demo video.

---

## Project Title
**SkillSathi — Learning Intelligence Edition**

## Tagline
**Beyond correct answers. Towards real understanding.**

## Primary Track / Themes
- **Suggested Track**: App/Software Development & Machine Learning/AI Workflow
- **Themes**: Understand and Diagnose · Explain and Explore · Support and Empower

---

## Inspiration
As a B.Tech Electronics and Communication Engineering (ECE) student, I repeatedly saw classmates pass circuit quizzes by memorizing $V = IR$ while holding fundamental misconceptions—for example, believing that increasing resistance *increases* current at a fixed voltage, or that a resistor *consumes* electric current. Traditional platforms reward the final number and ignore the broken mental model behind it.

## Educational Problem
Getting a right answer on a quiz or memorizing a formula does not prove conceptual understanding, prerequisite mastery, or transfer to unfamiliar problems (Bloom, 1968; Black & Wiliam, 1998; McDermott & Shaffer, 1992). Furthermore, millions of Indian students learn technical subjects in a second or third language, compounding the barrier.

## What It Does
SkillSathi — Learning Intelligence Edition transforms passive study into a **10-step closed-loop diagnostic and adaptive workflow**:
1. **Diagnostic Pre-Check** (3 non-overlapping questions with optional, honestly tracked hints).
2. **Prerequisite Concept Knowledge Graph & Explainable Recommendations** showing *detected gap, learner evidence, concept to revise, recommended activity, pedagogical reason, and mastery criteria*.
3. **Focused Micro-Lessons** highlighting only diagnostic gap sections (*Focus First*) across **Ohm's Law (ECE)**, **Linux Permissions**, **Python Input Validation**, and **Phishing Defense**.
4. **Zero-Execution Interactive Labs**, including the new **Ohm's Law Circuit Lab** with live SVG circuit diagram, $I\text{–}R$ inverse curve, $P = VI$ thermal limits, and $0\ \Omega$ short-circuit hazard protection.
5. **Teach-Back & Misconception Classification** in **10 Indian languages + English** with anti-keyword-stuffing (`score = 0`) and contradiction caps (`score <= 33`).
6. **Selective Concept-Linked Clearing** (`active → corrected`) + **5-Q Quiz** + **3-Q Unfamiliar Transfer Assessment** + **Learning Impact Report & 7-Day Revision Plan**.

## How We Built It
- **Stack**: Next.js 15 (App Router, standalone), React 19, TypeScript, Tailwind CSS, Zod, Vitest, Playwright, and an isolated Python TTS bridge.
- **Pre-Existing Disclosure**: Built on our existing open-source **SkillSathi 5.0** baseline (`49a11e4`), extended on an isolated branch (`feat/constructed-2026-learning-intelligence`) with the ECE Ohm's Law module, interactive Circuit Lab, Prerequisite Concept Graph, Explainable Recommendations, and a 36-case synthetic evaluation benchmark.

## Evaluation & Evidence
In our reproducible **36-case synthetic benchmark** (`CONSTRUCTED_2026/benchmark_cases.json`), SkillSathi achieved **`35/36` (`97.2%`)** overall, **`25/26` (`96.2%`)** vs. **`15/26` (`57.7%`)** for a naive keyword-overlap baseline, **`100%` (`4/4`)** keyword-stuffing rejection, **`7/7` (`TP=7, FP=0, FN=0`)** misconception detection, and **`5/5`** Ohm's Law math/short-circuit safety checks in **`11.96 ms`**. *(No human-participant efficacy study has been conducted yet; all metrics are synthetic software benchmarks.)*

## Challenges, Limitations & Future Roadmap
- **Challenges**: Preventing keyword stuffing in multilingual/code-mixed explanations (`"phishing"` falsely matching `"is"` in naive substring checks) and isolating deterministic mastery from untrusted custom prompts.
- **Limitations**: No human classroom study yet; public Demo Mode runs deterministic/heuristic approximations (`SARVAM_LIVE_ENABLED=false`) to protect API credits; 8 non-core Indic packs are AI-translated pending native-speaker review.
- **Future Roadmap**: Consented 10–20 student ECE pilot study, expanded circuit topologies (series/parallel, KVL/KCL), and native-speaker review of Indic packs.

## AI Usage Disclosure
AI coding assistance (Antigravity) was used to accelerate TypeScript/React implementation, test authoring, and documentation, with all logic and benchmarks verified locally. Optional runtime Sarvam AI integrations are server-side only and disabled in public Demo Mode.
