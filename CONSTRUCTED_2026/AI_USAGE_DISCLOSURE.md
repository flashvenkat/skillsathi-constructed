# AI Usage Disclosure — ConstructEd 2026

**Project**: SkillSathi — Learning Intelligence Edition  
**Participant**: Majjari Venkata Rushendra Sagar  
**Disclosure Policy**: ConstructEd 2026 permits AI assistants and coding agents (*"Disclosure of AI use is encouraged, and any mentions of AI usage will not affect judge perception or scoring."*).

---

## 1. AI Coding Assistants Used During Development
- **Antigravity (Gemini-powered coding agent)** was used for:
  - Auditing ConstructEd 2026 rules and existing SkillSathi 5.0 (`49a11e4`) architecture.
  - Authoring and refactoring TypeScript/React components (`ohms-law-01.ts`, `OhmsLawCircuitLab.tsx`, `concept-graph.ts`, `ExplainableLearningPanel.tsx`).
  - Designing and running unit tests, synthetic benchmark scripts, and documentation.
- All code, mathematical formulas ($I = V/R$, $P = VI$), and test results were verified locally via `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build`, and `npx tsx scripts/run-constructed-benchmark.ts`.

---

## 2. AI Models Integrated Into SkillSathi (Runtime)
- **Public Demo Mode (`SARVAM_LIVE_ENABLED=false`)**: The public prototype runs **100% deterministically** at `₹0` with no live LLM calls, using heuristic rubric/misconception evaluation and bundled offline translation packs.
- **Optional Live Sarvam AI Integrations** (disabled publicly to protect API credits and keys):
  - Sarvam 105B (teach-back & grounded lesson generation), Sarvam Prism (`/v2/systemone`), Saaras STT (`saaras:v4`), Sarvam TTS, Sarvam Translate (`sarvam-translate:v1` — used to generate the 8 non-core Indic packs, clearly badged as AI-translated), Document AI, Token Factory Embeddings, Dictate, Content Studio Dubbing, and Samvaad v3 Voice Agents.
- **Strict Separation**: Deterministic scoring (`0/33/67/100`), math calculations, and mastery tiers are computed in TypeScript and never blindly delegated to an LLM.
