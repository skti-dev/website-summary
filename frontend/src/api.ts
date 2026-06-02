import type { ArticleChatResponse, ChatMessage, SummarizeResponse } from "./types";

const SUMMARIZE_TIMEOUT_MS = 180_000;
const CHAT_TIMEOUT_MS = 120_000;

async function parseError(response: Response, fallback: string): Promise<string> {
  const data = await response.json().catch(() => ({}));
  return typeof data.detail === "string" ? data.detail : fallback;
}

function mergeSignals(
  timeoutMs: number,
  external?: AbortSignal,
): { signal: AbortSignal; cleanup: () => void } {
  const timeoutController = new AbortController();
  const timeoutId = setTimeout(() => timeoutController.abort(), timeoutMs);

  if (!external) {
    return {
      signal: timeoutController.signal,
      cleanup: () => clearTimeout(timeoutId),
    };
  }

  const merged = new AbortController();
  const abort = () => merged.abort();

  if (external.aborted) {
    abort();
  } else {
    external.addEventListener("abort", abort, { once: true });
  }
  timeoutController.signal.addEventListener("abort", abort, { once: true });

  return {
    signal: merged.signal,
    cleanup: () => {
      clearTimeout(timeoutId);
      external.removeEventListener("abort", abort);
      timeoutController.signal.removeEventListener("abort", abort);
    },
  };
}

async function postJson<T>(
  path: string,
  body: unknown,
  fallbackError: string,
  timeoutMs: number,
  signal?: AbortSignal,
): Promise<T> {
  const { signal: merged, cleanup } = mergeSignals(timeoutMs, signal);

  try {
    const response = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: merged,
    });

    if (!response.ok) {
      throw new Error(await parseError(response, fallbackError));
    }

    return response.json() as Promise<T>;
  } catch (err) {
    if (merged.aborted) {
      throw new Error("Tempo esgotado ou requisição cancelada.");
    }
    throw err;
  } finally {
    cleanup();
  }
}

export async function summarizeUrl(
  url: string,
  signal?: AbortSignal,
): Promise<SummarizeResponse> {
  return postJson<SummarizeResponse>(
    "/api/summarize",
    { url },
    "Não foi possível resumir o site.",
    SUMMARIZE_TIMEOUT_MS,
    signal,
  );
}

export async function askAboutArticle(
  url: string,
  message: string,
  history: ChatMessage[],
  signal?: AbortSignal,
): Promise<ArticleChatResponse> {
  return postJson<ArticleChatResponse>(
    "/api/article-chat",
    { url, message, history },
    "Não foi possível responder à pergunta.",
    CHAT_TIMEOUT_MS,
    signal,
  );
}
