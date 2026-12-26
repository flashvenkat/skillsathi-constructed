# SkillSathi 3.0 — Architecture

## Overview

SkillSathi 3.0 is a Next.js 15 App Router application (`output: "standalone"`) combining an **11-language deterministic mastery engine**, a **Study Studio document-to-lesson workflow**, **3 interactive client-side learning labs**, **10/10 live-verified Sarvam AI server-side integrations**, and an isolated Python TTS bridge for **Sarvam's latest TTS model**.

## Directory Structure

```text
.
├── Dockerfile                          # Multi-stage Node 22 + Python 3.12 non-root image
├── docker-compose.yml                  # Local container orchestration (demo mode default)
├── render.yaml                         # Render Free deployment config (live disabled publicly)
├── requirements-tts.txt                # Authorized Python TTS SDK dependency
├── scripts/
│   ├── tts_bridge.py                   # Isolated stdin/stdout Python TTS bridge (500-char, 90s, max_retries=0)
│   ├── smoke-test-sarvam.ts            # Guarded v1 live smoke-test runner
│   ├── smoke-test-v2.ts                # Guarded v2 live smoke-test runner (hard 15-req cap)
│   └── translate-lessons.ts            # Dry-run code-masked translation planner
└── src/
    ├── app/
    │   ├── api/
    │   │   ├── health/route.ts         # Honest status of 9 live-verified + 1 pending Samvaad + 11 langs
    │   │   ├── demo-auth/route.ts      # Timing-safe access code + signed HttpOnly session cookie
    │   │   ├── stt/route.ts            # Saaras STT boundary (PCM WAV / normalized MIME, 5 MB / 30s)
    │   │   ├── tts/route.ts            # Latest Sarvam TTS boundary (500-char, 90s, max 2 concurrent)
    │   │   ├── evaluate/route.ts       # Sarvam 105B teach-back eval (strict rubric ID validation + trust flag)
    │   │   ├── prism-evaluate/route.ts # Sarvam Prism (/v2/systemone) noul/choice/score + trust flag
    │   │   ├── translate/route.ts      # Sarvam Translate with __CODE_N__ technical token masking
    │   │   ├── lid/route.ts            # Utility: Language ID (/text-lid + offline Unicode fallback)
    │   │   ├── transliterate/route.ts  # Utility: Transliteration (/transliterate)
    │   │   ├── dictate/route.ts        # V3: Sarvam Dictate voice-to-notes (₹0.50/min, live-verified)
    │   │   ├── voice-agent/route.ts    # V3: Samvaad signed-URL proxy (action: "signed-session") & demo Viva
    │   │   ├── dubbing/route.ts        # V3: Content Studio Dubbing (editor_flow=false, SSRF guard, live-verified)
    │   │   └── notes/                  # Study Studio: parse, analyze, generate-lesson, doc-job (Central Dir ZIP)
    │   ├── layout.tsx                  # 11-language Google Noto variable fonts (7 lazy, preload: false)
    │   └── page.tsx                    # Dashboard, AI Lab, Study Studio & 4-step mastery loop
    ├── components/
    │   ├── LandingDashboard.tsx        # Skill cards + verified built-in mastery counters
    │   ├── LanguageSelector.tsx        # EN/HI/TE quick pills + full 11-language native dropdown
    │   ├── DemoAccessBanner.tsx        # Clear Demo vs Protected Live Sarvam indicator
    │   ├── V3LabPanel.tsx              # Unified AI Lab: Dictate, Samvaad Viva Tutor, Dubbing & Matrix
    │   ├── StudyStudio.tsx             # Upload/sample notes -> cited concepts/gaps -> grounded lesson
    │   ├── LessonViewer.tsx            # Localized lesson + Listen/Voice CTAs + embedded lab
    │   ├── TeachBackPanel.tsx          # Consent-gated mic recorder, PCM WAV, waveform, Prism & 11-lang tools
    │   ├── QuizPanel.tsx               # Progress bar + 5-question deterministic quiz
    │   ├── ProgressDashboard.tsx       # Verified vs custom mastery breakdown + reset
    │   └── playgrounds/                # LinuxPermissionPlayground, PythonValidationSimulator, PhishingUrlLab
    └── lib/
        ├── languages.ts                # 11-language registry (Odia -> od-IN)
        ├── locales/
        │   ├── {ta,kn,ml,mr,bn,gu,pa,or}.json # 8 complete 146/146 Sarvam Translate packs
        │   ├── loader.ts               # Offline lesson & fallback resolver
        │   ├── platform-ui.ts          # 11-language primary UI chrome
        │   ├── secondary-ui.ts         # 11-language secondary banners, voice, mastery & playground copy
        │   ├── registry.ts             # Honest verified vs AI-translated matrix
        │   └── types.ts                # LocalePackFile & LocalizedLessonView types
        ├── mastery-utils.ts            # Custom untrusted rubric isolation helpers
        ├── rubric-scoring.ts           # Deterministic 0/33/67/100 scorer (no blind model score trust)
        ├── grading.ts                  # Deterministic quiz grader
        ├── review.ts                   # Time-injectable adaptive review scheduler
        ├── storage.ts                  # Safe LocalStorage persistence (no raw audio/transcripts)
        ├── study-samples.ts            # Client-safe offline study notes
        ├── study-studio.ts             # Chunker, concept/gap extractor & grounded lesson builder
        ├── audio/pcm-wav.ts            # Pure-TS 16 kHz mono 16-bit PCM WAV converter
        └── sarvam/                     # config, chunking, demo-auth, rate-limit, adapters, prism, translate,
                                        # text-tools, doc-ai, doc-ai-lifecycle, embeddings, dictate, dubbing, voice-agents
```

