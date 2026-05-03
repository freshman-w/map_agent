const pptxgen = require("pptxgenjs");
const React = require("react");
const ReactDOMServer = require("react-dom/server");
const sharp = require("sharp");

const { FaSearch, FaRoute, FaCloudSun, FaRobot, FaBrain, FaCogs, FaLayerGroup, FaCode, FaCheckCircle, FaExchangeAlt, FaServer, FaDesktop, FaMemory, FaMapMarkedAlt, FaClock } = require("react-icons/fa");

async function iconPng(Icon, color, size = 256) {
  const svg = ReactDOMServer.renderToStaticMarkup(
    React.createElement(Icon, { color, size: String(size) })
  );
  const buf = await sharp(Buffer.from(svg)).png().toBuffer();
  return "image/png;base64," + buf.toString("base64");
}

// ─── Palette ───
const C = {
  bg: "1A1A2E", card: "222240", card2: "282850",
  accent: "7C8CF8", accLt: "A0B0FF",
  teal: "0EA5B8", tealLt: "22D3EE",
  white: "FFFFFF", text: "E0E0E0", mute: "8A8AAA",
  gold: "F59E0B", green: "10B981", coral: "F96167", border: "2A2A4A",
};

const mkShadow = () => ({ type: "outer", color: "000000", blur: 4, offset: 2, angle: 135, opacity: 0.12 });

function iconCircle(s, x, y, d, icon, bg) {
  s.addShape(s._shapes.OVAL, { x, y, w: d, h: d, fill: { color: bg, transparency: 22 } });
  const p = d * 0.22;
  s.addImage({ data: icon, x: x + p, y: y + p, w: d - p * 2, h: d - p * 2 });
}

function cardBox(s, x, y, w, h, fill) {
  s.addShape(s._shapes.RECTANGLE, { x, y, w, h, fill: { color: fill || C.card }, shadow: mkShadow() });
}

function titleBar(s, text) {
  s.addText(text, { x: 0.75, y: 0.35, w: 9, h: 0.55, fontSize: 30, fontFace: "Arial Black", color: C.white, bold: true, margin: 0 });
}

