"""天气 API 客户端 — wttr.in"""

import httpx


async def get_weather(city: str) -> str:
    url = f"https://wttr.in/{city}?format=j1"
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            resp = await client.get(url)
            resp.raise_for_status()
            data = resp.json()

        current = data["current_condition"][0]
        weather_desc = current["weatherDesc"][0]["value"]
        temp_c = current["temp_C"]
        humidity = current.get("humidity", "")
        feel_like = current.get("FeelsLikeC", "")

        parts = [f"{city}当前天气：{weather_desc}，气温{temp_c}°C"]
        if feel_like:
            parts.append(f"体感{feel_like}°C")
        if humidity:
            parts.append(f"湿度{humidity}%")
        return "，".join(parts)

    except httpx.HTTPError as e:
        return f"错误：查询天气时遇到网络问题 - {e}"
    except (KeyError, IndexError) as e:
        return f"错误：解析天气数据失败，可能是城市名称无效 - {e}"
