import os
from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import computed_field

class Settings(BaseSettings):
    PROJECT_NAME: str = "DairyPulse"
    API_V1_STR: str = "/api/v1"
    
    # Database
    DATABASE_URL: str
    TESTING: bool = False
    
    # Security
    SECRET_KEY: str
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440
    
    @computed_field
    def active_database_url(self) -> str:
        if self.TESTING:
            return "sqlite:///./test.db"
        return self.DATABASE_URL

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")

settings = Settings()
