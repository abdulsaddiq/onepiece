from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    environment: str = "development"
    ai_provider: str = "mock"
    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.5-flash"
    ollama_base_url: str = "http://localhost:11434"
    ollama_model: str = "qwen2.5"
    ollama_vision_model: str = ""
    ai_api_key: str = ""
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000,http://127.0.0.1:3000"
    database_url: str = "sqlite:///./grand_line.db"
    storage_backend: str = "local"
    upload_dir: str = "uploads"
    gcs_bucket_name: str = ""
    gcs_prefix: str = "attachments"
    max_request_body_bytes: int = 110 * 1024 * 1024
    max_chat_message_chars: int = 16000
    max_attachments_per_upload: int = 10
    max_battle_field_chars: int = 200
    max_voice_text_chars: int = 4000
    jwt_secret_key: str = ""
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 60 * 24 * 7
    rate_limit_enabled: bool = True
    rate_limit_auth_per_minute: int = 20
    rate_limit_chat_per_minute: int = 30
    rate_limit_battle_per_minute: int = 15
    max_image_size_bytes: int = 10 * 1024 * 1024
    max_video_size_bytes: int = 100 * 1024 * 1024
    max_audio_size_bytes: int = 25 * 1024 * 1024
    max_document_size_bytes: int = 25 * 1024 * 1024
    max_doc_context_chars: int = 8000
    video_frame_interval_sec: int = 3
    video_max_frames: int = 6
    video_max_duration_sec: int = 120
    video_processing_timeout_sec: int = 30
    whisper_model_size: str = "base"
    whisper_device: str = "auto"
    whisper_compute_type: str = "int8"
    piper_bin: str = "piper"
    piper_voice_dir: str = "voices"
    piper_default_voice: str = ""
    voice_max_duration_sec: int = 120

    model_config = {"env_file": ".env", "extra": "ignore"}


settings = Settings()

