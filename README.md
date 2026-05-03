# 出行助手 (Map Agent)

基于 **LangGraph + 高德地图 + LLM** 的智能出行助手，支持多轮对话、实时流式输出、对话记忆压缩。

## 功能

| 功能 | 示例 | 涉及工具 |
|------|------|----------|
| 沿途 POI 搜索 | "坂田到岗头之间有什么美食" | `search_between` |
| 周边 POI 搜索 | "深圳北站附近有什么咖啡厅" | `search_poi` + `geocode` |
| 路线规划（单模式） | "从坂田坐地铁去海岸城怎么走" | `get_route` |
| 路线对比（全模式） | "坂田去岗头有哪些出行方式" | `get_all_routes` |
| 出门时间计算 | "下午五点前到岗头，我在坂田，几点出门" | `get_all_routes` + LLM 计算 |
| 实时天气 | "深圳今天天气怎么样" | `get_weather` |
| 多轮连续对话 | 上下文关联的追问 | LanguageGraph MemorySaver |
| 对话记忆压缩 | 超过 20 条消息自动压缩历史 | LLM 摘要 |

## 技术栈

- **框架**: LangGraph 1.x（状态图编排） + FastAPI（Web 服务）
- **LLM**: 兼容 OpenAI 接口的模型（Qwen / GLM / 等）
- **地图 API**: 高德地图 Web API（地理编码、POI 搜索、路径规划）
- **天气 API**: wttr.in
- **前端**: 原生 HTML/CSS/JS + marked.js（Markdown 渲染）
- **通信**: Server-Sent Events (SSE) 流式推送

## 目录结构

```
map_agent/
├── run.py                         # 应用入口（server / cli / single 三种模式）
├── requirements.txt               # Python 依赖
├── .env.example                   # 环境变量模板
├── .gitignore
├── README.md                      # 本文件
│
├── app/                           # 主应用包
│   ├── __init__.py                # 包标记
│   ├── main.py                    # FastAPI 应用创建、工具注册、路由挂载
│   │
│   ├── agent/                     # LangGraph Agent 层
│   │   ├── __init__.py
│   │   ├── state.py               # AgentState 状态定义（TypedDict）
│   │   ├── prompts.py             # 系统提示词模板
│   │   ├── nodes.py               # 图节点：think（LLM推理）、tools（工具执行）、should_continue（路由）
│   │   └── graph.py               # 图构建 + run_agent() SSE 流式生成器 + 记忆压缩
│   │
│   ├── tools/                     # 工具层（可插拔注册机制）
│   │   ├── __init__.py
│   │   ├── base.py                # BaseTool 抽象基类（定义 name/description/parameters/execute）
│   │   ├── registry.py            # ToolRegistry 工具注册中心（注册、执行、OpenAI schema、自动发现）
│   │   └── builtin/               # 内置工具集
│   │       ├── __init__.py
│   │       ├── amap_geocode.py    # GeocodeTool —— 地址 → 经纬度
│   │       ├── amap_poi.py        # SearchPoiTool + SearchBetweenTool —— 周边/沿途搜索
│   │       ├── amap_route.py      # GetRouteTool + GetAllRoutesTool —— 单模式/全模式路线规划
│   │       └── weather.py         # WeatherTool —— 实时天气查询
│   │
│   ├── services/                  # 外部 API 客户端层
│   │   ├── __init__.py
│   │   ├── amap.py                # 高德地图 API 封装（geocode / search_poi / get_route / search_between）
│   │   └── weather.py             # wttr.in 天气 API 封装
│   │
│   ├── api/                       # Web API 层
│   │   ├── __init__.py
│   │   ├── middleware.py           # CORS 跨域 + 请求日志中间件
│   │   └── routes/
│   │       ├── __init__.py
│   │       ├── chat.py             # POST /chat —— SSE 流式对话端点
│   │       └── health.py           # GET /health —— 健康检查端点
│   │
│   ├── core/                      # 基础设施层
│   │   ├── __init__.py
│   │   ├── config.py              # Pydantic Settings 配置（从 .env 加载）
│   │   ├── exceptions.py          # 自定义异常层次（AppError → ConfigError / APIError / ToolError / AgentError）
│   │   └── logging.py             # 日志配置
│   │
│   └── models/                    # 数据模型层
│       ├── __init__.py
│       └── schemas.py             # Pydantic 请求/响应模型（ChatRequest / ChatEvent / HealthResponse）
│
├── static/                        # 前端静态文件
│   └── index.html                 # 聊天界面（暗色主题、SSE 事件处理、Markdown 渲染、会话管理）
│
└── tests/                         # 测试目录
    ├── __init__.py
    └── conftest.py                # 测试 fixtures 配置
```

