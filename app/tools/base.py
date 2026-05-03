"""工具基类"""

from abc import ABC, abstractmethod


class BaseTool(ABC):
    """所有工具的抽象基类"""

    name: str = ""
    description: str = ""

    @abstractmethod
    def parameters(self) -> dict:
        """返回 OpenAI 格式的 parameters schema"""

    @abstractmethod
    async def execute(self, **kwargs) -> str:
        """执行工具，返回结果字符串"""

    def to_openai_schema(self) -> dict:
        return {
            "type": "function",
            "function": {
                "name": self.name,
                "description": self.description,
                "parameters": self.parameters(),
            },
        }

    def summarize(self, result_json: str) -> str:
        """生成工具结果的简短摘要"""
        return "查询完成"
