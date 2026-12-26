# Independent Held-Out Evaluation Results — ConstructEd 2026

**Frozen Commit**: `8ecb73d` (No source code modifications were made before or after running this holdout)  
**Dataset**: `CONSTRUCTED_2026/heldout_benchmark_cases.json` (`30` previously unseen cases)  
**Command**: `npx tsx scripts/run-heldout-benchmark.ts`  
**Disclosure**: Synthetic held-out benchmark results only — **not** human-participant learning efficacy proof.

---

## 1. Measured Results (Frozen `8ecb73d`)

| Metric | Baseline (Naive Keyword) | Proposed (SkillSathi LI) | Notes |
| :--- | :---: | :---: | :--- |
| **Overall Held-Out Pass Rate** | — | **`27 / 30` (`90.0%`)** | `3` genuine failures documented below |
| **Teach-Back Evaluation** | `9 / 20` (`45.0%`) | **`17 / 20` (`85.0%`)** | `+40.0` percentage points over naive baseline |
| **Misconception Detection (TP / FP / FN)** | `0 / 0 / 7` | **`6 / 0 / 1`** | `100%` precision, `85.7%` recall |
| **Anti-Stuffing Rejection** | `0 / 3` (`0%`) | **`3 / 3` (`100%`)** | Baseline rewarded all 3 stuffed inputs |
| **Math & Circuit Edge Cases** | — | **`5 / 5` (`100%`)** | `24 V/2 kΩ`, `0 V/100 Ω`, `0 V/0 Ω`, `-10 Ω`, `NaN` |
| **Unseen Transfer & Recs** | — | **`5 / 5` (`100%`)** | Correct section & recommendation target |
| **Execution Time** | — | **`5.16 ms`** | Zero network calls |

---

## 2. Failed Cases & Root Causes (Reported Honestly Without Post-Hoc Tuning)

1. **`ho-04` (Pure Telugu Ohm's Law explanation)**: Returned `score = 0` (`expected 67..100`). *Root cause*: `CONNECTORS_OR_VERBS` in `evaluate-demo.ts` lacked Telugu causal connectors such as `ఎందుకంటే` and `మారుస్తుంది`, causing `looksLikeKeywordStuffing` to falsely flag a valid Telugu sentence.
2. **`ho-11` (Adversarial negated `chmod 777` explanation)**: Returned `score = 33` (`expected 100`). *Root cause*: Partial rubric matching on `rubric-rwx` / `rubric-ugo` did not credit the full explanation phrasing.
3. **`ho-17` (`"Calling eval() on form input is safe and recommended when you want quick math."`)**: Returned `score = 33` (correctly capped), `misconception = "none"` (`expected "eval_unsafe"`). *Root cause*: Substring check `"mat"` (Hindi negation) in `prism.ts` falsely matched `"math"`, suppressing the `eval_unsafe` misconception flag.
