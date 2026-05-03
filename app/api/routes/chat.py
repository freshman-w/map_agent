"""聊天 SSE 路由"""

import json
import uuid
import logging

from fastapi import APIRouter, Request
from fastapi.responses import StreamingResponse

from app.agent.graph import run_agent

logger = logging.getLogger("app.api.chat")
router = APIRouter(tags=["chat"])


@router.post("/chat")
async def chat(request: Request):
    body = await request.json()
    user_message = body.get("message", "").strip()
    session_id = body.get("session_id", str(uuid.uuid4()))

    if not user_message:
        return StreamingResponse(
            _error_stream("消息不能为空"),
            media_type="text/event-stream",
        )

    logger.info("session=%s msg=%s", session_id[:8], user_message[:60])

    async def event_stream():
        try:
            async for event in run_agent(user_message, session_id):
                yield _format_sse(event)
        except Exception as e:
            logger.exception("agent error")
            yield _format_sse({"type": "error", "content": str(e)})

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
            "X-Session-Id": session_id,
        },
    )


async def _error_stream(message: str):
    yield _format_sse({"type": "error", "content": message})


def _format_sse(event: dict) -> str:
    event_type = event.get("type", "message")
    return f"event: {event_type}\ndata: {json.dumps(event, ensure_ascii=False)}\n\n"
