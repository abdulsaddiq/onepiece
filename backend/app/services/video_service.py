import base64
from pathlib import Path
import shutil
import subprocess
import tempfile

from ..core.config import settings


def extract_video_frames_base64(video_path: str) -> list[str]:
    path = Path(video_path)
    if not path.is_file():
        raise RuntimeError("Video file is missing from storage.")
    if not shutil.which("ffmpeg"):
        raise RuntimeError(
            "FFmpeg is not installed or not available in PATH. "
            "Install FFmpeg and restart the backend to enable video frame analysis."
        )

    interval = max(1, settings.video_frame_interval_sec)
    max_frames = max(1, settings.video_max_frames)
    max_duration = max(1, settings.video_max_duration_sec)
    timeout = max(5, settings.video_processing_timeout_sec)

    with tempfile.TemporaryDirectory(prefix="gl_frames_") as tmp_dir:
        out_pattern = Path(tmp_dir) / "frame_%03d.jpg"
        cmd = [
            "ffmpeg",
            "-y",
            "-i",
            str(path),
            "-t",
            str(max_duration),
            "-vf",
            f"fps=1/{interval}",
            "-frames:v",
            str(max_frames),
            "-q:v",
            "3",
            str(out_pattern),
        ]
        try:
            proc = subprocess.run(
                cmd,
                capture_output=True,
                text=True,
                timeout=timeout,
                check=False,
            )
        except subprocess.TimeoutExpired as exc:
            raise RuntimeError("Video processing timed out.") from exc
        except OSError as exc:
            raise RuntimeError("Failed to execute FFmpeg for video processing.") from exc

        if proc.returncode != 0:
            raise RuntimeError("FFmpeg could not decode this video file.")

        frame_files = sorted(Path(tmp_dir).glob("frame_*.jpg"))
        if not frame_files:
            raise RuntimeError("No representative frames could be extracted from the video.")

        frames_b64 = []
        for frame_file in frame_files[:max_frames]:
            frames_b64.append(base64.b64encode(frame_file.read_bytes()).decode("ascii"))
        return frames_b64
