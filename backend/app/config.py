from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")

    # Database
    database_url: str

    # JWT
    jwt_secret: str
    jwt_algorithm: str = "HS256"
    jwt_expire_days: int = 7

    # Resend
    resend_api_key: str = ""
    email_from: str = "noreply@feedbackhub.app"
    email_from_name: str = "Feedback Hub"

    # App
    app_url: str = "http://localhost:5173"
    environment: str = "development"

    # Vote system defaults
    default_vote_allocation: int = 10
    traction_vote_threshold: int = 5

    # Magic link
    magic_link_expire_minutes: int = 15


settings = Settings()  # type: ignore[call-arg]
