# Resumo de sites

Cole a URL de uma página e receba um resumo gerado por IA com CrewAI, com validação da saída e chat sobre o artigo.

![Python 3.11+](https://img.shields.io/badge/Python-3.11%2B-3776ab?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.115%2B-009688?logo=fastapi&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=black)
![TypeScript 5.7](https://img.shields.io/badge/TypeScript-5.7-3178c6?logo=typescript&logoColor=white)
[![Licença MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-blue)](LICENSE)

[Ver outros projetos no hub](https://skti-dev.github.io/portfolio-vue-3/)

## Sobre

Aplicação web (FastAPI + React) para resumir artigos e tirar dúvidas sobre eles. Roda na sua máquina e precisa de uma chave da [OpenAI](https://platform.openai.com/api-keys) (o uso da API é cobrado na sua conta).

| Facilidade de uso | Status |
|---|---|
| Roda com uma chave | Funcional |

## Funcionalidades

- Resumo de uma página HTML a partir da URL: idioma, tópicos, pontos-chave, resumo objetivo (até 150 caracteres) e resumo completo em markdown.
- Guardrails na saída da IA: validação do JSON contra um schema e regra em linguagem natural para usar só o conteúdo da página, com até 3 novas tentativas.
- Chat com perguntas sobre o artigo resumido.
- Histórico dos resumos salvo no navegador (`localStorage`).

A página é baixada sem executar JavaScript, e o texto é cortado em 14 mil caracteres.

## Como usar

### Rodar localmente

Requisitos: Python 3.11 ou mais novo, [Node.js](https://nodejs.org/) 18 ou mais novo e uma chave da OpenAI.

Backend:

```bash
git clone https://github.com/skti-dev/website-summary.git
cd website-summary/backend
python -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env        # defina OPENAI_API_KEY
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Frontend, em outro terminal, a partir da raiz do projeto:

```bash
cd frontend
npm install
npm run dev
```

Abra http://localhost:5173. O Vite repassa as chamadas `/api` para o backend.

| Comando | O que faz |
|---|---|
| `uvicorn app.main:app --reload` | API em http://127.0.0.1:8000 (dentro de `backend/`) |
| `npm run dev` | Interface em http://localhost:5173 (dentro de `frontend/`) |
| `npm run build` | Checagem de tipos e build do frontend em `frontend/dist` |
| `npm run preview` | Serve o build para conferência |

O backend foi feito para uso local: ele baixa qualquer URL informada e não tem autenticação, então não o exponha na internet.

## Configuração

```bash
cp .env.example .env   # dentro de backend/
```

| Variável | Obrigatória | Para que serve |
|---|---|---|
| `OPENAI_API_KEY` | Sim | Chave usada pelo CrewAI. Sem ela, resumo e chat retornam erro |
| `OPENAI_MODEL_NAME` | Não | Modelo usado (o exemplo usa `gpt-4o-mini`); se omitido, vale o padrão do CrewAI |
| `CREWAI_TRACING_ENABLED` | Não | Mantenha `false` para o CrewAI não pedir confirmação no terminal (padrão do backend) |
| `HOST` / `PORT` | Não | Só referência: o código não lê; host e porta vêm do comando `uvicorn` |

## Stack

- Python: FastAPI, Uvicorn, CrewAI, httpx, BeautifulSoup (lxml), Pydantic
- React 19, TypeScript, Vite e react-markdown
- Modelos da OpenAI via CrewAI

## Estrutura

```
backend/app/
├── main.py          # rotas da API
├── fetcher.py       # download da página e extração do texto
├── summarizer.py    # agente e guardrails do resumo
├── article_chat.py  # agente das perguntas sobre o artigo
└── models.py        # schemas Pydantic
frontend/src/
├── components/      # chat sobre o artigo
├── hooks/           # histórico no navegador
└── App.tsx          # tela principal
```

## Licença

Código sob a licença MIT. Veja [`LICENSE`](LICENSE).

---

Feito por [Augusto Seabra](https://github.com/skti-dev) · parte do [hub de projetos](https://skti-dev.github.io/portfolio-vue-3/)
