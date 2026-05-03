"""Agent 状态定义"""

from typing import Annotated, TypedDict
from langgraph.graph.message import add_messages


class AgentState(TypedDict):
    messages: Annotated[list, add_messages]
    tool_call_round: int
    city: str
    compressed_summary: str
