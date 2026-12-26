# SkillSathi 3.0 — Sarvam AI Integration Guide

This document describes all **10 distinct server-side Sarvam AI integrations**, credit protection, environment configuration, and verified historical live evidence. **Live API calls remain disabled by default** (`SARVAM_LIVE_ENABLED=false`).

## Environment Variables (Server-Side Only)

Configure locally in `.env.local` (excluded by `.gitignore`, never committed or prefixed with `NEXT_PUBLIC_`):

```bash
SARVAM_API_KEY=
SARVAM_LIVE_ENABLED=false
SARVAM_KILL_SWITCH=false
DEMO_ACCESS_CODE=
DEMO_SESSION_SECRET=
SARVAM_MAX_GLOBAL_LIVE_CALLS=50
SARVAM_VOICE_AGENT_API_KEY=
SARVAM_VOICE_AGENT_ORG_ID=
SARVAM_VOICE_AGENT_WORKSPACE_ID=
SARVAM_VOICE_AGENT_APP_ID=
SARVAM_VOICE_AGENT_VERSION=
```

- Public visitors always have **unlimited** offline lessons, interactive playgrounds, deterministic quizzes, all 11 languages, and embedded live evidence playback (`public/evidence/*`).
- Protected live API routes require **all 5** server checks: `SARVAM_KILL_SWITCH !== "true"`, `SARVAM_LIVE_ENABLED === "true"` + key present, timing-safe auth session cookie (or `x-demo-access-code`), global budget headroom, and sliding-window rate limit + duplicate guard.
- Direct unauthenticated requests to live endpoints return **`403`** without contacting Sarvam.
- **Ephemeral Storage Note**: On Render Free, file-backed usage counters fail closed on I/O errors but reset when a fresh container starts. Use Redis/Postgres for multi-instance or permanent quotas.

## 10 Distinct Sarvam Integrations (`src/lib/sarvam/`)

| # | Product | Adapter / Route | Key Limits & Safety |
| --- | --- | --- | --- |
| 1 | **Saaras STT** (`saaras:v4`) | `adapters.ts` · `POST /api/stt` | `5 MB`, `30s`, `15s` timeout; browser converts to 16 kHz mono PCM WAV; strips codec params (`audio/webm`); never invents transcripts |
| 2 | **Sarvam's latest TTS model** | `adapters.ts` + `scripts/tts_bridge.py` · `POST /api/tts` | `500`-char cap, `90s` timeout, `max_retries=0`, max `2` concurrent Python subprocesses w/ `SIGKILL` abort |
| 3 | **Sarvam 105B** (`sarvam-105b-conversations`) | `adapters.ts` · `POST /api/evaluate`, `/api/notes/generate-lesson` | `4,000`-char cap, `20s` timeout; strict Zod + deterministic `0/33/67/100` rubric ID scorer |
| 4 | **Sarvam Prism** (`/v2/systemone`) | `prism.ts` · `POST /api/prism-evaluate` | `30s` timeout; omits unsupported `temperature`/`max_tokens`/`stream`; `noul` + `choice` + `score` |
| 5 | **Sarvam Translate** (`sarvam-translate:v1`) | `translate.ts` · `POST /api/translate` | `2,000`-char cap, `15s` timeout; `__CODE_N__` token masking preserves `chmod`, `eval()`, URLs |
| 6 | **Document AI** | `doc-ai.ts` + `doc-ai-lifecycle.ts` · `POST /api/notes/parse`, `GET /api/notes/doc-job` | `5 MB`, `5` pages max, pure-Node Central Directory ZIP extractor, path-traversal & `10 MB` zip-bomb guards |
| 7 | **Token Factory Embeddings** (`embeddinggemma-2`) | `embeddings.ts` · `POST /api/notes/analyze` | `768`-dim semantic concept search & gap detection; clean offline lexical fallback |
| 8 | **Sarvam Dictate** (`dictate-v1`) | `dictate.ts` · `POST /api/dictate` | `10 MB`, `30s`, `20s` timeout, custom technical vocabulary; local filler-word cleaner preserves lowercase commands |
| 9 | **Content Studio Dubbing** | `dubbing.ts` · `POST /api/dubbing` | Hard `editor_flow: false` lock (`₹40/min/lang`), `180s` & `5`-lang cap, HTTPS SSRF URL check |
| 10 | **Sarvam Voice Agents (Samvaad v3)** | `voice-agents.ts` + `samvaad-browser.ts` · `POST /api/voice-agent` | Server-side `X-API-Key` exchanges single-use `wss://*.sarvam.ai` URL (`interaction_type=call`); immediate `ws.onopen` 16 kHz PCM16 streaming; `60s` safety cap & unmount cleanup |

*Supporting utilities (not double-counted as separate products)*: Language ID (`/text-lid`) and Transliteration (`/transliterate`).  
*Evaluated & intentionally skipped*: **Sarvam Cowork** (hosted low-code OAuth workspace, no embedded learner runtime API).

## Verified Historical Live Evidence (Read-Only Reuse — Zero New Calls Made)

- **English Core Smoke (Dec 25, 2026)**: STT `1,070 ms`, TTS `3,111 ms`, Eval `714 ms` (`max_retries=0`).
- **Multilingual Smoke (Dec 25, 2026)**: HI TTS `3,265 ms`, TE TTS `3,310 ms`, HI STT `1,834 ms`, TE STT `2,502 ms`, EN/HI code-mix Eval `636 ms` (deterministic score `67`).
- **Browser STT → PCM WAV (Dec 25, 2026)**: EN WAV `2,498 ms`, TE pipeline WAV `1,893 ms` (EN sample audio), normalized WebM fallback `2,537 ms`.
- **V2 Expansion (Dec 25, 2026)**: Prism caught `chmod 777` at `96.5%` (`594 ms`); `8` Indic packs × `146` strings translated (`88/88` tokens preserved); Embeddings `4 × 768`-dim vectors.
- **V3 Expansion (Dec 25, 2026)**: Dictate `1,420 ms` (`₹0.07`), Doc AI async ZIP retrieval `1,256 ms` (`₹0.00`), Content Studio Dubbing `15s` EN→HI MP4 (`303,990` B, `public/evidence/dubbing-15s-hi.mp4`), Samvaad v3 signed URL `768 ms` + `48.95s` clear audio + EN→HI code-mixed reply (`public/evidence/samvaad-v3-hindi-turn.mp3`).
- **`SARVAM_LIVE_ENABLED=false`** remains set across local and public production environments.
