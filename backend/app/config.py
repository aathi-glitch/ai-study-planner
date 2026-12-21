from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "sqlite:///./study_platform.db"  # use PostgreSQL in real use (see .env.example)
    secret_key: str = "dev-only-secret-change-me"
    access_token_expire_minutes: int = 60
    cors_origins: str = "http://localhost:5173"
    environment: str = "development"  # set to "production" on a real server
    admin_emails: str = ""            # comma-separated staff emails allowed to see /admin metrics
    docs_enabled: bool = True         # set DOCS_ENABLED=false to hide /docs in production


settings = Settings()


DEFAULT_SECRET = "dev-only-secret-change-me"


def validate_settings() -> None:
    """Refuse to start in production with an unsafe configuration."""
    if settings.environment == "production":
        if settings.secret_key == DEFAULT_SECRET or len(settings.secret_key) < 32:
            raise RuntimeError("SECRET_KEY must be set to a random value of at least 32 characters in production.")
        if settings.database_url.startswith("sqlite"):
            raise RuntimeError("Use PostgreSQL (DATABASE_URL) in production, not SQLite.")
