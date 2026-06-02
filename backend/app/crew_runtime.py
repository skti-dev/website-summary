"""Configuração do CrewAI para uso em API (sem prompts interativos no terminal)."""

import os

from crewai.events.listeners.tracing.utils import set_suppress_tracing_messages

# tracing=False evita coleta e o prompt "Would you like to view your execution traces?"
CREW_KWARGS: dict = {
    "tracing": False,
    "verbose": False,
}


def init_crewai_for_api() -> None:
    os.environ.setdefault("CREWAI_TRACING_ENABLED", "false")
    set_suppress_tracing_messages(True)
