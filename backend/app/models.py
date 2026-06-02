from typing import Any, Literal

from pydantic import BaseModel, Field, HttpUrl, model_validator

from app.text_utils import OBJECTIVE_SUMMARY_MAX_LEN, fit_objective_summary


class SummarizeRequest(BaseModel):
    url: HttpUrl


class SiteSummary(BaseModel):
    """Saída estruturada do agente — validada por guardrails."""

    url: str = Field(description="URL exata da página analisada")
    language: str = Field(description="Idioma principal do conteúdo (ex: pt-BR, en)")
    main_topics: list[str] = Field(
        min_length=1,
        max_length=8,
        description="Tópicos principais abordados no site",
    )
    key_points: list[str] = Field(
        min_length=2,
        max_length=10,
        description="Pontos-chave: fatos concretos extraídos do conteúdo",
    )
    objective_summary: str = Field(
        max_length=OBJECTIVE_SUMMARY_MAX_LEN,
        description="Resumo objetivo em até 150 caracteres",
    )
    full_summary: str = Field(
        min_length=80,
        description="Resumo completo em 2-4 parágrafos, objetivo e factual",
    )

    @model_validator(mode="before")
    @classmethod
    def enforce_objective_summary_limit(cls, data: Any) -> Any:
        if isinstance(data, dict) and data.get("objective_summary") is not None:
            updated = dict(data)
            updated["objective_summary"] = fit_objective_summary(
                str(data["objective_summary"])
            )
            return updated
        return data


class SummarizeResponse(BaseModel):
    url: str
    title: str
    markdown: str
    summary: SiteSummary


class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=4000)


class ArticleChatRequest(BaseModel):
    url: HttpUrl
    message: str = Field(min_length=1, max_length=2000)
    history: list[ChatMessage] = Field(default_factory=list, max_length=24)


class ArticleChatResponse(BaseModel):
    role: Literal["assistant"] = "assistant"
    content: str
