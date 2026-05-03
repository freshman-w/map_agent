"""路线规划工具"""

import asyncio
import json
from app.tools.base import BaseTool
from app.services import amap
from app.core.config import settings


class GetRouteTool(BaseTool):
    name = "get_route"
    description = "获取两个地点之间指定出行方式的路线规划，返回耗时、距离、费用、具体换乘方案。"

    def parameters(self) -> dict:
        return {
            "type": "object",
            "properties": {
                "origin": {"type": "string", "description": "起点地址"},
                "destination": {"type": "string", "description": "终点地址"},
                "mode": {
                    "type": "string",
                    "enum": ["transit", "driving", "walking", "bicycling"],
                    "description": "出行方式：transit=公交地铁, driving=驾车, walking=步行, bicycling=骑行",
                },
                "city": {"type": "string", "description": "所在城市"},
            },
            "required": ["origin", "destination", "mode"],
        }

    async def execute(
        self,
        origin: str = "",
        destination: str = "",
        mode: str = "transit",
        city: str = "",
    ) -> str:
        city = city or settings.default_city
        orig = await amap.geocode(origin, city)
        dest = await amap.geocode(destination, city)
        result = await amap.get_route(
            orig["lng"], orig["lat"], dest["lng"], dest["lat"], mode, city
        )
        result["origin"] = orig["formatted_address"]
        result["destination"] = dest["formatted_address"]
        return json.dumps(result, ensure_ascii=False)

    def summarize(self, result_json: str) -> str:
        try:
            data = json.loads(result_json)
            routes = data.get("routes", [])
            if routes:
                r = routes[0]
                return f"{r.get('mode','')}: 约{r.get('duration_min',0)}分钟, {r.get('distance_m',0)}m"
            return "未找到路线"
        except json.JSONDecodeError:
            return "查询完成"


class GetAllRoutesTool(BaseTool):
    name = "get_all_routes"
    description = (
        "同时查询所有出行方式（公交、驾车、步行、骑行）的路线，用于对比方案和规划出行时间。"
        "当用户需要规划'几点出门'时，先调用此工具获取各方式耗时。"
    )

    def parameters(self) -> dict:
        return {
            "type": "object",
            "properties": {
                "origin": {"type": "string", "description": "起点地址"},
                "destination": {"type": "string", "description": "终点地址"},
                "city": {"type": "string", "description": "所在城市"},
            },
            "required": ["origin", "destination"],
        }

    async def execute(
        self, origin: str = "", destination: str = "", city: str = ""
    ) -> str:
        city = city or settings.default_city
        orig = await amap.geocode(origin, city)
        dest = await amap.geocode(destination, city)

        modes = ["transit", "driving", "walking", "bicycling"]
        tasks = [
            amap.get_route(
                orig["lng"], orig["lat"], dest["lng"], dest["lat"], m, city
            )
            for m in modes
        ]
        route_results = await asyncio.gather(*tasks, return_exceptions=True)

        all_routes = {}
        for mode, r in zip(modes, route_results):
            if isinstance(r, Exception):
                all_routes[mode] = {"error": str(r)}
            else:
                all_routes[mode] = r.get("routes", [])

        return json.dumps(
            {
                "origin": orig["formatted_address"],
                "destination": dest["formatted_address"],
                "routes": all_routes,
            },
            ensure_ascii=False,
        )

    def summarize(self, result_json: str) -> str:
        try:
            data = json.loads(result_json)
            routes = data.get("routes", {})
            parts = []
            mode_names = {
                "transit": "公交",
                "driving": "驾车",
                "walking": "步行",
                "bicycling": "骑行",
            }
            for mode, rlist in routes.items():
                if rlist and not isinstance(rlist, str) and "error" not in str(rlist):
                    label = mode_names.get(mode, mode)
                    dur = rlist[0].get("duration_min", "?")
                    parts.append(f"{label}={dur}min")
            return " | ".join(parts) if parts else "查询完成"
        except (json.JSONDecodeError, TypeError):
            return "查询完成"
