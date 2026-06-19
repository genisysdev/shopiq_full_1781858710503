from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    MONGO_URI: str = "mongodb://localhost:27017/shopiq"
    JWT_SECRET: str = "shopiq_super_secret_change_in_production"
    JWT_EXPIRES_DAYS: int = 7
    CLIENT_URL: str = "http://localhost:3000"

    model_config = {"env_file": ".env"}

settings = Settings()
