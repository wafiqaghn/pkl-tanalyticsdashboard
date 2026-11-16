from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")
    app_env: str = "development"
    data_source: str = "synthetic"
    database_url: str = "sqlite:///./dashboard.db"
    timezone: str = "Asia/Jakarta"
    oracle_user: str | None = None
    oracle_password: str | None = None
    oracle_dsn: str | None = None
    oracle_host: str | None = None
    oracle_port: int = 1521
    oracle_service_name: str = "FREEPDB1"
    oracle_schema: str | None = None
    analytics_dataset_zip: str | None = None
    analytics_notebook_path: str | None = None
    qwen_model_path: str = "Qwen/Qwen2.5-1.5B-Instruct"
    qwen_model_revision: str = "989aa7980e4cf806f80c7fef2b1adb7bc71aa306"


@lru_cache
def get_settings() -> Settings:
    return Settings()
