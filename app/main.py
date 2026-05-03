"""FastAPI 应用组装"""

from pathlib import Path
from fastapi import FastAPI
from fastapi.responses import HTMLResponse

from app.api.middleware import setup_middleware
from app.api.routes.chat import router as chat_router
from app.api.routes.health import router as health_router
from app.tools.registry import registry

STATIC_DIR = Path(__file__).parent.parent / "static"


def create_app() -> FastAPI:
    app = FastAPI(title="出行助手", version="2.0.0")

    setup_middleware(app)
    app.include_router(chat_router)
    app.include_router(health_router)

    # 注册内置工具
    registry.auto_discover()

    @app.get("/", response_class=HTMLResponse)
    async def index():
        html_path = STATIC_DIR / "index.html"
        if html_path.exists():
            return html_path.read_text(encoding="utf-8")
        return "<h1>前端文件未找到</h1>"

    return app