## Key Security & Trust Guarantees

- **Deterministic Mastery & Untrusted Rubric Isolation**: `src/lib/rubric-scoring.ts` enforces exact 1-to-1 rubric ID matching to compute `0 / 33 / 67 / 100`. Custom Study Studio lessons carry `evaluationTrust: "custom_untrusted"` and are excluded from built-in verified mastery counts (`src/lib/mastery-utils.ts`).
- **Protected Live Mode**: Public deployments keep `SARVAM_LIVE_ENABLED=false`. When live mode is enabled privately, direct API calls require a timing-safe access code session cookie, respect `SARVAM_KILL_SWITCH`, and enforce bounded global/session budgets and rate limits.
- **Samvaad Server-Signed WebSocket Proxy**: `fetchSamvaadSignedSessionUrl()` in `src/lib/sarvam/voice-agents.ts` exchanges `SARVAM_VOICE_AGENT_API_KEY` (via `X-API-Key`) strictly on the server for a single-use `wss://*.sarvam.ai` URL, validates the host (`isSafeSamvaadWssUrl()`), uses an anonymous `user_identifier`, and enforces a client-side `60s` cutoff timer with unmount cleanup. Permanent API keys and org/workspace/app IDs never reach the browser.
- **SSRF & ZIP Extraction Safety**: `dubbing.ts` validates presigned upload/download HTTPS URLs against private/localhost ranges and locks `editor_flow: false`. `doc-ai-lifecycle.ts` parses the ZIP Central Directory (`EOCD`) in pure Node with path-traversal rejection and a `10 MB` zip-bomb cap.
- **Playable Live Evidence (`public/evidence/`)**: Static `dubbing-15s-hi.mp4` (`303,990` B) and `samvaad-v3-hindi-turn.mp3` (`93,356` B) copied into the standalone Docker runner (`Dockerfile`) so judges can verify real Sarvam outputs at `₹0`.
- **Credential & Privacy Isolation**: `SARVAM_API_KEY` and `SARVAM_VOICE_AGENT_API_KEY` stay strictly server-side (`0` client bundle hits). Raw audio recordings and typed learner explanations are never stored in `localStorage` or logs.
- **Subprocess Safety**: Python TTS bridge capped at `MAX_CONCURRENT_TTS_PROCESSES = 2` with `SIGKILL` cancellation on `AbortSignal`, `90s` timeout, and `max_retries=0`.
- **HTTP Security Headers**: Configured in `next.config.ts` (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `X-DNS-Prefetch-Control`).
