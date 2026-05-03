"""Pydantic 模型定义"""

from pydantic import BaseModel, Field


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, description="用户消息")
    session_id: str = Field(default="", description="会话 ID（可选，不传则新建）")


class ChatEvent(BaseModel):
    type: str = Field(..., description="事件类型: thinking | tool_call | tool_result | token | done | error | status")
    content: str | None = Field(default=None)
    name: str | None = Field(default=None)
    args: dict | None = Field(default=None)
    summary: str | None = Field(default=None)


class HealthResponse(BaseModel):
    status: str = "ok"
