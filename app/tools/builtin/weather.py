"""天气查询工具"""

from app.tools.base import BaseTool
from app.services import weather


class WeatherTool(BaseTool):
    name = "get_weather"
    description = "查询指定城市的实时天气信息。当用户询问天气、气温、是否下雨、需要带伞等问题时调用。"

    def parameters(self) -> dict:
        return {
            "type": "object",
            "properties": {
                "city": {
                    "type": "string",
                    "description": "城市名称，如'深圳'、'北京'、'上海'",
                },
            },
            "required": ["city"],
        }

    async def execute(self, city: str = "") -> str:
        return await weather.get_weather(city)

    def summarize(self, result_json: str) -> str:
        return result_json[:60] if result_json else "查询完成"
