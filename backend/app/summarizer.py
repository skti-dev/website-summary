import json
from typing import Any

from crewai import Agent, Crew, Process, Task
from crewai.tasks.task_output import TaskOutput
from pydantic import ValidationError

from app.crew_runtime import CREW_KWARGS
from app.fetcher import fetch_page_text
from app.models import SiteSummary, SummarizeResponse
from app.text_utils import OBJECTIVE_SUMMARY_MAX_LEN, fit_objective_summary


def _normalize_payload(payload: dict[str, Any]) -> dict[str, Any]:
    """Ajusta campos antes da validação Pydantic (limite rígido de 150 chars)."""
    normalized = dict(payload)
    if normalized.get("objective_summary") is not None:
        normalized["objective_summary"] = fit_objective_summary(
            str(normalized["objective_summary"])
        )
    return normalized


def _summary_to_markdown(data: SiteSummary) -> str:
    topics = "\n".join(f"- {t}" for t in data.main_topics)
    points = "\n".join(f"- {p}" for p in data.key_points)
    return (
        f"**URL:** {data.url}  \n"
        f"**Idioma:** {data.language}\n\n"
        f"## Resumo objetivo\n\n{data.objective_summary}\n\n"
        f"## Resumo completo\n\n{data.full_summary}\n\n"
        f"## Tópicos principais\n\n{topics}\n\n"
        f"## Pontos-chave\n\n{points}\n"
    )


def validate_summary_structure(result: TaskOutput) -> tuple[bool, Any]:
    """Guardrail programático: JSON válido; objective_summary sempre ≤ 150 chars."""
    raw = (result.raw or "").strip()
    if not raw:
        return False, "Saída vazia. Retorne JSON válido conforme o schema."

    try:
        payload = json.loads(raw) if raw.startswith("{") else None
        if payload is None:
            return False, "Responda apenas com um objeto JSON, sem markdown ao redor."
        if not isinstance(payload, dict):
            return False, "A raiz do JSON deve ser um objeto."

        validated = SiteSummary.model_validate(_normalize_payload(payload))
        assert len(validated.objective_summary) <= OBJECTIVE_SUMMARY_MAX_LEN
        return True, validated.model_dump_json()
    except json.JSONDecodeError:
        return False, "JSON inválido. Corrija aspas, vírgulas e chaves."
    except ValidationError as exc:
        return False, f"Schema inválido: {exc.errors()[:2]}"


def summarize_url(url: str) -> SummarizeResponse:
    page_title, page_text = fetch_page_text(url)

    researcher = Agent(
        role="Analista de conteúdo web",
        goal="Resumir páginas com precisão, usando apenas o texto fornecido",
        backstory=(
            "Você extrai ideias centrais de sites sem inventar fatos. "
            "Se o texto for insuficiente, indique isso nos resumos."
        ),
        verbose=False,
        allow_delegation=False,
    )

    summarize_task = Task(
        description=(
            f"Analise o conteúdo da página e produza um resumo estruturado.\n\n"
            f"URL: {url}\n"
            f"Título da página (HTML): {page_title}\n\n"
            f"--- CONTEÚDO (fonte única de verdade) ---\n"
            f"{page_text}\n"
            f"--- FIM DO CONTEÚDO ---\n\n"
            "Regras:\n"
            "- Use APENAS informações presentes no bloco CONTEÚDO.\n"
            "- Não cite dados, estatísticas ou links que não apareçam no texto.\n"
            "- Campos de texto (resumos, tópicos, pontos) em português do Brasil.\n"
            "- Retorne SOMENTE JSON com estas chaves exatas:\n"
            "  url, language, main_topics, key_points, "
            "objective_summary, full_summary\n"
            "- url: copie exatamente a URL informada acima.\n"
            "- language: idioma principal do conteúdo (ex: pt-BR, en).\n"
            "- main_topics: lista de tópicos principais (1 a 8 itens).\n"
            "- key_points: lista de pontos-chave factuais (2 a 10 itens).\n"
            "- objective_summary: UMA frase curta; alvo 120-140 caracteres "
            f"(limite absoluto {OBJECTIVE_SUMMARY_MAX_LEN}, conte antes de enviar).\n"
            "- full_summary: resumo completo em 2-4 parágrafos.\n"
            "- Sem markdown ao redor do JSON."
        ),
        expected_output=(
            "JSON com url, language, main_topics, key_points, "
            f"objective_summary (≤{OBJECTIVE_SUMMARY_MAX_LEN} caracteres), full_summary"
        ),
        agent=researcher,
        output_pydantic=SiteSummary,
        guardrails=[
            validate_summary_structure,
            (
                "O resumo deve basear-se exclusivamente no conteúdo fornecido, "
                "sem alucinar fatos, nomes ou números. "
                "full_summary deve ter entre 80 e 2000 caracteres. "
                "key_points devem ser afirmações verificáveis no texto."
            ),
        ],
        guardrail_max_retries=3,
    )

    crew = Crew(
        agents=[researcher],
        tasks=[summarize_task],
        process=Process.sequential,
        **CREW_KWARGS,
    )

    crew.kickoff()

    raw_output = summarize_task.output.raw if summarize_task.output else ""
    try:
        if summarize_task.output and summarize_task.output.pydantic:
            site_summary = summarize_task.output.pydantic
            if not isinstance(site_summary, SiteSummary):
                site_summary = SiteSummary.model_validate(site_summary)
        else:
            site_summary = SiteSummary.model_validate_json(raw_output)
    except ValidationError as exc:
        raise ValueError(f"Falha ao validar resumo da IA: {exc}") from exc

    site_summary = site_summary.model_copy(update={"url": url})
    markdown = _summary_to_markdown(site_summary)
    return SummarizeResponse(
        url=url,
        title=page_title,
        markdown=markdown,
        summary=site_summary,
    )
