import { FormEvent, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import ArticleChat from "./components/ArticleChat";
import { summarizeUrl } from "./api";
import { useHistory } from "./hooks/useHistory";
import type { HistoryItem } from "./types";

function formatDate(iso: string) {
  return new Date(iso).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function App() {
  const { items, addItem, removeItem, clearAll } = useHistory();
  const [url, setUrl] = useState("");
  const [activeUrl, setActiveUrl] = useState<string | null>(null);
  const [markdown, setMarkdown] = useState<string | null>(null);
  const [activeTitle, setActiveTitle] = useState<string | null>(null);
  const [chatSessionKey, setChatSessionKey] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const summarizeAbortRef = useRef<AbortController | null>(null);

  const hasActiveSession = Boolean(activeUrl && markdown);

  const startNewSearch = () => {
    summarizeAbortRef.current?.abort();
    setUrl("");
    setActiveUrl(null);
    setMarkdown(null);
    setActiveTitle(null);
    setChatSessionKey((k) => k + 1);
    setError(null);
    setLoading(false);
  };

  const startNewChat = () => {
    setChatSessionKey((k) => k + 1);
  };

  const loadFromHistory = (item: HistoryItem) => {
    summarizeAbortRef.current?.abort();
    setUrl(item.url);
    setActiveUrl(item.url);
    setMarkdown(item.markdown);
    setActiveTitle(item.title);
    setChatSessionKey((k) => k + 1);
    setError(null);
    setLoading(false);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (hasActiveSession) return;

    setError(null);
    const trimmed = url.trim();
    if (!trimmed) {
      setError("Informe uma URL válida.");
      return;
    }

    summarizeAbortRef.current?.abort();
    const controller = new AbortController();
    summarizeAbortRef.current = controller;

    setActiveUrl(null);
    setChatSessionKey((k) => k + 1);
    setLoading(true);

    try {
      const result = await summarizeUrl(trimmed, controller.signal);
      if (controller.signal.aborted) return;

      setMarkdown(result.markdown);
      setActiveTitle(result.title);
      setActiveUrl(result.url);
      setUrl(result.url);
      addItem({
        url: result.url,
        title: result.title,
        markdown: result.markdown,
      });
    } catch (err) {
      if (controller.signal.aborted) return;
      setError(err instanceof Error ? err.message : "Erro desconhecido.");
    } finally {
      if (summarizeAbortRef.current === controller) {
        setLoading(false);
      }
    }
  };

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h1>Histórico</h1>
          {items.length > 0 && (
            <button type="button" className="link-btn" onClick={clearAll}>
              Limpar
            </button>
          )}
        </div>
        <ul className="history-list">
          {items.length === 0 && (
            <li className="history-empty">Nenhum resumo ainda.</li>
          )}
          {items.map((item) => (
            <li key={item.id} className="history-item">
              <button
                type="button"
                className="history-select"
                onClick={() => loadFromHistory(item)}
              >
                <span className="history-title">{item.title}</span>
                <span className="history-meta">
                  {formatDate(item.createdAt)}
                </span>
                <span className="history-url">{item.url}</span>
              </button>
              <button
                type="button"
                className="history-remove"
                title="Remover"
                onClick={() => removeItem(item.id)}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      </aside>

      <main className="main">
        <section className="hero">
          <p className="eyebrow">Resumo com IA · CrewAI</p>
          <form className="url-form" onSubmit={handleSubmit}>
            <input
              type="url"
              placeholder="https://exemplo.com/artigo"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              disabled={loading || hasActiveSession}
              readOnly={hasActiveSession}
              required={!hasActiveSession}
              aria-readonly={hasActiveSession}
              title={
                hasActiveSession
                  ? "Use “Nova busca” para analisar outro site"
                  : undefined
              }
            />
            {hasActiveSession ? (
              <button
                type="button"
                className="btn-secondary"
                onClick={startNewSearch}
                disabled={loading}
              >
                Nova busca
              </button>
            ) : (
              <button type="submit" disabled={loading}>
                {loading ? "Analisando…" : "Resumir"}
              </button>
            )}
          </form>
          {error && <p className="error">{error}</p>}
        </section>

        <section className="result">
          {!markdown && !loading && (
            <p className="placeholder">
              Cole a URL de um site. O resumo aparecerá aqui em markdown.
            </p>
          )}
          {loading && (
            <p className="placeholder loading-pulse">
              Extraindo conteúdo e gerando resumo…
            </p>
          )}
          {markdown && !loading && (
            <article className="markdown-body">
              {activeTitle && (
                <p className="result-label">Resumo de: {activeTitle}</p>
              )}
              <ReactMarkdown>{markdown}</ReactMarkdown>
            </article>
          )}
        </section>

        <ArticleChat
          key={chatSessionKey}
          articleUrl={activeUrl}
          articleTitle={activeTitle}
          onNewChat={startNewChat}
        />
      </main>
    </div>
  );
}
