# Resumo de sites (CrewAI + React)

Interface simples para colar a URL de um site e receber um resumo gerado por IA com **CrewAI** e **guardrails** (validação programática + validação em linguagem natural).

## Estrutura

- `backend/` — FastAPI, extração de texto da página, crew CrewAI
- `frontend/` — React (Vite), input central, markdown do resumo, histórico no `localStorage`, chat sobre o artigo

## Pré-requisitos

- Python 3.11+
- Node.js 18+
- Chave [OpenAI](https://platform.openai.com/api-keys) (`OPENAI_API_KEY`)

## Backend

```bash
cd backend
python -m venv .venv

# Windows
.venv\Scripts\activate

pip install -r requirements.txt
copy .env.example .env
# Edite .env e defina OPENAI_API_KEY

uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

## Frontend

```bash
cd frontend
npm install
npm run dev
```

Abra http://localhost:5173 — o Vite faz proxy de `/api` para o backend.

## Guardrails

1. **Programático** — valida JSON no schema `SiteSummary` (url, idioma, tópicos, pontos-chave, resumo objetivo ≤150 chars, resumo completo).
2. **LLM** — exige que o resumo use apenas o conteúdo fornecido, sem alucinações.

Até 3 tentativas automáticas se a validação falhar (`guardrail_max_retries=3`).

## Histórico

Salvo no navegador (`localStorage`, chave `site-summarizer-history`). Clique em um item na barra lateral para reabrir o resumo.

## Perguntas sobre o artigo

Após resumir uma URL, use a seção **Perguntas sobre o artigo** para enviar prompts. A IA responde com base no texto da página (endpoint `POST /api/article-chat`), com histórico de mensagens para evoluir para um chat completo.
