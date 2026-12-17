from pathlib import Path
import re
import shutil
import subprocess
import tempfile

from ..core.config import settings

ALLOWED_AUDIO_EXTENSIONS = {".wav", ".mp3", ".m4a", ".ogg", ".webm"}
ALLOWED_AUDIO_MIMES = {
    "audio/wav",
    "audio/x-wav",
    "audio/wave",
    "audio/mpeg",
    "audio/mp3",
    "audio/mp4",
    "audio/x-m4a",
    "audio/aac",
    "audio/ogg",
    "application/ogg",
    "audio/webm",
    "video/webm",
}

_whisper_model = None


def _get_whisper_model():
    global _whisper_model
    if _whisper_model is not None:
        return _whisper_model
    try:
        from faster_whisper import WhisperModel
    except ImportError as exc:
        raise RuntimeError(
            "faster-whisper is not installed. Install it with 'pip install faster-whisper' to enable local speech-to-text."
        ) from exc
    try:
        _whisper_model = WhisperModel(
            settings.whisper_model_size,
            device=settings.whisper_device,
            compute_type=settings.whisper_compute_type,
        )
        return _whisper_model
    except Exception as exc:
        raise RuntimeError(
            f"Could not load Whisper model '{settings.whisper_model_size}'. "
            "Ensure the model is downloaded locally or check WHISPER_MODEL_SIZE/WHISPER_DEVICE."
        ) from exc


def list_available_voices() -> list[dict]:
    voice_dir = Path(settings.piper_voice_dir)
    if not voice_dir.is_dir():
        return []
    voices = []
    for onnx in sorted(voice_dir.glob("*.onnx")):
        voices.append({"id": onnx.stem, "name": onnx.stem.replace("_", " ").replace("-", " ")})
    return voices


def get_voice_status() -> dict:
    try:
        import faster_whisper  # noqa: F401
        stt_installed = True
    except ImportError:
        stt_installed = False

    piper_path = shutil.which(settings.piper_bin)
    voices = list_available_voices()
    return {
        "stt": {
            "available": stt_installed,
            "engine": "faster-whisper",
            "model_size": settings.whisper_model_size,
            "device": settings.whisper_device,
        },
        "tts": {
            "available": bool(piper_path and len(voices) > 0),
            "engine": "piper",
            "piper_installed": bool(piper_path),
            "voices_count": len(voices),
            "default_voice": settings.piper_default_voice or (voices[0]["id"] if voices else ""),
        },
    }


def transcribe_audio_bytes(audio_bytes: bytes, filename: str, content_type: str | None = None) -> dict:
    if not audio_bytes:
        raise ValueError("Audio recording is empty.")
    if len(audio_bytes) > settings.max_audio_size_bytes:
        raise ValueError(
            f"Audio exceeds maximum allowed size of {settings.max_audio_size_bytes // (1024 * 1024)} MB."
        )
    ext = Path(filename or "recording.webm").suffix.lower()
    if ext not in ALLOWED_AUDIO_EXTENSIONS:
        raise ValueError(f"Unsupported audio format: '{ext or 'none'}'.")
    mime = (content_type or "").split(";")[0].strip().lower()
    if mime and mime not in ALLOWED_AUDIO_MIMES:
        raise ValueError(f"Unsupported audio MIME type: '{mime}'.")

    model = _get_whisper_model()
    with tempfile.TemporaryDirectory(prefix="gl_stt_") as tmp_dir:
        tmp_path = Path(tmp_dir) / f"input{ext}"
        tmp_path.write_bytes(audio_bytes)
        try:
            segments, info = model.transcribe(str(tmp_path), beam_size=5)
            text = " ".join(seg.text.strip() for seg in segments if seg.text and seg.text.strip()).strip()
        except Exception as exc:
            raise RuntimeError("Speech transcription failed.") from exc

    return {
        "text": text,
        "language": getattr(info, "language", None) or "unknown",
        "language_probability": round(float(getattr(info, "language_probability", 0.0) or 0.0), 3),
    }


def clean_text_for_speech(text: str) -> str:
    cleaned = re.sub(r"<think>.*?</think>", "", text, flags=re.DOTALL)
    cleaned = re.sub(r"<untrusted_attachment_content.*?</untrusted_attachment_content>", "", cleaned, flags=re.DOTALL)
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    return cleaned[:4000]


def synthesize_speech_wav(text: str, voice_id: str | None = None, speed: float = 1.0) -> bytes:
    cleaned = clean_text_for_speech(text)
    if not cleaned:
        raise ValueError("No speakable text provided.")

    piper_path = shutil.which(settings.piper_bin)
    if not piper_path:
        raise RuntimeError("Piper TTS is not installed or not in PATH.")

    voice_dir = Path(settings.piper_voice_dir).resolve()
    voices = list_available_voices()
    if not voices:
        raise RuntimeError("No Piper voice models (.onnx) found in the configured voices directory.")

    chosen_id = (voice_id or settings.piper_default_voice or voices[0]["id"]).strip()
    if not re.fullmatch(r"[A-Za-z0-9_.\-]+", chosen_id):
        raise ValueError("Invalid voice ID.")
    model_path = (voice_dir / f"{chosen_id}.onnx").resolve()
    if not model_path.is_relative_to(voice_dir) or not model_path.is_file():
        raise ValueError(f"Voice '{chosen_id}' is not installed.")

    length_scale = max(0.5, min(2.0, 1.0 / max(0.5, min(2.0, speed))))

    with tempfile.TemporaryDirectory(prefix="gl_tts_") as tmp_dir:
        out_wav = Path(tmp_dir) / "speech.wav"
        cmd = [
            piper_path,
            "--model",
            str(model_path),
            "--output_file",
            str(out_wav),
            "--length_scale",
            f"{length_scale:.2f}",
        ]
        try:
            proc = subprocess.run(
                cmd,
                input=cleaned,
                text=True,
                capture_output=True,
                timeout=30,
                check=False,
            )
        except subprocess.TimeoutExpired as exc:
            raise RuntimeError("Speech generation timed out.") from exc
        except OSError as exc:
            raise RuntimeError("Failed to execute Piper TTS.") from exc

        if proc.returncode != 0 or not out_wav.is_file():
            raise RuntimeError("Piper TTS failed to generate speech.")
        return out_wav.read_bytes()