## 架构分层

```
┌────────────────────────────────────┐
│  static/index.html  (前端 UI)       │
├────────────────────────────────────┤
│  app/api/   (FastAPI + SSE)        │  ← Web 层
├────────────────────────────────────┤
│  app/agent/ (LangGraph 状态图)      │  ← 编排层
│    think → tools → think → end     │
├────────────────────────────────────┤
│  app/tools/ (工具注册 + 执行)       │  ← 工具层
├────────────────────────────────────┤
│  app/services/ (高德 API / 天气)    │  ← 服务层
├────────────────────────────────────┤
│  app/core/   (配置 / 日志 / 异常)   │  ← 基础设施层
│  app/models/ (Pydantic Schema)     │
└────────────────────────────────────┘
```

## LangGraph 图流程

```
用户输入
   │
   ▼
┌────────┐    有 tool_calls    ┌────────┐
│ think  │ ──────────────────→ │ tools  │
│ (LLM)  │                     │(执行工具)│
└────────┘ ←────────────────── └────────┘
   │                              │
   │ 无 tool_calls                │ 超 max_rounds
   ▼                              ▼
  END ◄───────────────────────────┘
```

- `think` 节点：ChatOpenAI + `bind_tools()`，流式推理，token 实时推送到前端
- `tools` 节点：遍历 tool_calls，调用 ToolRegistry，返回 ToolMessage
- `should_continue`：有工具调用且未超 5 轮 → `tools`，否则 → `end`
- `MemorySaver`：按 session_id 自动持久化对话状态
- 记忆压缩：每次对话结束后检查消息数，超过 20 条触发 LLM 摘要压缩

## 流式事件类型 (SSE)

| event 类型 | 含义 | 携带字段 |
|-----------|------|----------|
| `thinking` | Agent 开始分析 | `content` |
| `tool_call` | 调用工具 | `name`, `args` |
| `tool_result` | 工具返回结果 | `name`, `summary` |
| `token` | LLM 流式文本 | `content` |
| `done` | 响应结束 | — |
| `error` | 发生错误 | `content` |
| `status` | 状态提示（如压缩中） | `content` |

## 使用方式

```bash
# 安装依赖
pip install -r requirements.txt

# 配置 .env（参考 .env.example）
cp .env.example .env
# 编辑 .env 填入 AMAP_API_KEY 和 LLM_API_KEY

# Web 模式（默认）
python run.py                # → http://localhost:8080

# 命令行交互
python run.py --cli

# 单次查询
python run.py 坂田到岗头之间有什么美食
```

## 新增工具指南

1. 在 `app/tools/builtin/` 下创建文件，继承 `BaseTool`
2. 实现 `name`、`description`、`parameters()`、`execute()`
3. 重启服务，`ToolRegistry.auto_discover()` 会自动注册

```python
from app.tools.base import BaseTool

class MyTool(BaseTool):
    name = "my_tool"
    description = "我的自定义工具"

    def parameters(self) -> dict:
        return {
            "type": "object",
            "properties": {
                "query": {"type": "string", "description": "查询参数"},
            },
            "required": ["query"],
        }

    async def execute(self, query: str = "") -> str:
        return f"结果: {query}"

    def summarize(self, result_json: str) -> str:
        return result_json[:50]
```
