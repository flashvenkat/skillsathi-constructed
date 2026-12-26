# Evaluation Methodology — ConstructEd 2026

**Dataset**: `CONSTRUCTED_2026/benchmark_cases.json` (`36` synthetic benchmark cases)  
**Runner**: `scripts/run-constructed-benchmark.ts`  
**Important Disclosure**: All 36 cases are **synthetic benchmark cases** designed to verify deterministic software behavior, misconception detection, anti-gaming guards, mathematical correctness, and recommendation logic. **No human-participant efficacy study has been conducted.**

---

## 1. Baseline vs. Proposed System

- **Baseline (Naive Keyword-Overlap / Direct-Answer Heuristic)**: Awards rubric credit whenever a response contains any rubric stem, with no anti-keyword-stuffing guard and no misconception/contradiction detection.
- **Proposed (SkillSathi Learning Intelligence Engine)**: Combines `evaluateTeachBackDemo` (explanatory connector check + domain contradiction caps), `evaluateWithPrism` (demo-heuristic misconception classifier), `computeOhmsLaw` (SI math + $0\ \Omega$ / `NaN` guards), `buildAdaptivePlan`, and `buildExplainableRecommendations`.

---

## 2. Evaluation Dimensions

1. **Teach-Back & Anti-Gaming (`26` cases)**: Correct EN/Hinglish/Telenglish explanations, partial explanations, 7 domain misconceptions, 4 keyword-stuffing attempts, and 4 ambiguous/vague responses.
2. **Misconception Detection (`7` positive + `19` negative cases)**: True positives (TP), false positives (FP), false negatives (FN).
3. **Mathematical & Circuit Safety (`5` cases)**: $I = V/R$, $P = VI$, $0.25\text{ W}$ thermal limit, $0\ \Omega$ short-circuit hazard.
4. **Adaptive & Explainable Recommendations (`5` cases)**: Mapping missed diagnostic `conceptId` → `linkedSectionId` and appropriate `targetTab`.
