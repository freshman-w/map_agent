"""工具注册中心 — 管理工具注册、发现、执行"""

import json
import importlib
import pkgutil
from typing import AsyncGenerator

from app.tools.base import BaseTool
from app.core.config import settings


class ToolRegistry:
    def __init__(self):
        self._tools: dict[str, BaseTool] = {}

    def register(self, tool: BaseTool) -> None:
        self._tools[tool.name] = tool

    def get(self, name: str) -> BaseTool | None:
        return self._tools.get(name)

    def list_names(self) -> list[str]:
        return list(self._tools.keys())

    def to_openai_schemas(self) -> list[dict]:
        return [t.to_openai_schema() for t in self._tools.values()]

    async def execute(self, name: str, arguments: dict) -> str:
        tool = self._tools.get(name)
        if not tool:
            return json.dumps({"error": f"未知工具: {name}"}, ensure_ascii=False)
        try:
            result = await tool.execute(**arguments)
            return result
        except Exception as e:
            return json.dumps({"error": str(e)}, ensure_ascii=False)

    def summarize(self, name: str, result_str: str) -> str:
        tool = self._tools.get(name)
        if tool:
            return tool.summarize(result_str)
        return "查询完成"

    def auto_discover(self):
        """自动发现 builtin 包下的所有工具"""
        import app.tools.builtin as builtin_pkg

        for _, mod_name, _ in pkgutil.iter_modules(builtin_pkg.__path__):
            importlib.import_module(f"app.tools.builtin.{mod_name}")

        # 发现所有 BaseTool 子类实例
        for tool_cls in _discover_tool_classes():
            tool = tool_cls()
            self.register(tool)


def _discover_tool_classes():
    """递归收集所有 BaseTool 的具体子类"""
    seen = set()
    result = []
    _collect_tools(BaseTool, seen, result)
    return result


def _collect_tools(cls, seen, result):
    for sub in cls.__subclasses__():
        if sub in seen:
            continue
        seen.add(sub)
        if not sub.__subclasses__():
            # 叶子类 → 实例化
            result.append(sub)
        _collect_tools(sub, seen, result)


# 全局注册中心
registry = ToolRegistry()
