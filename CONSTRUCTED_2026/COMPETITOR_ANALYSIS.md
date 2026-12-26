# Competitive Landscape & Differentiation Analysis

**Project**: SkillSathi — Learning Intelligence Edition  
**Date**: December 26, 2026  

---

## 1. Competitor Overview (Publicly Documented Capabilities)

| Platform | Core Approach | Strengths | Limitations Relative to ConstructEd Problem |
| :--- | :--- | :--- | :--- |
| **ChatGPT Study Mode (OpenAI)** | Socratic mentor mode developed with learning scientists; progressive explanations, syllabi/notes upload, flashcards, mock exams | Strong conversational scaffolding; broad domain coverage | Primarily chat-first; does not enforce a deterministic pre→post transfer loop, domain-specific physics/circuit simulation, or anti-keyword-stuffing rubric scoring |
| **Google LearnLM / Gemini** | Pedagogically fine-tuned foundation models; multimodal (Gemini Live, YouTube hand-raise, camera input); RCTs with Eedi & Sierra Leone | Strong pedagogical instruction following; multimodal input | Cloud-dependent; general-purpose rather than an inspectable, deterministic concept-graph + misconception-state engine |
| **Khanmigo (Khan Academy)** | Strict zero-answer Socratic tutor tied to Khan Academy's curriculum + teacher lesson/rubric tools | Strong curriculum alignment; refuses to spoon-feed answers | Tied to Khan Academy's proprietary ecosystem; limited Indian-language offline technical lab & teach-back parity |
| **NotebookLM (Google)** | Source-grounded RAG workspace; generates flashcards, quizzes, mind maps, and audio/video overviews strictly from uploaded sources | Very low hallucination on user-supplied documents | Study/synthesis assistant rather than a diagnostic misconception engine with interactive circuit labs and transfer reassessment |
| **Quizlet / Duolingo / Coursera** | Flashcards/spaced repetition (Quizlet), gamified language drills (Duolingo), structured MOOCs + graded quizzes (Coursera) | High engagement, large content libraries, structured pacing | Primarily measure recall or multiple-choice completion; limited free-text conceptual teach-back diagnosis and misconception state tracking |

---

## 2. Differentiation Matrix (12 Dimensions)

| # | Dimension | Typical AI Tutor / MOOC | SkillSathi — Learning Intelligence Edition |
| :--- | :--- | :--- | :--- |
| 1 | **Knowledge-Gap Detection** | Optional quiz or self-reported | Mandatory 3-Q Diagnostic Pre-Check mapped 1-to-1 to `conceptId` and `linkedSectionId` |
| 2 | **Conceptual Diagnosis** | LLM chat reply | Deterministic misconception classifier (`chmod 777`, `eval()`, `HTTPS`, Ohm's Law causality/consumption/units) + `active → corrected` state |
| 3 | **Personalized Learning Plans** | Generic chat suggestions | Explicit explainable recommendation cards (*Gap → Evidence → Concept → Activity → Reason → Mastery Criteria*) + 7-Day Revision Planner |
| 4 | **Multilingual Accessibility** | Mostly English-first or cloud-paid | 10 Indian languages + English UI & offline packs (`₹0` Demo Mode, code-token masking) |
| 5 | **Reasoning-Based Assessments** | Multiple-choice or open LLM grading | Teach-Back rubric (`0/33/67/100`) with keyword-stuffing rejection (`score = 0`) + contradiction caps |
| 6 | **Adaptive Feedback** | Correct/incorrect + explanation | Selective misconception clearing + one-click jump to interactive zero-execution simulator |
| 7 | **Learning Progress Measurement** | Single quiz score / streak | Pre-Diagnostic → Quiz → Non-overlapping Transfer Post-Check + 6 Mastery Tiers (*Assisted* vs *Independent*) |
| 8 | **Explainable Recommendations** | Black-box LLM prompt | Deterministic rule trace explaining *why* an activity was chosen and *what* clears the gap |
| 9 | **Source Grounding** | Variable | Built-in vetted rubrics + isolated Study Studio (`custom_untrusted` never inflates verified mastery) |
| 10 | **Privacy** | Cloud chat history / telemetry | Zero raw audio, prose, or PII persisted; local-only numeric/ID state; server-side keys |
| 11 | **Accessibility** | Standard web | `320px–1920px` responsive, `prefers-reduced-motion`, `@media print`, keyboard-navigable |
| 12 | **Cost & Deployment** | Paid API / subscription | Runs at `₹0` in deterministic Demo Mode (`SARVAM_LIVE_ENABLED=false`) |

---

## 3. ConstructEd 2026 Gallery Note

Checked `https://constructed-2026.devpost.com/project-gallery` on December 26, 2026: the gallery is currently unpublished (*"The hackathon managers haven't published this gallery yet, but hang tight!"*). Positioning is therefore grounded in ConstructEd's official theme (*"Build beyond the right answer"*) and public edtech platforms.
