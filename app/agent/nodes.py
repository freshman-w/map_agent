"""LangGraph 节点: think / tools / should_continue"""

from datetime import datetime

from langchain_core.messages import SystemMessage, ToolMessage
from langchain_core.runnables import RunnableConfig
from langchain_openai import ChatOpenAI

from app.core.config import settings
from app.agent.state import AgentState
from app.agent.prompts import SYSTEM_PROMPT
from app.tools.registry import registry


def _build_system_msg(state: AgentState) -> SystemMessage:
    current_dt = datetime.now().strftime("%Y年%m月%d日 %H:%M")
    content = SYSTEM_PROMPT.format(
        current_datetime=current_dt,
        default_city=state.get("city", settings.default_city),
    )
    summary = state.get("compressed_summary", "")
    if summary:
        content += f"\n\n[历史对话摘要]\n{summary}"
    return SystemMessage(content=content)


def _get_model():
    return ChatOpenAI(
        api_key=settings.llm_api_key,
        base_url=settings.llm_base_url,
        model=settings.llm_model,
        temperature=settings.llm_temperature,
    )


async def think_node(state: AgentState, config: RunnableConfig) -> dict:
    """LLM 推理节点 — 流式 token 通过回调实时发送"""
    model = _get_model()
    tools_schema = registry.to_openai_schemas()
    model_with_tools = model.bind_tools(tools_schema) if tools_schema else model

    system_msg = _build_system_msg(state)
    messages = [system_msg] + list(state["messages"])

    emit = config.get("configurable", {}).get("_event_emitter")

    # 流式累积 chunks，同时通过回调发送 token
    full_msg = None
    async for chunk in model_with_tools.astream(messages):
        if full_msg is None:
            full_msg = chunk
        else:
            full_msg += chunk

        # 纯文本 token → 实时发送给前端
        if emit and chunk.content and not chunk.tool_calls:
            emit({"type": "token", "content": chunk.content})

    return {
        "messages": [full_msg],
        "tool_call_round": state.get("tool_call_round", 0) + 1,
    }


async def tools_node(state: AgentState, config: RunnableConfig) -> dict:
    """工具执行节点 — 通过回调推送 tool_call / tool_result 事件"""
    last_msg = state["messages"][-1]
    tool_calls = getattr(last_msg, "tool_calls", [])
    if not tool_calls:
        return {"messages": []}

    emit = config.get("configurable", {}).get("_event_emitter")

    tool_messages = []
    for tc in tool_calls:
        name = tc["name"]
        args = tc.get("args", {})
        tc_id = tc.get("id", "")

        if emit:
            emit({"type": "tool_call", "name": name, "args": args})

        result_str = await registry.execute(name, args)
        tool_messages.append(
            ToolMessage(content=result_str, tool_call_id=tc_id, name=name)
        )

        if emit:
            summary = _safe_summary(name, result_str)
            emit({"type": "tool_result", "name": name, "summary": summary})

    return {"messages": tool_messages}


def should_continue(state: AgentState) -> str:
    """路由：有工具调用且未超限 → tools，否则 → end"""
    last_msg = state["messages"][-1]
    has_tool_calls = bool(getattr(last_msg, "tool_calls", None))
    if has_tool_calls and state.get("tool_call_round", 0) < settings.max_tool_rounds:
        return "tools"
    return "end"


def _safe_summary(tool_name: str, output: str) -> str:
    try:
        return registry.summarize(tool_name, output)
    except Exception:
        return "查询完成"
