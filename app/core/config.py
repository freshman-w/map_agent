"""应用配置 — 基于 pydantic-settings 从 .env 加载"""

from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    model_config = {"env_file": ".env", "env_file_encoding": "utf-8"}

    # 高德地图
    amap_api_key: str = ""

    # LLM
    llm_api_key: str = ""
    llm_base_url: str = "https://dashscope.aliyuncs.com/compatible-mode/v1"
    llm_model: str = "qwen-plus"
    llm_temperature: float = 0.3

    # 服务
    server_host: str = "0.0.0.0"
    server_port: int = 8080

    # Agent
    max_tool_rounds: int = 5
    memory_max_messages: int = 20
    memory_keep_recent: int = 6
    default_city: str = "深圳"


settings = Settings()
