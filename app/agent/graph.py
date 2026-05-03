"""LangGraph 图构建 + SSE 流式运行器"""

import asyncio
from typing import AsyncGenerator

from langgraph.graph import StateGraph, END
from langgraph.checkpoint.memory import MemorySaver
from langchain_core.messages import HumanMessage
from langchain_openai import ChatOpenAI

from app.core.config import settings
from app.agent.state import AgentState
from app.agent.nodes import think_node, tools_node, should_continue
from app.tools.registry import registry


def build_graph() -> StateGraph:
    if not registry._tools:
        registry.auto_discover()
    builder = StateGraph(AgentState)
    builder.add_node("think", think_node)
    builder.add_node("tools", tools_node)
    builder.set_entry_point("think")
    builder.add_conditional_edges("think", should_continue, {
        "tools": "tools",
        "end": END,
    })
    builder.add_edge("tools", "think")
    return builder.compile(checkpointer=MemorySaver())


_graph = build_graph()


async def run_agent(
    user_input: str,
    session_id: str,
) -> AsyncGenerator[dict, None]:
    """运行 Agent，通过 asyncio.Queue 实现实时 SSE 流式输出"""
    queue: asyncio.Queue[dict] = asyncio.Queue()

    def emit(event: dict):
        queue.put_nowait(event)

    config = {
        "configurable": {
            "thread_id": session_id,
            "_event_emitter": emit,
        },
    }

    # 保留已有状态中的 compressed_summary
    prev = _graph.get_state(config)
    compressed = ""
    if prev and prev.values:
        compressed = prev.values.get("compressed_summary", "")

    inputs = {
        "messages": [HumanMessage(content=user_input)],
        "tool_call_round": 0,
        "city": settings.default_city,
        "compressed_summary": compressed,
    }

    async def run_graph():
        try:
            await _graph.ainvoke(inputs, config)
        except Exception as e:
            queue.put_nowait({"type": "error", "content": str(e)})
        finally:
            queue.put_nowait({"type": "__graph_done__"})

    task = asyncio.create_task(run_graph())

    yield {"type": "thinking", "content": "正在分析你的问题..."}

    while True:
        event = await queue.get()
        if event.get("type") == "__graph_done__":
            break
        yield event

    await task

    # 记忆压缩
    state = _graph.get_state(config)
    if state and state.values:
        msg_count = len(state.values.get("messages", []))
        if msg_count > settings.memory_max_messages:
            yield {"type": "status", "content": "正在压缩对话记忆..."}
            await _compress_memory(config, state.values)

    yield {"type": "done"}


async def _compress_memory(config: dict, state: dict):
    messages = state.get("messages", [])
    keep = settings.memory_keep_recent
    if len(messages) <= keep:
        return

    old_msgs = messages[:-keep]
    history_text = "\n".join(
        f"[{getattr(m, 'type', 'msg')}] {str(getattr(m, 'content', m))[:400]}"
        for m in old_msgs
    )

    model = ChatOpenAI(
        api_key=settings.llm_api_key,
        base_url=settings.llm_base_url,
        model=settings.llm_model,
        temperature=0.3,
        max_tokens=300,
    )

    prompt = (
        "将以下对话历史压缩为一段简洁的摘要（不超过200字），保留关键信息："
        "地点、POI、路线数据、用户偏好。\n\n---\n"
        f"{history_text}\n---\n\n摘要："
    )

    try:
        resp = await model.ainvoke(prompt)
        summary = resp.content if hasattr(resp, "content") else str(resp)
        new_msgs = messages[-keep:]
        _graph.update_state(config, {
            "messages": new_msgs,
            "compressed_summary": summary,
        })
    except Exception:
        pass
