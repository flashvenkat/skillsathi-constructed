# SkillSathi 3.0 — Production Deployment & Hosting Guide

SkillSathi 3.0 combines a Next.js 15 App Router server (`output: "standalone"`) with `public/evidence/` static media assets and an optional isolated Python virtual environment (`/opt/venv-sarvam-tts`) for **Sarvam's latest TTS model**.

## Live Deployment Status (Verified Dec 26, 2026)

- **URL**: [https://skillsathi-c4zs.onrender.com](https://skillsathi-c4zs.onrender.com)
- **Plan**: Render Free (`$0/mo`, no credit card required)
- **Service**: `srv-dcmug5sipgvc73alfo6g` (`render.yaml`, `autoDeploy: false`, `healthCheckPath: /api/health`)
- **Latest Verified Deploy**: `dep-dcngjlvb9u1s73c46700` (duration `1m`), commit `5d3f70d` (adds `COPY --from=builder --chown=nextjs:nodejs /app/public ./public` so `/evidence/*.mp4` and `/evidence/*.mp3` serve with `HTTP 200`)
- **Public Env State**: `SARVAM_LIVE_ENABLED=false`, `SARVAM_KILL_SWITCH=false`, zero API keys configured (`keyConfigured: false`)
- **Verified Live Assets**: `/evidence/dubbing-15s-hi.mp4` (`200`, `303,990` B) · `/evidence/samvaad-v3-hindi-turn.mp3` (`200`, `93,356` B)

*(Note: Render Free sleeps after `15 min` inactivity; expect `~20–60s` Docker cold start on wake.)*

## Container Runtime (`Dockerfile`)

- Base image: `node:22-bookworm-slim` (includes Python 3 venv for optional live TTS bridge)
- Non-root user: `uid=1001(nextjs) gid=1001(nodejs)`
- Runtime copies: `.next/standalone`, `.next/static`, **`public/`** (evidence media), and `scripts/tts_bridge.py`
- Healthcheck: `curl -fsS http://127.0.0.1:3000/api/health || exit 1`
- Security: No `.env*` files or API keys baked into the image; all 5 security headers configured in `next.config.ts`.

## Free Container Hosting Comparison

| Platform | Card Required? | Free-Tier Limits | Request Timeout | Cold Start | Fit |
| --- | --- | --- | --- | --- | --- |
| **Render (Free)** | **No** | `750` instance hrs/mo | Up to `100 min` | `~20–60s` after `15m` idle | **Active production host** (`render.yaml`) |
| **Railway (Free)** | **No** | `$5/mo` usage credit | `>= 95s` supported | Sleeps after idle | Good zero-card alternative |
| **Google Cloud Run** | Yes | Always Free quota | `300s` default | Fast scale-to-zero | Strong production option |
| **Fly.io** | Yes | Usage allowance | Configurable | Always-on default | Good low-latency Mumbai option |

## Local Docker Verification

```bash
docker build -t skillsathi:local .
docker run --rm -p 3000:3000 -e SARVAM_LIVE_ENABLED=false skillsathi:local
curl -i -fsS http://127.0.0.1:3000/api/health
```

## Remaining Dependency Advisories (Production Impact)

| Advisory / Package | Scope | Severity | Actual Production Impact | Remediation |
| --- | --- | --- | --- | --- |
| `postcss <=8.5.22` (nested in `next@15.5.31`) | Build-time transitive | High | **Low in production** — processes trusted local CSS at build time only. Direct devDep `postcss` is already `8.5.35`. | Breaking upgrade to `next@16.x` |
| `tinypool <=2.1.1` & `@vitest/mocker <=4.1.11` (`vitest@3.2.7`) | Dev-only | Critical / Moderate | **None in production** — never installed in Docker runner stage. | Breaking upgrade to `vitest@5.x` |
