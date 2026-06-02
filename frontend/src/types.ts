export interface SiteSummary {
  url: string;
  language: string;
  main_topics: string[];
  key_points: string[];
  objective_summary: string;
  full_summary: string;
}

export interface SummarizeResponse {
  url: string;
  title: string;
  markdown: string;
  summary: SiteSummary;
}

export interface HistoryItem {
  id: string;
  url: string;
  title: string;
  markdown: string;
  createdAt: string;
}

export type ChatRole = "user" | "assistant";

export interface ChatMessage {
  role: ChatRole;
  content: string;
}

export interface ArticleChatResponse {
  role: "assistant";
  content: string;
}
