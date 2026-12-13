# Resumo de sites (CrewAI + React)

Interface simples para colar a URL de um site e receber um resumo gerado por IA com **CrewAI** e **guardrails** (validação programática + validação em linguagem natural).

## Funcionalidades

- Resumo estruturado de qualquer página pública a partir da URL (idioma, tópicos, pontos-chave, resumo objetivo e resumo completo em markdown).
- Guardrails programáticos e em linguagem natural, com novas tentativas automáticas.
- Histórico de resumos salvo no navegador.
- Chat com perguntas sobre o conteúdo do artigo resumido.

## Stack

- **Backend:** Python, FastAPI, Uvicorn, CrewAI, httpx, BeautifulSoup (lxml), Pydantic
- **Frontend:** React 19, TypeScript, Vite, react-markdown
- **LLM:** OpenAI (via CrewAI)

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

### Variáveis de ambiente

Definidas em `backend/.env` (modelo em `backend/.env.example`, carregado com `python-dotenv`):

| Variável                 | Obrigatória | Descrição                                                                                                       |
| ------------------------ | ----------- | --------------------------------------------------------------------------------------------------------------- |
| `OPENAI_API_KEY`         | Sim         | Chave da OpenAI usada pelo CrewAI. Sem ela, os endpoints `/api/summarize` e `/api/article-chat` retornam erro.   |
| `CREWAI_TRACING_ENABLED` | Não         | Mantenha `false` para evitar o prompt interativo de traces do CrewAI no terminal. O backend já assume `false` se não estiver definida. |
| `OPENAI_MODEL_NAME`      | Não         | Modelo usado pelo CrewAI (o exemplo usa `gpt-4o-mini`). Se omitido, vale o padrão do CrewAI.                     |
| `HOST` / `PORT`          | Não         | Valores de referência (`127.0.0.1` / `8000`). O código não os lê: host e porta são definidos nos parâmetros do `uvicorn`, e o proxy do Vite aponta para `http://127.0.0.1:8000`. |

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

## Licença

Distribuído sob a licença MIT. Veja [`LICENSE`](LICENSE).
