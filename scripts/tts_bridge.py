"""
Isolated Python TTS bridge using pinned sarvamai==0.1.54a1.
Reads JSON request from stdin, reads SARVAM_API_KEY from environment,
enforces 500-char limit and 90s timeout, and writes JSON response to stdout.
Never prints or logs API keys or raw learner text.
"""

import json
import os
import sys
from sarvamai import SarvamAI

MAX_CHARS = 500
TIMEOUT_SECONDS = 90.0

FLASH_SPEAKERS = {
    "en-IN": "simran_en_edtech",
    "hi-IN": "ishita_hi_edtech",
    "te-IN": "kavitha_te_conversation",
}

EXPRESSIVE_SPEAKERS = {
    "en-IN": "shubh_en_narration_gentle",
    "hi-IN": "roopa_hi_narration",
    "te-IN": "kavitha_te_narration",
}

MODEL_BY_VARIANT = {
    "flash": "bulbul:v4-flash",
    "expressive": "bulbul:v4-pro",
}


def main() -> int:
    api_key = os.environ.get("SARVAM_API_KEY", "").strip()
    if not api_key:
        print(
            json.dumps(
                {
                    "ok": False,
                    "error_type": "auth_error",
                    "message": "SARVAM_API_KEY is not configured.",
                }
            )
        )
        return 1

    try:
        payload = json.loads(sys.stdin.read() or "{}")
    except Exception:
        print(
            json.dumps(
                {
                    "ok": False,
                    "error_type": "invalid_request",
                    "message": "Malformed JSON stdin payload.",
                }
            )
        )
        return 1

    text = str(payload.get("text", "")).strip()
    language_code = str(payload.get("language_code", "en-IN")).strip()
    variant = str(payload.get("variant", "flash")).strip()

    if not text or len(text) > MAX_CHARS:
        print(
            json.dumps(
                {
                    "ok": False,
                    "error_type": "invalid_request",
                    "message": f"Text must be 1-{MAX_CHARS} characters.",
                }
            )
        )
        return 1

    if language_code not in FLASH_SPEAKERS:
        print(
            json.dumps(
                {
                    "ok": False,
                    "error_type": "invalid_request",
                    "message": "Unsupported language_code.",
                }
            )
        )
        return 1

    if variant not in MODEL_BY_VARIANT:
        variant = "flash"

    model = MODEL_BY_VARIANT[variant]
    speaker = (
        EXPRESSIVE_SPEAKERS[language_code]
        if variant == "expressive"
        else FLASH_SPEAKERS[language_code]
    )

    try:
        client = SarvamAI(
            api_subscription_key=api_key,
            timeout=TIMEOUT_SECONDS,
        )
        resp = client.text_to_speech.convert(
            text=text,
            language_code=language_code,
            speaker=speaker,
            model=model,
            speech_sample_rate=24000,
            output_audio_codec="wav",
            request_options={"max_retries": 0},
        )
        audios = list(getattr(resp, "audios", []) or [])
        request_id = getattr(resp, "request_id", None)
        if not audios:
            print(
                json.dumps(
                    {
                        "ok": False,
                        "error_type": "invalid_response",
                        "message": "TTS response contained no audio.",
                    }
                )
            )
            return 1

        print(
            json.dumps(
                {
                    "ok": True,
                    "request_id": request_id,
                    "audios": audios,
                }
            )
        )
        return 0
    except Exception as exc:
        status_code = getattr(exc, "status_code", None)
        error_type = "http_error"
        if status_code in (401, 403):
            error_type = "auth_error"
        elif status_code == 429:
            error_type = "quota_exhausted"
        elif "timeout" in type(exc).__name__.lower():
            error_type = "timeout"

        print(
            json.dumps(
                {
                    "ok": False,
                    "status_code": status_code,
                    "error_type": error_type,
                    "message": f"Sarvam Python TTS SDK error ({error_type}).",
                }
            )
        )
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