async function main() {
  const pres = new pptxgen();
  pres.layout = "LAYOUT_16x9";
  pres.author = "Map Agent Team";
  pres.title = "出行助手 (Map Agent) 项目汇报";

  // Pre-render icons
  const I = {
    map:  await iconPng(FaMapMarkedAlt, `#${C.accent}`),
    robot: await iconPng(FaRobot, `#${C.accent}`),
    route: await iconPng(FaRoute, `#${C.teal}`),
    search: await iconPng(FaSearch, `#${C.accent}`),
    exchange: await iconPng(FaExchangeAlt, `#${C.teal}`),
    clock: await iconPng(FaClock, `#${C.gold}`),
    memory: await iconPng(FaMemory, `#${C.coral}`),
    weather: await iconPng(FaCloudSun, `#${C.gold}`),
    cogs: await iconPng(FaCogs, `#${C.accLt}`),
    brain: await iconPng(FaBrain, `#${C.coral}`),
    layer: await iconPng(FaLayerGroup, `#${C.teal}`),
    check: await iconPng(FaCheckCircle, `#${C.green}`),
    server: await iconPng(FaServer, `#${C.accLt}`),
    desktop: await iconPng(FaDesktop, `#${C.teal}`),
  };

  // Attach shapes ref to slide objects via prototype
  // We store a reference directly on each slide object after creation
  function newSlide() {
    const s = pres.addSlide();
    s.background = { color: C.bg };
    s._shapes = pres.shapes;
    return s;
  }

  // ============================================================
  // SLIDE 1 — TITLE
  // ============================================================
  {
    const s = newSlide();
    s.addShape(pres.shapes.OVAL, { x: -1.5, y: -1.2, w: 4, h: 4, fill: { color: C.accent, transparency: 93 } });
    s.addShape(pres.shapes.OVAL, { x: 7.5, y: 3.0, w: 5, h: 5, fill: { color: C.teal, transparency: 93 } });
    iconCircle(s, 4.25, 0.9, 1.0, I.map, C.accent);
    s.addText("出行助手 (Map Agent)", { x: 1.5, y: 2.15, w: 7.0, h: 0.9, fontSize: 42, fontFace: "Arial Black", color: C.white, bold: true, align: "center", margin: 0 });
    s.addText("基于 LangGraph + 高德地图 + LLM 的智能出行助手", { x: 1.5, y: 3.05, w: 7.0, h: 0.5, fontSize: 18, fontFace: "Calibri", color: C.accLt, align: "center", margin: 0 });
    s.addText("项目技术汇报", { x: 1.5, y: 4.3, w: 7.0, h: 0.4, fontSize: 14, fontFace: "Calibri", color: C.mute, align: "center", margin: 0 });
  }

  // ============================================================
  // SLIDE 2 — PROJECT OVERVIEW
  // ============================================================
  {
    const s = newSlide();
    titleBar(s, "项目概述");
    s.addText([
      { text: "出行助手", options: { bold: true, fontSize: 18, color: C.accLt, breakLine: true } },
      { text: "基于 LangGraph 状态图编排框架，集成高德地图 API 与 LLM 大语言模型，", options: { breakLine: true } },
      { text: "提供沿途搜索、路线规划、天气查询、出门时间计算等智能出行服务。", options: { breakLine: true } },
      { text: "支持 Web 界面、命令行、单次查询三种交互模式，具备多轮对话与记忆压缩能力。", options: {} },
    ], { x: 0.75, y: 1.25, w: 8.8, h: 1.3, fontSize: 15, fontFace: "Calibri", color: C.text, align: "left", valign: "top", lineSpacingMultiple: 1.5 });

    const stats = [
      ["5", "内置工具", I.cogs],
      ["4", "出行方式", I.route],
      ["7", "SSE 事件", I.exchange],
      ["3", "运行模式", I.desktop],
    ];
    const cw = 2.0, sx = 0.75, gap = 0.27;
    stats.forEach(([n, l, ic], i) => {
      const cx = sx + i * (cw + gap);
      cardBox(s, cx, 2.85, cw, 1.85);
      iconCircle(s, cx + 0.72, 3.0, 0.55, ic, C.accent);
      s.addText(n, { x: cx, y: 3.65, w: cw, h: 0.5, fontSize: 32, fontFace: "Arial Black", color: C.white, bold: true, align: "center", margin: 0 });
      s.addText(l, { x: cx, y: 4.1, w: cw, h: 0.3, fontSize: 12, fontFace: "Calibri", color: C.mute, align: "center", margin: 0 });
    });

    s.addText("技术栈", { x: 0.75, y: 5.0, w: 1.4, h: 0.33, fontSize: 13, fontFace: "Arial Black", color: C.mute, margin: 0 });
    const badges = ["LangGraph", "FastAPI", "ChatOpenAI", "高德 API", "wttr.in", "SSE", "原生 HTML/CSS/JS"];
    let bx = 2.2;
    badges.forEach(b => {
      const bw = b.length * 0.155 + 0.3;
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: bx, y: 5.0, w: bw, h: 0.33, fill: { color: C.card2 }, rectRadius: 0.05 });
      s.addText(b, { x: bx, y: 5.0, w: bw, h: 0.33, fontSize: 10, fontFace: "Calibri", color: C.accLt, align: "center", valign: "middle", margin: 0 });
      bx += bw + 0.1;
    });
  }

  // ============================================================
  // SLIDE 3 — REQUIREMENTS
  // ============================================================
  {
    const s = newSlide();
    titleBar(s, "需求分析");

    // LEFT: functional
    s.addText("功能需求", { x: 0.75, y: 1.2, w: 4.3, h: 0.4, fontSize: 18, fontFace: "Arial Black", color: C.accLt, margin: 0 });
    cardBox(s, 0.75, 1.7, 4.3, 3.55);
    [
      ["沿途 POI 搜索", "搜索两地点之间的美食、商场等兴趣点"],
      ["周边 POI 搜索", "指定位置周边指定范围内的 POI 检索"],
      ["路线规划", "支持公交、驾车、步行、骑行四种方式"],
      ["路线对比", "同时获取所有出行方式数据进行对比"],
      ["出门时间计算", "根据期望到达时间反推出门时间"],
      ["实时天气查询", "获取指定城市当前天气信息"],
    ].forEach(([t, d], i) => {
      const y = 1.85 + i * 0.55;
      s.addShape(pres.shapes.OVAL, { x: 0.95, y: y + 0.06, w: 0.18, h: 0.18, fill: { color: C.accent } });
      s.addText(t, { x: 1.25, y: y, w: 3.5, h: 0.25, fontSize: 13, fontFace: "Calibri", color: C.white, bold: true, margin: 0 });
      s.addText(d, { x: 1.25, y: y + 0.25, w: 3.5, h: 0.22, fontSize: 10.5, fontFace: "Calibri", color: C.mute, margin: 0 });
    });

    // RIGHT: non-functional
    s.addText("非功能需求", { x: 5.35, y: 1.2, w: 4.3, h: 0.4, fontSize: 18, fontFace: "Arial Black", color: C.tealLt, margin: 0 });
    cardBox(s, 5.35, 1.7, 4.3, 3.55);
    [
      ["流式响应", "LLM Token 实时推送到前端"],
      ["多轮对话", "LangGraph MemorySaver 持久化"],
      ["记忆管理", "超 20 条消息自动 LLM 摘要压缩"],
      ["可扩展性", "工具可插拔注册，自动发现"],
      ["多模式运行", "Web / CLI / Single 三种"],
      ["错误处理", "分层异常体系，优雅降级"],
    ].forEach(([t, d], i) => {
      const y = 1.85 + i * 0.55;
      s.addShape(pres.shapes.OVAL, { x: 5.55, y: y + 0.06, w: 0.18, h: 0.18, fill: { color: C.teal } });
      s.addText(t, { x: 5.85, y: y, w: 3.5, h: 0.25, fontSize: 13, fontFace: "Calibri", color: C.white, bold: true, margin: 0 });
      s.addText(d, { x: 5.85, y: y + 0.25, w: 3.5, h: 0.22, fontSize: 10.5, fontFace: "Calibri", color: C.mute, margin: 0 });
    });
  }

  // ============================================================
  // SLIDE 4 — TECHNICAL ARCHITECTURE
  // ============================================================
  {
    const s = newSlide();
    titleBar(s, "技术架构");

    const layers = [
      ["前端 UI", "原生 HTML/CSS/JS + marked.js", C.accent, 4.5],
      ["Web 层 (FastAPI + SSE)", "RESTful 路由 · CORS · 请求日志中间件", C.accent, 6.5],
      ["编排层 (LangGraph)", "think → tools 循环 · MemorySaver · 记忆压缩", C.coral, 7.5],
      ["工具层 (BaseTool + Registry)", "可插拔注册 · OpenAI Schema · 自动发现", C.teal, 8.0],
      ["服务层 (Amap / Weather)", "高德 API · wttr.in · httpx 异步", C.gold, 7.5],
      ["基础设施层", "Pydantic 配置 · 异常体系 · 日志 · Schema", C.mute, 8.0],
    ];

    const startY = 1.3, lh = 0.63, lg = 0.08;
    layers.forEach(([name, sub, color, w], i) => {
      const y = startY + i * (lh + lg);
      const x = (10 - w) / 2;
      s.addShape(pres.shapes.RECTANGLE, { x, y, w, h: lh, fill: { color: C.card }, line: { color, width: 1.5 } });
      s.addShape(pres.shapes.RECTANGLE, { x, y, w: 0.07, h: lh, fill: { color } });
      s.addText(name, { x: x + 0.22, y: y + 0.06, w: w - 0.4, h: 0.28, fontSize: 14, fontFace: "Arial Black", color, bold: true, margin: 0 });
      s.addText(sub, { x: x + 0.22, y: y + 0.34, w: w - 0.4, h: 0.24, fontSize: 10, fontFace: "Calibri", color: C.mute, margin: 0 });
      if (i < layers.length - 1) {
        s.addText("▼", { x: (10 - 0.3) / 2, y: y + lh - 0.02, w: 0.3, h: lg + 0.04, fontSize: 9, color: C.border, align: "center", valign: "middle", margin: 0 });
      }
    });

    // Side metrics
    [["4", "分层"], ["5", "工具"], ["7", "事件"], ["3", "模式"]].forEach(([v, d], i) => {
      const my = 1.35 + i * 1.05;
      cardBox(s, 8.25, my, 1.45, 0.93, C.card2);
      s.addText(v, { x: 8.25, y: my + 0.06, w: 1.45, h: 0.38, fontSize: 24, fontFace: "Arial Black", color: C.accLt, bold: true, align: "center", margin: 0 });
      s.addText(d, { x: 8.25, y: my + 0.48, w: 1.45, h: 0.25, fontSize: 10, fontFace: "Calibri", color: C.mute, align: "center", margin: 0 });
    });
  }

  // ============================================================
  // SLIDE 5 — LangGraph AGENT FLOW
  // ============================================================
  {
    const s = newSlide();
    titleBar(s, "LangGraph Agent 流程");

    const nx = 1.2, ny = 1.6, nw = 3.0, nh = 2.0;
    // Think
    cardBox(s, nx, ny, nw, nh);
    s.addShape(pres.shapes.RECTANGLE, { x: nx, y: ny, w: 0.07, h: nh, fill: { color: C.accent } });
    s.addText("Think 节点", { x: nx + 0.22, y: ny + 0.18, w: nw - 0.4, h: 0.35, fontSize: 17, fontFace: "Arial Black", color: C.accLt, margin: 0 });
    s.addText([
      { text: "ChatOpenAI + bind_tools()", options: { breakLine: true } },
      { text: "流式推理 (astream)", options: { breakLine: true } },
      { text: "Token 实时推送前端", options: { breakLine: true } },
      { text: "System Prompt 含时间/城市/历史摘要", options: {} },
    ], { x: nx + 0.22, y: ny + 0.65, w: nw - 0.4, h: 1.1, fontSize: 11, fontFace: "Calibri", color: C.text, lineSpacingMultiple: 1.4 });

    // Tools
    const tx = 5.8;
    cardBox(s, tx, ny, nw, nh);
    s.addShape(pres.shapes.RECTANGLE, { x: tx, y: ny, w: 0.07, h: nh, fill: { color: C.teal } });
    s.addText("Tools 节点", { x: tx + 0.22, y: ny + 0.18, w: nw - 0.4, h: 0.35, fontSize: 17, fontFace: "Arial Black", color: C.tealLt, margin: 0 });
    s.addText([
      { text: "遍历 tool_calls", options: { breakLine: true } },
      { text: "调用 ToolRegistry.execute()", options: { breakLine: true } },
      { text: "发送 tool_call/tool_result 事件", options: { breakLine: true } },
      { text: "返回 ToolMessage 列表", options: {} },
    ], { x: tx + 0.22, y: ny + 0.65, w: nw - 0.4, h: 1.1, fontSize: 11, fontFace: "Calibri", color: C.text, lineSpacingMultiple: 1.4 });

    // Arrow think → tools
    s.addShape(pres.shapes.LINE, { x: nx + nw, y: ny + nh / 2, w: tx - nx - nw, h: 0, line: { color: C.accent, width: 2.5 } });
    s.addText("有 tool_calls", { x: nx + nw + 0.08, y: ny + nh / 2 - 0.33, w: 1.2, h: 0.22, fontSize: 9, fontFace: "Calibri", color: C.accLt, margin: 0 });

    // Return tools → think (bottom)
    s.addShape(pres.shapes.LINE, { x: tx + nw / 2, y: ny + nh, w: 0, h: 0.45, line: { color: C.teal, width: 2.5 } });
    s.addShape(pres.shapes.LINE, { x: tx + nw / 2, y: ny + nh + 0.45, w: tx + nw / 2 - (nx + nw / 2), h: 0, line: { color: C.teal, width: 2.5 } });
    s.addText("返回 Think", { x: 3.6, y: ny + nh + 0.12, w: 2.6, h: 0.22, fontSize: 9, fontFace: "Calibri", color: C.tealLt, align: "center", margin: 0 });

    // No tools → END
    s.addShape(pres.shapes.LINE, { x: nx + nw / 2, y: ny + nh + 0.45, w: 0, h: 0.38, line: { color: C.gold, width: 2, dashType: "dash" } });
    s.addText("无 tool_calls / 超 5 轮 → END", { x: nx + nw / 2 - 1.6, y: ny + nh + 0.53, w: 3.2, h: 0.22, fontSize: 9, fontFace: "Calibri", color: C.gold, align: "center", margin: 0 });

    // Bottom: mechanisms
    cardBox(s, 0.25, 4.2, 9.5, 1.25, C.card2);
    s.addText([
      { text: "关键机制", options: { bold: true, fontSize: 13, color: C.accLt, breakLine: true } },
      { text: "MemorySaver: 按 session_id 持久化对话状态，支持多轮上下文关联", options: { breakLine: true } },
      { text: "记忆压缩: 消息 > 20 条 → LLM 生成摘要 (≤200字) → 保留最近 6 条 + compressed_summary", options: { breakLine: true } },
      { text: "should_continue 路由: 有工具调用且 < 5 轮 → tools，否则 → end", options: {} },
    ], { x: 0.55, y: 4.27, w: 9, h: 1.1, fontSize: 11.5, fontFace: "Calibri", color: C.text, lineSpacingMultiple: 1.55 });
  }

  // ============================================================
  // SLIDE 6 — TOOL SYSTEM
  // ============================================================
  {
    const s = newSlide();
    titleBar(s, "工具系统设计");

    // Left
    s.addText("可插拔工具架构", { x: 0.75, y: 1.25, w: 4.2, h: 0.35, fontSize: 16, fontFace: "Arial Black", color: C.accLt, margin: 0 });
    [
      ["BaseTool (抽象基类)", "name · description · parameters()\nexecute() · summarize() · to_openai_schema()", C.accent],
      ["ToolRegistry (注册中心)", "register() · get() · execute()\nto_openai_schemas() · auto_discover()", C.teal],
      ["auto_discover (自动发现)", "pkgutil 遍历 builtin/ → 收集\nBaseTool 子类 → 实例化并注册", C.gold],
    ].forEach(([t, d, c], i) => {
      const y = 1.72 + i * 1.05;
      cardBox(s, 0.75, y, 4.2, 0.92);
      s.addShape(pres.shapes.RECTANGLE, { x: 0.75, y, w: 0.07, h: 0.92, fill: { color: c } });
      s.addText(t, { x: 1.0, y: y + 0.06, w: 3.7, h: 0.26, fontSize: 14, fontFace: "Arial Black", color: C.white, margin: 0 });
      s.addText(d, { x: 1.0, y: y + 0.34, w: 3.7, h: 0.5, fontSize: 10, fontFace: "Consolas", color: C.mute, lineSpacingMultiple: 1.3, margin: 0 });
    });
    s.addText("继承 ▼", { x: 2.4, y: 2.64, w: 1.2, h: 0.18, fontSize: 9, fontFace: "Calibri", color: C.accent, align: "center", margin: 0 });
    s.addText("注册 ▼", { x: 2.4, y: 3.69, w: 1.2, h: 0.18, fontSize: 9, fontFace: "Calibri", color: C.teal, align: "center", margin: 0 });

    // Right: 6 tools
    s.addText("内置工具集 (6 个)", { x: 5.35, y: 1.25, w: 4.2, h: 0.35, fontSize: 16, fontFace: "Arial Black", color: C.tealLt, margin: 0 });
    [
      ["GeocodeTool", "地址 → 经纬度", I.search, C.accent],
      ["SearchPoiTool", "周边 POI 搜索", I.search, C.accent],
      ["SearchBetweenTool", "两地间沿途搜索", I.map, C.teal],
      ["GetRouteTool", "单模式路线规划", I.route, C.teal],
      ["GetAllRoutesTool", "全模式路线对比", I.exchange, C.gold],
      ["WeatherTool", "实时天气查询", I.weather, C.gold],
    ].forEach(([n, d, ic, c], i) => {
      const y = 1.72 + i * 0.75;
      cardBox(s, 5.35, y, 4.2, 0.63);
      s.addShape(pres.shapes.RECTANGLE, { x: 5.35, y, w: 0.06, h: 0.63, fill: { color: c } });
      iconCircle(s, 5.55, y + 0.1, 0.43, ic, c);
      s.addText(n, { x: 6.12, y: y + 0.04, w: 3.1, h: 0.24, fontSize: 12, fontFace: "Arial Black", color: C.white, margin: 0 });
      s.addText(d, { x: 6.12, y: y + 0.3, w: 3.1, h: 0.22, fontSize: 10, fontFace: "Calibri", color: C.mute, margin: 0 });
    });

    s.addText("新增工具只需继承 BaseTool → 放入 builtin/ → 重启自动注册，零改动现有代码", {
      x: 0.75, y: 5.1, w: 9, h: 0.3, fontSize: 11.5, fontFace: "Calibri", color: C.green, italic: true, margin: 0,
    });
  }

  // ============================================================
  // SLIDE 7 — API & SSE
  // ============================================================
  {
    const s = newSlide();
    titleBar(s, "API 与通信层");

    // Left: SSE
    s.addText("SSE 流式推送", { x: 0.75, y: 1.25, w: 4.5, h: 0.35, fontSize: 16, fontFace: "Arial Black", color: C.accLt, margin: 0 });
    cardBox(s, 0.75, 1.75, 4.5, 2.3);
    s.addText([
      { text: "POST /chat", options: { bold: true, color: C.accLt, breakLine: true } },
      { text: "  ↓", options: { color: C.mute, breakLine: true } },
      { text: "StreamingResponse", options: { color: C.tealLt, breakLine: true } },
      { text: "  (text/event-stream)", options: { color: C.mute, breakLine: true } },
      { text: "  ↓", options: { color: C.mute, breakLine: true } },
      { text: "asyncio.Queue → SSE 事件", options: { color: C.text, breakLine: true } },
      { text: "  ↓", options: { color: C.mute, breakLine: true } },
      { text: "event: <type>\\ndata: <json>\\n\\n", options: { color: C.gold } },
    ], { x: 1.0, y: 1.85, w: 4, h: 2.0, fontSize: 12, fontFace: "Consolas", color: C.text, lineSpacingMultiple: 1.35 });

    // Right: events
    s.addText("7 种 SSE 事件", { x: 5.55, y: 1.25, w: 4.0, h: 0.35, fontSize: 16, fontFace: "Arial Black", color: C.tealLt, margin: 0 });
    [
      ["thinking", "Agent 开始分析", C.accent],
      ["tool_call", "调用工具 (name+args)", C.teal],
      ["tool_result", "工具结果 (summary)", C.green],
      ["token", "LLM 流式文本", C.accLt],
      ["done", "响应结束", C.gold],
      ["error", "发生错误", C.coral],
      ["status", "状态提示", C.mute],
    ].forEach(([t, d, c], i) => {
      const y = 1.75 + i * 0.46;
      s.addShape(pres.shapes.RECTANGLE, { x: 5.55, y, w: 1.2, h: 0.34, fill: { color: c, transparency: 22 } });
      s.addText(t, { x: 5.55, y, w: 1.2, h: 0.34, fontSize: 10, fontFace: "Consolas", color: c === C.mute ? C.white : c, bold: true, align: "center", valign: "middle", margin: 0 });
      s.addText(d, { x: 6.9, y, w: 3, h: 0.34, fontSize: 11, fontFace: "Calibri", color: C.text, valign: "middle", margin: 0 });
    });

    // Design highlights
    s.addText("设计要点", { x: 0.75, y: 4.3, w: 2, h: 0.3, fontSize: 14, fontFace: "Arial Black", color: C.gold, margin: 0 });
    [
      "asyncio.Queue 解耦 Agent 执行与 SSE 推送，实现真正的实时流式输出",
      "通过 configurable._event_emitter 回调从节点内部传递事件到 SSE 流",
      "响应头 Cache-Control: no-cache + X-Accel-Buffering: no 确保实时性",
      "CORS 全开 + RequestLogMiddleware，开发友好且可观测",
    ].forEach((p, i) => {
      s.addShape(pres.shapes.OVAL, { x: 0.9, y: 4.7 + i * 0.28, w: 0.12, h: 0.12, fill: { color: C.gold } });
      s.addText(p, { x: 1.15, y: 4.65 + i * 0.28, w: 8.5, h: 0.25, fontSize: 11, fontFace: "Calibri", color: C.text, margin: 0 });
    });
  }

  // ============================================================
  // SLIDE 8 — FEATURE IMPLEMENTATION
  // ============================================================
  {
    const s = newSlide();
    titleBar(s, "功能实现详解");

    [
      ["沿途 POI 搜索", "search_between", "geocode 起终点 → 计算中点 + Haversine 距离 → 动态搜索半径 → search_poi", I.map, C.accent],
      ["路线规划 (全模式)", "get_all_routes", "geocode → asyncio.gather(4种模式) → 汇总对比 → Markdown 表格", I.exchange, C.teal],
      ["出门时间计算", "get_all_routes + LLM", "获取路线耗时 → LLM 用期望到达时间 − 耗时 − 缓冲(5-10min) → 出门时间", I.clock, C.gold],
      ["多轮对话 + 记忆", "MemorySaver + LLM", "session_id 关联状态 → >20条消息 → LLM 摘要(≤200字) → 保留6条 + compressed_summary", I.memory, C.coral],
      ["实时天气", "get_weather", "wttr.in API → 解析当前天气/气温/体感温度/湿度 → 格式化输出", I.weather, C.gold],
    ].forEach(([t, tool, flow, ic, c], i) => {
      const y = 1.2 + i * 0.88;
      cardBox(s, 0.6, y, 9.0, 0.76);
      iconCircle(s, 0.78, y + 0.13, 0.5, ic, c);
      s.addText(t, { x: 1.4, y: y + 0.04, w: 2.5, h: 0.28, fontSize: 15, fontFace: "Arial Black", color: C.white, margin: 0 });
      s.addText(tool, { x: 4.0, y: y + 0.04, w: 2.0, h: 0.28, fontSize: 10, fontFace: "Consolas", color: c, margin: 0 });
      s.addText(flow, { x: 1.4, y: y + 0.40, w: 7.8, h: 0.28, fontSize: 11, fontFace: "Calibri", color: C.mute, margin: 0 });
    });
  }

  // ============================================================
  // SLIDE 9 — KEY DECISIONS
  // ============================================================
  {
    const s = newSlide();
    titleBar(s, "核心技术决策");

    [
      ["为何选择 LangGraph？", "内置状态管理 + MemorySaver 持久化，状态图循环结构天然匹配 Agent think-tools 循环。比自建循环更可靠，比 LangChain Agent 更灵活可控。", C.accent],
      ["为何用 SSE 而非 WebSocket？", "单向流式推送场景足够，实现简单（无需握手/心跳），浏览器原生 ReadableStream。FastAPI StreamingResponse 开箱即用。", C.teal],
      ["为何设计可插拔工具系统？", "pkgutil 自动发现 + 抽象基类，新增工具零改动注册中心。BaseTool.to_openai_schema() 自动生成 OpenAI function calling 格式。", C.gold],
      ["为何需要记忆压缩？", "多轮对话中历史消息累积会超出 LLM 上下文 + 增加 Token 成本。LLM 摘要压缩保留关键信息（地点/路线/偏好），200 字以内。", C.coral],
      ["为何用 asyncio.gather 并发？", "get_all_routes 需同时查询 4 种出行方式，asyncio.gather 并发请求，总耗时 ≈ max(各请求)，而非 sum(各请求)。", C.green],
    ].forEach(([q, a, c], i) => {
      const y = 1.2 + i * 0.88;
      cardBox(s, 0.6, y, 9.0, 0.78);
      s.addShape(pres.shapes.RECTANGLE, { x: 0.6, y, w: 0.07, h: 0.78, fill: { color: c } });
      s.addText(q, { x: 0.88, y: y + 0.06, w: 8.4, h: 0.26, fontSize: 13, fontFace: "Arial Black", color: c, margin: 0 });
      s.addText(a, { x: 0.88, y: y + 0.34, w: 8.4, h: 0.36, fontSize: 11, fontFace: "Calibri", color: C.text, margin: 0, lineSpacingMultiple: 1.25 });
    });
  }

  // ============================================================
  // SLIDE 10 — FINAL RESULTS
  // ============================================================
  {
    const s = newSlide();
    titleBar(s, "最终效果展示");

    // Capability bars
    [
      ["沿途搜索", 100, C.accent],
      ["路线规划", 100, C.teal],
      ["天气查询", 100, C.gold],
      ["出门计算", 90, C.coral],
      ["多轮对话", 95, C.green],
      ["记忆压缩", 85, C.accLt],
      ["流式输出", 100, C.accent],
      ["工具扩展", 95, C.teal],
    ].forEach(([n, v, c], i) => {
      const y = 1.2 + i * 0.48;
      s.addText(n, { x: 0.75, y, w: 1.2, h: 0.3, fontSize: 12, fontFace: "Calibri", color: C.text, align: "right", margin: 0 });
      s.addShape(pres.shapes.RECTANGLE, { x: 2.1, y: y + 0.08, w: 3.2, h: 0.14, fill: { color: C.border } });
      s.addShape(pres.shapes.RECTANGLE, { x: 2.1, y: y + 0.08, w: 3.2 * v / 100, h: 0.14, fill: { color: c } });
      s.addText(`${v}%`, { x: 5.4, y, w: 0.6, h: 0.3, fontSize: 11, fontFace: "Calibri", color: c, margin: 0 });
    });

    // Right: examples
    s.addText("典型对话示例", { x: 6.5, y: 1.2, w: 3.0, h: 0.3, fontSize: 15, fontFace: "Arial Black", color: C.tealLt, margin: 0 });
    [
      ["坂田到岗头之间有什么美食？", "→ search_between → 15 个沿途 POI"],
      ["下午五点前到岗头，几点出门？", "→ get_all_routes → LLM 计算 → 16:15"],
      ["深圳北站附近有什么咖啡厅？", "→ geocode + search_poi → 10 家"],
      ["深圳今天天气怎么样？", "→ get_weather → 28°C 多云"],
    ].forEach(([q, a], i) => {
      const y = 1.6 + i * 0.88;
      s.addText(q, { x: 6.5, y, w: 3.2, h: 0.26, fontSize: 11, fontFace: "Calibri", color: C.white, italic: true, margin: 0 });
      s.addText(a, { x: 6.5, y: y + 0.28, w: 3.2, h: 0.5, fontSize: 10, fontFace: "Calibri", color: C.mute, margin: 0 });
    });

    // Run modes
    s.addShape(pres.shapes.LINE, { x: 0.5, y: 5.05, w: 9, h: 0, line: { color: C.border, width: 1 } });
    s.addText("运行模式:  python run.py  → Web  │  python run.py --cli  → 命令行  │  python run.py <query>  →  单次查询", {
      x: 0.75, y: 5.12, w: 8.5, h: 0.3, fontSize: 10.5, fontFace: "Consolas", color: C.mute, align: "center", margin: 0,
    });
  }

  // ============================================================
  // SLIDE 11 — SUMMARY
  // ============================================================
  {
    const s = newSlide();
    s.addShape(pres.shapes.OVAL, { x: -1, y: 3.8, w: 3, h: 3, fill: { color: C.accent, transparency: 93 } });
    s.addShape(pres.shapes.OVAL, { x: 8, y: -0.8, w: 3.5, h: 3.5, fill: { color: C.teal, transparency: 93 } });

    s.addText("总结与展望", { x: 1.5, y: 0.45, w: 7.0, h: 0.7, fontSize: 36, fontFace: "Arial Black", color: C.white, bold: true, align: "center", margin: 0 });

    // Left: achievements
    s.addText("项目成果", { x: 1.0, y: 1.4, w: 3.5, h: 0.35, fontSize: 18, fontFace: "Arial Black", color: C.accLt, margin: 0 });
    [
      "完整分层架构：Frontend → API → Agent → Tools → Services",
      "5 个内置工具覆盖核心出行场景，可插拔设计",
      "SSE 实时流式输出，7 种事件类型完整交互",
      "LangGraph 状态图 + MemorySaver 可靠多轮对话",
      "记忆压缩机制解决长对话上下文过载",
    ].forEach((t, i) => {
      s.addShape(pres.shapes.OVAL, { x: 1.15, y: 1.88 + i * 0.35, w: 0.12, h: 0.12, fill: { color: C.green } });
      s.addText(t, { x: 1.4, y: 1.83 + i * 0.35, w: 3.4, h: 0.25, fontSize: 11.5, fontFace: "Calibri", color: C.text, margin: 0 });
    });

    // Right: future
    s.addText("未来规划", { x: 5.5, y: 1.4, w: 3.5, h: 0.35, fontSize: 18, fontFace: "Arial Black", color: C.tealLt, margin: 0 });
    [
      ["多语言支持", "i18n + 多语言 LLM 提示词"],
      ["用户偏好学习", "记录习惯路线 / 口味偏好"],
      ["实时交通", "接入高德实时路况动态预估"],
      ["语音交互", "Web Speech API 语音输入+TTS"],
      ["云端部署", "Docker + Nginx + HTTPS"],
    ].forEach(([t, d], i) => {
      const y = 1.88 + i * 0.55;
      cardBox(s, 5.5, y, 3.5, 0.46);
      s.addShape(pres.shapes.RECTANGLE, { x: 5.5, y, w: 0.06, h: 0.46, fill: { color: C.teal } });
      s.addText(t, { x: 5.7, y: y + 0.03, w: 3.0, h: 0.2, fontSize: 12, fontFace: "Arial Black", color: C.tealLt, margin: 0 });
      s.addText(d, { x: 5.7, y: y + 0.24, w: 3.0, h: 0.18, fontSize: 10, fontFace: "Calibri", color: C.mute, margin: 0 });
    });

    s.addShape(pres.shapes.LINE, { x: 2.5, y: 4.65, w: 5.0, h: 0, line: { color: C.border, width: 1 } });
    s.addText("谢谢！", { x: 1.5, y: 4.8, w: 7.0, h: 0.55, fontSize: 24, fontFace: "Arial Black", color: C.mute, align: "center", margin: 0 });
  }

  // ─── Output ───
  const outPath = "E:/Python/date/map_agent/pptx/出行助手_Map_Agent_项目汇报.pptx";
  await pres.writeFile({ fileName: outPath });
  console.log("OK: " + outPath);
}

main().catch(e => { console.error(e); process.exit(1); });
