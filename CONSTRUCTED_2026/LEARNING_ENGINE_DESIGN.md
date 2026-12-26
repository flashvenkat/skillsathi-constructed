# Learning Engine Design — SkillSathi Learning Intelligence Edition

**Date**: December 26, 2026  

---

## 1. Closed-Loop 10-Step Pedagogical Workflow

1. **Diagnose Existing Knowledge**: 3-question Diagnostic Pre-Check (`foundational` + `applied` items) with optional Concept Hints (tracked honestly as `hintsUsed`).
2. **Identify Conceptual Misconceptions**: Deterministic + Prism-backed misconception detector flags specific domain errors (e.g., `ohms_resistance_increases_current`, `ohms_current_consumed`, `ohms_voltage_current_confused`, `ohms_unit_mismatch`, `chmod_777_overprivilege`, `eval_arbitrary_code`).
3. **Construct Explainable Learning Plan**: Prerequisite Concept Graph maps each gap/misconception to an ordered remediation path with 6 explicit fields:
   - `detectedGap`
   - `evidenceFromResponse`
   - `conceptRequiringRevision`
   - `recommendedActivity`
   - `selectionReason`
   - `masteryCriteria`
4. **Explain Concepts at Appropriate Level**: `LessonViewer` highlights `prioritySectionIds` (*Focus First*) and de-emphasizes already-familiar concepts.
5. **Provide Interactive Experiments**: Zero-execution simulators (`OhmsLawCircuitLab`, `LinuxPermissionPlayground`, etc.) let learners test predictions (e.g., doubling $R$ at constant $V$ halves $I$).
6. **Teach-Back in Own Words**: Learner explains the concept in English, Hindi, Telugu, or 8 Indic packs via text or voice.
7. **Detect Faulty Reasoning & Anti-Gaming**:
   - Keyword-stuffing guard (`score = 0` when technical terms appear without explanatory verbs/connectors).
   - Contradiction guard (caps score `<= 33` and records active misconception).
8. **Targeted Corrective Feedback**: Selective concept-linked clearing (`active → corrected`) only occurs when a meaningful explanation (`>= 20` chars) satisfies the linked rubric criterion *or* the Transfer reassessment passes that concept.
9. **Reassess & Test Knowledge Transfer**: 5-question Lesson Quiz + 3-question **non-overlapping** Transfer Check using unfamiliar real-world scenarios.
10. **Learning Analytics & Next Action**: Distinguishes **Measured Performance** (Diagnostic %, Quiz %, Transfer %, Pre→Post Delta) from **Estimated Mastery Tier** (`Not Started` → `Lesson Viewed` → `Developing` → `Assisted (Hints Used)` → `Independent Mastery` → `Retained (Scheduled)`).

---

## 2. Ohm's Law Mathematical & Safety Contract

- **Core Equations**:
  - Current: $I = \frac{V}{R}$ (displayed in $\text{A}$ and $\text{mA}$, where $1\ \text{A} = 1000\ \text{mA}$)
  - Power: $P = V \cdot I = \frac{V^2}{R}$ (displayed in $\text{W}$ and $\text{mW}$)
- **Invalid & Boundary Input Handling**:
  - $R \le 0$: Explicitly blocked with a **Short-Circuit / Zero-Resistance Hazard** warning ($I \to \infty$ in ideal model); never divides by zero or returns `Infinity`/`NaN`.
  - Non-finite or negative $V$ / $R$: Clamped or rejected with clear validation feedback.
  - High-current warning ($I > 0.5\ \text{A}$ on standard $0.25\ \text{W}$ bench resistor): Displays realistic component power dissipation warning ($P = I^2 R$).
