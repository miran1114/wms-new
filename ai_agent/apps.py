from django.apps import AppConfig


class AiAgentConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "ai_agent"
    
    def ready(self):
        """应用启动时注册信号"""
        import ai_agent.signals  # noqa: F401
