# Learning Science Research & Pedagogical Foundations

**Project**: SkillSathi — Learning Intelligence Edition  
**Date**: December 26, 2026  

---

## 1. Core Educational Principles & Verified References

### 1.1 Mastery Learning
- **Principle**: Students should demonstrate conceptual mastery of foundational prerequisites before advancing, with time and corrective feedback treated as flexible rather than fixed.
- **Reference**: Bloom, B. S. (1968). *Learning for Mastery*. Evaluation Comment, 1(2), 1–12; Bloom, B. S. (1984). *The 2 Sigma Problem: The Search for Methods of Group Instruction as Effective as One-to-One Tutoring*. Educational Researcher, 13(6), 4–16.
- **Learner Problem**: Traditional courses move forward on a fixed calendar even when prerequisite concepts (e.g., $I = V/R$ causality) are unmastered.
- **Product Feature**: Diagnostic Pre-Check + Prerequisite Concept Graph + 6 Mastery Tiers (`Not Started` through `Retained`).
- **Evaluation Method**: Pre→Post Transfer delta and concept-level gap closure in `evaluation-benchmark.test.ts` and `benchmark_cases.json`.
- **Limitation**: Without a longitudinal human cohort, retention tiers are deterministic software states rather than proven long-term learning gains.

### 1.2 Formative Assessment & Diagnostic Feedback
- **Principle**: Frequent, low-stakes diagnostic assessment that identifies specific gaps and guides corrective action substantially improves learning outcomes compared to summative grading alone.
- **Reference**: Black, P., & Wiliam, D. (1998). *Inside the Black Box: Raising Standards Through Classroom Assessment*. Phi Delta Kappan, 80(2), 139–148.
- **Learner Problem**: End-of-chapter quizzes report a single percentage without explaining *which* concept failed or *why*.
- **Product Feature**: Concept-linked Diagnostic Pre-Check (`linkedSectionId`, `conceptId`) + Explainable Learning Recommendations.
- **Evaluation Method**: Precision of `gapConceptIds` and `prioritySectionIds` mapping in unit/benchmark tests.
- **Limitation**: 3-question diagnostics trade brevity for statistical reliability; deeper item banks are future work.

### 1.3 Retrieval Practice & Active Recall (Teach-Back)
- **Principle**: Actively retrieving and reconstructing knowledge in one's own words produces stronger long-term retention and transfer than passive re-reading.
- **Reference**: Roediger, H. L., & Karpicke, J. D. (2006). *Test-Enhanced Learning: Taking Memory Tests Improves Long-Term Retention*. Psychological Science, 17(3), 249–255.
- **Learner Problem**: Students memorize $V = IR$ or `chmod 640` passively and fail when asked to explain *why* in an unfamiliar scenario.
- **Product Feature**: Teach-Back panel (voice or text) requiring genuine explanatory phrasing while rejecting keyword stuffing (`score = 0`).
- **Evaluation Method**: Anti-stuffing & partial-credit accuracy across benchmark profiles.
- **Limitation**: Heuristic offline evaluation approximates semantic reasoning when `SARVAM_LIVE_ENABLED=false`.

### 1.4 Cognitive Load Theory
- **Principle**: Working memory has limited capacity; extraneous clutter should be minimized so learners can allocate germane load to schema construction.
- **Reference**: Sweller, J. (1988). *Cognitive Load During Problem Solving: Effects on Learning*. Cognitive Science, 12(2), 257–285.
- **Learner Problem**: Overwhelming learners with an entire textbook or dense unguided dashboard increases extraneous load.
- **Product Feature**: Focused Micro-Lessons highlighting only `prioritySectionIds` (*Focus First*) and clean, single-purpose interactive labs.
- **Evaluation Method**: Responsive UI audit (`320px–1920px`) and focused section highlighting tests.
- **Limitation**: Formal cognitive load surveys (e.g., NASA-TLX / Paas scale) have not been conducted with human learners.

### 1.5 Misconception Diagnosis & Transfer of Learning
- **Principle**: Learners frequently hold persistent, intuitive misconceptions (e.g., believing current is "consumed" by a resistor or that formula substitution equals physical understanding) that survive standard multiple-choice tests unless directly confronted and tested on novel transfer tasks.
- **Reference**: McDermott, L. C., & Shaffer, P. S. (1992). *Research as a guide for curriculum development: An example from introductory electricity. Part I: Investigation of student understanding*. American Journal of Physics, 60(11), 994–1003.
- **Learner Problem**: Students pass formula drills ($V = 2 \times 5 = 10\text{ V}$) while holding false causal models (e.g., *"increasing resistance increases current"*).
- **Product Feature**: Domain-specific misconception classifier + interactive `OhmsLawCircuitLab` + non-overlapping Transfer Post-Assessment.
- **Evaluation Method**: False-positive / false-negative rates on labeled misconception cases in `benchmark_cases.json`.
- **Limitation**: Synthetic benchmark cases validate software behavior, not human classroom efficacy.

### 1.6 AI Tutoring Limitations & Assessment Reliability
- **Principle**: Unconstrained LLMs can hallucinate, over-praise weak answers, or leak direct answers. Reliable educational tools must separate deterministic assessment logic from generative assistance.
- **Product Feature**: Deterministic `0/33/67/100` rubric scoring, contradiction caps (`score <= 33`), `custom_untrusted` isolation, and `SARVAM_LIVE_ENABLED=false` safe fallback.
