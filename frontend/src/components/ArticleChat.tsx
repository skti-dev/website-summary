import { FormEvent, useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { askAboutArticle } from "../api";
import type { ChatMessage } from "../types";

interface ArticleChatProps {
  articleUrl: string | null;
  articleTitle: string | null;
}

export default function ArticleChat({
  articleUrl,
  articleTitle,
}: ArticleChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMessages([]);
    setInput("");
    setError(null);
  }, [articleUrl]);

  useEffect(() => {
    listRef.current?.scrollTo({
      top: listRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, loading]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!articleUrl) return;

    const trimmed = input.trim();
    if (!trimmed || loading) return;

    const userMessage: ChatMessage = { role: "user", content: trimmed };
    const historyBefore = messages;
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setError(null);
    setLoading(true);

    try {
      const reply = await askAboutArticle(
        articleUrl,
        trimmed,
        historyBefore,
      );
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: reply.content },
      ]);
    } catch (err) {
      setMessages((prev) => prev.slice(0, -1));
      setInput(trimmed);
      setError(
        err instanceof Error ? err.message : "Não foi possível obter resposta.",
      );
    } finally {
      setLoading(false);
    }
  };

  const disabled = !articleUrl || loading;

  return (
    <section className="article-chat" aria-label="Perguntas sobre o artigo">
      <header className="article-chat-header">
        <div>
          <h2>Perguntas sobre o artigo</h2>
          <p className="article-chat-subtitle">
            {articleUrl
              ? "A IA responde com base no conteúdo da página."
              : "Gere um resumo primeiro para habilitar o chat."}
          </p>
        </div>
        {messages.length > 0 && (
          <button
            type="button"
            className="link-btn"
            onClick={() => {
              setMessages([]);
              setError(null);
            }}
          >
            Limpar conversa
          </button>
        )}
      </header>

      {articleTitle && articleUrl && (
        <p className="article-chat-context">
          Artigo: <span>{articleTitle}</span>
        </p>
      )}

      <div
        ref={listRef}
        className={`chat-messages ${messages.length === 0 ? "chat-messages--empty" : ""}`}
      >
        {messages.length === 0 && articleUrl && (
          <p className="chat-empty">
            Ex.: “Quais são os argumentos principais?” ou “O artigo menciona
            prazos?”
          </p>
        )}
        {messages.map((msg, index) => (
          <div
            key={`${msg.role}-${index}`}
            className={`chat-bubble chat-bubble--${msg.role}`}
          >
            <span className="chat-bubble-label">
              {msg.role === "user" ? "Você" : "IA"}
            </span>
            {msg.role === "assistant" ? (
              <ReactMarkdown>{msg.content}</ReactMarkdown>
            ) : (
              <p>{msg.content}</p>
            )}
          </div>
        ))}
        {loading && (
          <div className="chat-bubble chat-bubble--assistant chat-bubble--typing">
            <span className="chat-bubble-label">IA</span>
            <p className="loading-pulse">Analisando o artigo…</p>
          </div>
        )}
      </div>

      {error && <p className="error chat-error">{error}</p>}

      <form className="chat-form" onSubmit={handleSubmit}>
        <textarea
          rows={2}
          placeholder={
            articleUrl
              ? "Sua pergunta sobre o artigo…"
              : "Resuma uma URL para perguntar"
          }
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={disabled}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }
          }}
        />
        <button type="submit" disabled={disabled || !input.trim()}>
          Enviar
        </button>
      </form>
    </section>
  );
}
