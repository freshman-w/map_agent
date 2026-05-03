"""POI 搜索工具"""

import json
from app.tools.base import BaseTool
from app.services import amap
from app.core.config import settings


class SearchPoiTool(BaseTool):
    name = "search_poi"
    description = "搜索指定位置周边的POI兴趣点，如美食、商场、咖啡厅等。"

    def parameters(self) -> dict:
        return {
            "type": "object",
            "properties": {
                "keywords": {
                    "type": "string",
                    "description": "搜索关键词，如'美食'、'火锅'、'咖啡'、'商场'",
                },
                "location": {
                    "type": "string",
                    "description": "中心点坐标，格式'经度,纬度'，如'114.06,22.62'",
                },
                "radius": {
                    "type": "integer",
                    "description": "搜索半径(米)，默认3000",
                },
                "city": {"type": "string", "description": "所在城市"},
            },
            "required": ["keywords"],
        }

    async def execute(
        self,
        keywords: str = "",
        location: str = "",
        radius: int = 3000,
        city: str = "",
    ) -> str:
        result = await amap.search_poi(
            keywords, location, radius, city or settings.default_city
        )
        return json.dumps(result, ensure_ascii=False)

    def summarize(self, result_json: str) -> str:
        try:
            data = json.loads(result_json)
            return f"找到 {len(data)} 个POI"
        except json.JSONDecodeError:
            return "查询完成"


class SearchBetweenTool(BaseTool):
    name = "search_between"
    description = (
        "搜索两个地点之间/沿途的POI。自动计算中间区域并搜索沿途美食、商店等。"
        "用于'坂田到岗头之间有什么美食'这类问题。"
    )

    def parameters(self) -> dict:
        return {
            "type": "object",
            "properties": {
                "origin": {"type": "string", "description": "起点地址"},
                "destination": {"type": "string", "description": "终点地址"},
                "keywords": {
                    "type": "string",
                    "description": "搜索关键词，如'美食'、'咖啡厅'",
                },
                "city": {"type": "string", "description": "所在城市"},
            },
            "required": ["origin", "destination", "keywords"],
        }

    async def execute(
        self,
        origin: str = "",
        destination: str = "",
        keywords: str = "",
        city: str = "",
    ) -> str:
        result = await amap.search_between(
            origin, destination, keywords, city or settings.default_city
        )
        return json.dumps(result, ensure_ascii=False)

    def summarize(self, result_json: str) -> str:
        try:
            data = json.loads(result_json)
            pois = data.get("pois", [])
            dist = data.get("straight_distance_m", 0)
            return f"两点相距约{dist}m，沿途找到 {len(pois)} 个POI"
        except json.JSONDecodeError:
            return "查询完成"
