"""地理编码工具"""

import json
from app.tools.base import BaseTool
from app.services import amap
from app.core.config import settings


class GeocodeTool(BaseTool):
    name = "geocode"
    description = "将地址名称转换为经纬度坐标。用于获取地点的精确坐标。"

    def parameters(self) -> dict:
        return {
            "type": "object",
            "properties": {
                "address": {
                    "type": "string",
                    "description": "地址名称，如'深圳坂田地铁站'",
                },
                "city": {"type": "string", "description": "所在城市，如'深圳'"},
            },
            "required": ["address"],
        }

    async def execute(self, address: str = "", city: str = "") -> str:
        result = await amap.geocode(address, city or settings.default_city)
        return json.dumps(result, ensure_ascii=False)

    def summarize(self, result_json: str) -> str:
        try:
            data = json.loads(result_json)
        except json.JSONDecodeError:
            return "查询完成"
        return f"定位到: {data.get('formatted_address', '未知')}"
