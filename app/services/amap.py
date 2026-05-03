"""高德地图 API 客户端"""

import math
import httpx
from app.core.config import settings

BASE_URL = "https://restapi.amap.com"


async def _get(path: str, params: dict) -> dict:
    params["key"] = settings.amap_api_key
    async with httpx.AsyncClient(timeout=15) as client:
        resp = await client.get(f"{BASE_URL}{path}", params=params)
        resp.raise_for_status()
        data = resp.json()
        v3_ok = data.get("status") == "1"
        v4_ok = data.get("errcode") == 0
        if not v3_ok and not v4_ok:
            raise RuntimeError(
                f"高德API错误: {data.get('info') or data.get('message', '未知错误')}"
            )
        return data


async def geocode(address: str, city: str = "") -> dict:
    params = {"address": address}
    if city:
        params["city"] = city
    data = await _get("/v3/geocode/geo", params)
    geocodes = data.get("geocodes", [])
    if not geocodes:
        raise RuntimeError(f"未找到地址: {address}")
    loc = geocodes[0]["location"].split(",")
    return {
        "lng": float(loc[0]),
        "lat": float(loc[1]),
        "formatted_address": geocodes[0].get("formatted_address", address),
    }


async def search_poi(
    keywords: str,
    location: str = "",
    radius: int = 5000,
    city: str = "",
    offset: int = 15,
) -> list[dict]:
    params = {"keywords": keywords, "offset": offset, "extensions": "all"}
    if location:
        params["location"] = location
        params["radius"] = radius
    if city:
        params["city"] = city
    data = await _get(
        "/v3/place/around" if location else "/v3/place/text", params
    )
    pois = data.get("pois", [])
    return [
        {
            "name": p.get("name", ""),
            "address": p.get("address", ""),
            "location": p.get("location", ""),
            "distance": p.get("distance", ""),
            "type": p.get("type", ""),
            "rating": (
                p.get("biz_ext", {}).get("rating", "")
                if isinstance(p.get("biz_ext"), dict)
                else ""
            ),
        }
        for p in pois
    ]


async def _get_route_transit(
    origin_lng: float,
    origin_lat: float,
    dest_lng: float,
    dest_lat: float,
    city: str,
) -> dict:
    origin = f"{origin_lng},{origin_lat}"
    destination = f"{dest_lng},{dest_lat}"
    data = await _get(
        "/v3/direction/transit/integrated",
        {"origin": origin, "destination": destination, "city": city, "strategy": 0},
    )
    route = data.get("route", {})
    transits = route.get("transits", [])
    if not transits:
        return {"routes": []}
    results = []
    for t in transits[:3]:
        duration_min = int(t.get("duration", 0)) // 60
        distance_m = int(t.get("distance", 0))
        cost = t.get("cost", "0")
        walking_dist = int(t.get("walking_distance", 0))
        segments = []
        for seg in t.get("segments", []):
            bus_info = seg.get("bus", {})
            if bus_info:
                for bl in bus_info.get("buslines", []):
                    segments.append(
                        {
                            "type": (
                                "地铁"
                                if "SUBWAY" in str(bl.get("type", ""))
                                else "公交"
                            ),
                            "name": bl.get("name", ""),
                            "departure_stop": bl.get("departure_stop", {}).get(
                                "name", ""
                            ),
                            "arrival_stop": bl.get("arrival_stop", {}).get("name", ""),
                            "duration_min": int(bl.get("duration", 0)) // 60,
                            "station_count": int(bl.get("via_num", 0)) + 1,
                        }
                    )
            walking = seg.get("walking", {})
            if walking and walking.get("distance", "0") != "0":
                segments.append(
                    {
                        "type": "步行",
                        "name": f"步行{walking.get('distance', '0')}米",
                        "duration_min": int(walking.get("duration", 0)) // 60,
                        "distance": walking.get("distance", "0"),
                    }
                )
        results.append(
            {
                "mode": "transit",
                "duration_min": duration_min,
                "distance_m": distance_m,
                "cost_yuan": float(cost) if cost else 0,
                "walking_distance_m": walking_dist,
                "segments": segments,
            }
        )
    return {"routes": results}


async def _get_route_simple(
    origin_lng: float,
    origin_lat: float,
    dest_lng: float,
    dest_lat: float,
    mode: str,
) -> dict:
    path_map = {
        "driving": "/v3/direction/driving",
        "walking": "/v3/direction/walking",
        "bicycling": "/v4/direction/bicycling",
    }
    origin = f"{origin_lng},{origin_lat}"
    destination = f"{dest_lng},{dest_lat}"
    data = await _get(
        path_map[mode],
        {"origin": origin, "destination": destination, "strategy": 0},
    )
    route = data.get("route") or data.get("data", {})
    paths = route.get("paths", [])
    if not paths:
        return {"routes": []}
    p = paths[0]
    duration_min = int(p.get("duration", 0)) // 60
    distance_m = int(p.get("distance", 0))
    result = {
        "mode": mode,
        "duration_min": duration_min,
        "distance_m": distance_m,
    }
    if mode == "driving":
        result["cost_yuan"] = float(p.get("cost", 0) or 0)
    if mode == "bicycling":
        result["calories"] = p.get("calories", "")
    return {"routes": [result]}


async def get_route(
    origin_lng: float,
    origin_lat: float,
    dest_lng: float,
    dest_lat: float,
    mode: str,
    city: str = "",
) -> dict:
    if mode == "transit":
        return await _get_route_transit(
            origin_lng, origin_lat, dest_lng, dest_lat, city
        )
    return await _get_route_simple(origin_lng, origin_lat, dest_lng, dest_lat, mode)


async def search_between(
    origin_addr: str, dest_addr: str, keywords: str, city: str = ""
) -> dict:
    orig = await geocode(origin_addr, city)
    dest = await geocode(dest_addr, city)

    mid_lng = (orig["lng"] + dest["lng"]) / 2
    mid_lat = (orig["lat"] + dest["lat"]) / 2

    R = 6371000
    dlat = math.radians(dest["lat"] - orig["lat"])
    dlng = math.radians(dest["lng"] - orig["lng"])
    a = (
        math.sin(dlat / 2) ** 2
        + math.cos(math.radians(orig["lat"]))
        * math.cos(math.radians(dest["lat"]))
        * math.sin(dlng / 2) ** 2
    )
    straight_dist = R * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    radius = max(2000, min(15000, int(straight_dist * 0.8)))

    center = f"{mid_lng:.6f},{mid_lat:.6f}"
    pois = await search_poi(keywords, center, radius, city)

    return {
        "origin": {
            "address": orig["formatted_address"],
            "lng": orig["lng"],
            "lat": orig["lat"],
        },
        "destination": {
            "address": dest["formatted_address"],
            "lng": dest["lng"],
            "lat": dest["lat"],
        },
        "straight_distance_m": int(straight_dist),
        "search_center": center,
        "search_radius_m": radius,
        "pois": pois,
    }
