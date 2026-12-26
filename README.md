# SkillSathi — Learning Intelligence Edition (ConstructEd 2026)

**Beyond correct answers. Towards real understanding.**

An open-source (MIT) diagnostic and adaptive learning platform built for **ConstructEd 2026**, featuring an Electronics and Communication Engineering (ECE) **Ohm's Law & Circuit Causality** module, an interactive zero-execution **Circuit Lab**, a **Prerequisite Concept Knowledge Graph**, **6-field Explainable Recommendations**, and **10 Indian languages + English** support.

- **Demonstration Video**: [https://youtu.be/sXOA4MQA2_g](https://youtu.be/sXOA4MQA2_g)

## Key Capabilities

1. **Diagnostic Pre-Check & Concept Graph**: Identifies prerequisite gaps before instruction and highlights priority sections (*Focus First*).
2. **Interactive Ohm's Law Circuit Lab**: Real-time $I = V / R$ and $P = VI$ calculations, `0.25 W` thermal warning, `0 Ω` short-circuit hazard protection, live SVG circuit diagram, $I\text{–}R$ curve, and Predict-Before-Test exercise.
3. **Teach-Back & Misconception Classification**: Catches domain misconceptions (e.g., *"increasing resistance increases current"*, *"resistors consume current"*) and rejects keyword stuffing (`score = 0`).
4. **Non-Overlapping Transfer Assessment & Analytics**: Distinguishes measured pre→post performance from estimated mastery tiers.
5. **Zero-Cost Public Demo Mode**: Runs deterministically at `₹0` (`SARVAM_LIVE_ENABLED=false`) with zero API keys or authentication required.

## Quick Local Setup

```bash
npm ci
cp .env.example .env.local   # Keeps SARVAM_LIVE_ENABLED=false by default
npm run dev                  # Open http://localhost:3000
```

## Verification & Benchmarks (`8ecb73d`)

- `npm run lint` (`0` warnings/errors), `npm run typecheck` (`0` errors), `npm run test` (`26/26` files, `123/123` tests), `npm run build` (`20/20` routes), `npx playwright test --workers=1` (`22/22` E2E tests).
- **30-Case Held-Out Synthetic Benchmark** (frozen `8ecb73d`): `27/30` (`90.0%`) overall, `17/20` (`85.0%`) vs. `9/20` (`45.0%`) naive keyword baseline, `3/3` (`100%`) anti-stuffing, `5/5` math/circuit safety, `5/5` recommendations. *(Synthetic benchmark only; not human efficacy data.)*
