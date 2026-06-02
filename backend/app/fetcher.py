import re
from urllib.parse import urlparse

import httpx
from bs4 import BeautifulSoup

MAX_CHARS = 14_000
USER_AGENT = (
    "Mozilla/5.0 (compatible; SiteSummarizer/1.0; +https://localhost)"
)


def _normalize_whitespace(text: str) -> str:
    return re.sub(r"\s+", " ", text).strip()


def fetch_page_text(url: str) -> tuple[str, str]:
    """
    Baixa a URL e extrai texto legível.
    Retorna (título, corpo em texto plano).
    """
    parsed = urlparse(url)
    if parsed.scheme not in ("http", "https"):
        raise ValueError("URL deve usar http ou https")

    with httpx.Client(
        follow_redirects=True,
        timeout=30.0,
        headers={"User-Agent": USER_AGENT},
    ) as client:
        response = client.get(url)
        response.raise_for_status()

    content_type = response.headers.get("content-type", "")
    if "text/html" not in content_type and "application/xhtml" not in content_type:
        raise ValueError(
            f"Conteúdo não suportado ({content_type or 'desconhecido'}). "
            "Envie uma página HTML."
        )

    soup = BeautifulSoup(response.text, "lxml")

    for tag in soup(["script", "style", "noscript", "svg", "iframe"]):
        tag.decompose()

    title = _normalize_whitespace(
        soup.title.string if soup.title and soup.title.string else parsed.netloc
    )

    main = soup.find("main") or soup.find("article") or soup.find("body")
    if not main:
        raise ValueError("Não foi possível extrair conteúdo da página")

    text = _normalize_whitespace(main.get_text(separator=" "))
    if len(text) < 80:
        raise ValueError("Pouco texto extraído — a página pode exigir JavaScript")

    if len(text) > MAX_CHARS:
        text = text[:MAX_CHARS] + "… [conteúdo truncado]"

    return title, text
