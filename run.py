"""应用入口 — 支持 server / cli / single 模式"""

import asyncio
import sys


def main():
    if len(sys.argv) > 1 and sys.argv[1] == "--cli":
        asyncio.run(cli_mode())
    elif len(sys.argv) > 1 and sys.argv[1] not in ("--server",):
        asyncio.run(single_query(" ".join(sys.argv[1:])))
    else:
        import uvicorn
        from app.core.config import settings
        from app.core.logging import setup_logging

        setup_logging()
        uvicorn.run(
            "app.main:create_app",
            host=settings.server_host,
            port=settings.server_port,
            reload=True,
            factory=True,
        )


async def cli_mode():
    from app.core.logging import setup_logging
    setup_logging()
    from app.tools.registry import registry
    registry.auto_discover()
    from app.agent.graph import run_agent

    print("出行助手 (输入 /quit 退出, /new 新对话)\n")
    session_id = "cli-session"

    while True:
        try:
            user_input = input("你: ").strip()
        except (EOFError, KeyboardInterrupt):
            print("\n再见!")
            break

        if not user_input:
            continue
        if user_input == "/quit":
            break
        if user_input == "/new":
            session_id = f"cli-session-{__import__('time').time()}"
            print("— 新对话 —\n")
            continue

        print()
        async for event in run_agent(user_input, session_id):
            t = event["type"]
            if t == "thinking":
                print(f"  [{event['content']}]")
            elif t == "tool_call":
                print(f"  🔧 {event['name']}")
            elif t == "tool_result":
                print(f"     → {event.get('summary', '完成')}")
            elif t == "token":
                print(event["content"], end="", flush=True)
            elif t == "done":
                print("\n")
            elif t == "error":
                print(f"\n错误: {event['content']}\n")
            elif t == "status":
                print(f"  [{event['content']}]")


async def single_query(query: str):
    from app.core.logging import setup_logging
    setup_logging()
    from app.tools.registry import registry
    registry.auto_discover()
    from app.agent.graph import run_agent

    async for event in run_agent(query, "oneshot"):
        t = event["type"]
        if t == "thinking":
            print(f"[{event['content']}]")
        elif t == "tool_call":
            print(f"🔧 调用 {event['name']}...")
        elif t == "tool_result":
            print(f"   → {event.get('summary', '完成')}")
        elif t == "token":
            print(event["content"], end="", flush=True)
        elif t == "done":
            print()
        elif t == "error":
            print(f"\n错误: {event['content']}")


if __name__ == "__main__":
    main()
