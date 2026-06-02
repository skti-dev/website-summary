from typing import Any, Literal

from crewai import Agent, Crew, Process, Task
from crewai.tasks.task_output import TaskOutput
from pydantic import BaseModel, Field, ValidationError

from app.crew_runtime import CREW_KWARGS
from app.fetcher import fetch_page_text
from app.models import ChatMessage


class ArticleAnswer(BaseModel):
    answer: str = Field(min_length=1, description="Resposta em markdown, objetiva")


def _format_history(history: list[ChatMessage]) -> str:
    if not history:
        return "(sem mensagens anteriores)"
    lines: list[str] = []
    for msg in history[-12:]:
        label = "Usuário" if msg.role == "user" else "Assistente"
        lines.append(f"{label}: {msg.content}")
    return "\n".join(lines)


def validate_answer_structure(result: TaskOutput) -> tuple[bool, Any]:
    raw = (result.raw or "").strip()
    if not raw:
        return False, "Resposta vazia. Responda à pergunta do usuário."

    if raw.startswith("{"):
        try:
            validated = ArticleAnswer.model_validate_json(raw)
            return True, validated.model_dump_json()
        except ValidationError as exc:
            return False, f"JSON inválido: {exc.errors()[:1]}"

    if len(raw) < 3:
        return False, "Resposta muito curta."
    return True, ArticleAnswer(answer=raw).model_dump_json()


def answer_about_article(
    url: str,
    message: str,
    history: list[ChatMessage],
) -> str:
    page_title, page_text = fetch_page_text(url)
    history_text = _format_history(history)

    assistant = Agent(
        role="Assistente de leitura",
        goal="Responder perguntas sobre o artigo usando somente o texto fornecido",
        backstory=(
            "Você ajuda o usuário a entender páginas web. "
            "Nunca inventa fatos que não estejam no artigo."
        ),
        verbose=False,
        allow_delegation=False,
    )

    answer_task = Task(
        description=(
            f"Responda à pergunta do usuário com base exclusivamente no artigo.\n\n"
            f"URL: {url}\n"
            f"Título: {page_title}\n\n"
            f"--- CONTEÚDO DO ARTIGO ---\n"
            f"{page_text}\n"
            f"--- FIM DO CONTEÚDO ---\n\n"
            f"--- HISTÓRICO DA CONVERSA ---\n"
            f"{history_text}\n"
            f"--- FIM DO HISTÓRICO ---\n\n"
            f"Pergunta atual do usuário:\n{message}\n\n"
            "Regras:\n"
            "- Use apenas informações do CONTEÚDO DO ARTIGO.\n"
            "- Se o artigo não contiver a resposta, diga isso claramente.\n"
            "- Responda em português do Brasil.\n"
            "- Use markdown simples quando ajudar (listas, negrito).\n"
            "- Seja direto; não repita o artigo inteiro.\n"
            '- Retorne JSON: {"answer": "sua resposta aqui"}'
        ),
        expected_output='JSON com campo "answer" contendo a resposta em markdown',
        agent=assistant,
        output_pydantic=ArticleAnswer,
        guardrails=[
            validate_answer_structure,
            (
                "A resposta deve basear-se apenas no conteúdo do artigo fornecido. "
                "Não invente fatos, números, citações ou links. "
                "Se a informação não estiver no texto, informe o usuário."
            ),
        ],
        guardrail_max_retries=2,
    )

    crew = Crew(
        agents=[assistant],
        tasks=[answer_task],
        process=Process.sequential,
        **CREW_KWARGS,
    )
    crew.kickoff()

    if answer_task.output and answer_task.output.pydantic:
        parsed = answer_task.output.pydantic
        if isinstance(parsed, ArticleAnswer):
            return parsed.answer
        return ArticleAnswer.model_validate(parsed).answer

    raw = (answer_task.output.raw if answer_task.output else "").strip()
    if raw.startswith("{"):
        return ArticleAnswer.model_validate_json(raw).answer
    return raw
