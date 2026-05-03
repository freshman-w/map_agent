"""自定义异常"""


class AppError(Exception):
    """应用基类异常"""


class ConfigError(AppError):
    """配置错误"""


class APIError(AppError):
    """外部 API 调用错误"""


class ToolError(AppError):
    """工具执行错误"""


class AgentError(AppError):
    """Agent 错误"""
