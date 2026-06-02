import os
from contextlib import asynccontextmanager

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from app.models import SummarizeRequest, SummarizeResponse
from app.summarizer import summarize_url

load_dotenv()


@asynccontextmanager
async def lifespan(_: FastAPI):
    if not os.getenv("OPENAI_API_KEY"):
        print(
            "[aviso] OPENAI_API_KEY não definida — "
            "configure backend/.env antes de resumir."
        )
    yield


app = FastAPI(
    title="Site Summarizer API",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/api/summarize", response_model=SummarizeResponse)
def summarize(body: SummarizeRequest) -> SummarizeResponse:
    if not os.getenv("OPENAI_API_KEY"):
        raise HTTPException(
            status_code=503,
            detail="OPENAI_API_KEY não configurada no servidor.",
        )

    url = str(body.url)
    try:
        return summarize_url(url)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Erro ao gerar resumo: {exc}",
        ) from exc
