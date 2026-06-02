import type { ArticleChatResponse, ChatMessage, SummarizeResponse } from "./types";

async function parseError(response: Response, fallback: string): Promise<string> {
  const data = await response.json().catch(() => ({}));
  return typeof data.detail === "string" ? data.detail : fallback;
}

export async function summarizeUrl(url: string): Promise<SummarizeResponse> {
  const response = await fetch("/api/summarize", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url }),
  });

  if (!response.ok) {
    throw new Error(await parseError(response, "Não foi possível resumir o site."));
  }

  return response.json() as Promise<SummarizeResponse>;
}

export async function askAboutArticle(
  url: string,
  message: string,
  history: ChatMessage[],
): Promise<ArticleChatResponse> {
  const response = await fetch("/api/article-chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url, message, history }),
  });

  if (!response.ok) {
    throw new Error(
      await parseError(response, "Não foi possível responder à pergunta."),
    );
  }

  return response.json() as Promise<ArticleChatResponse>;
}
