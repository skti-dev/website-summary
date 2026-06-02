import type { SummarizeResponse } from "./types";

export async function summarizeUrl(url: string): Promise<SummarizeResponse> {
  const response = await fetch("/api/summarize", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail =
      typeof data.detail === "string"
        ? data.detail
        : "Não foi possível resumir o site.";
    throw new Error(detail);
  }

  return data as SummarizeResponse;
}
