# Benchmark Results — ConstructEd 2026

**Command**: `npx tsx scripts/run-constructed-benchmark.ts`  
**Date**: December 26, 2026  
**Environment**: Windows, Node.js `v24.12.0`, `SARVAM_LIVE_ENABLED=false` (Demo Mode)  
**Disclosure**: Synthetic benchmark results only — not human learning efficacy data.

---

## Summary Table

| Metric | Baseline (Naive Keyword) | Proposed (SkillSathi LI) | Delta / Notes |
| :--- | :---: | :---: | :--- |
| **Overall Benchmark Pass Rate** | — | **`35 / 36` (`97.2%`)** | `1` partial-credit edge case (`tb-22` / `tb-10`) differed from expected band |
| **Teach-Back Evaluation Accuracy** | `15 / 26` (`57.7%`) | **`25 / 26` (`96.2%`)** | `+38.5` percentage points over naive baseline |
| **Keyword-Stuffing Rejection** | `0 / 4` (`0%`) | **`4 / 4` (`100%`)** | Baseline rewarded stuffed buzzwords; SkillSathi scored `0` |
| **Misconception Detection (TP / FP / FN)** | `0 / 0 / 7` | **`7 / 0 / 0`** | `100%` precision & recall on 7 labeled misconception cases |
| **Ohm's Law Math & Short-Circuit Guards** | — | **`5 / 5` (`100%`)** | Exact $I = V/R$, $P = VI$, and $0\ \Omega$ hazard block |
| **Explainable Recommendation Mapping** | — | **`5 / 5` (`100%`)** | Correct `linkedSectionId` and `targetTab` across all 4 lessons |
| **Execution Latency (all 36 cases)** | — | **`11.96 ms`** | Deterministic, zero network dependency |
