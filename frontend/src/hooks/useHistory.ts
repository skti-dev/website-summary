import { useCallback, useEffect, useState } from "react";
import type { HistoryItem } from "../types";

const STORAGE_KEY = "site-summarizer-history";
const MAX_ITEMS = 50;

function loadHistory(): HistoryItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as HistoryItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function useHistory() {
  const [items, setItems] = useState<HistoryItem[]>([]);

  useEffect(() => {
    setItems(loadHistory());
  }, []);

  const persist = useCallback((next: HistoryItem[]) => {
    setItems(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }, []);

  const addItem = useCallback(
    (entry: Omit<HistoryItem, "id" | "createdAt">) => {
      const item: HistoryItem = {
        ...entry,
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
      };
      const next = [item, ...items.filter((i) => i.url !== entry.url)].slice(
        0,
        MAX_ITEMS,
      );
      persist(next);
      return item;
    },
    [items, persist],
  );

  const removeItem = useCallback(
    (id: string) => {
      persist(items.filter((i) => i.id !== id));
    },
    [items, persist],
  );

  const clearAll = useCallback(() => {
    persist([]);
  }, [persist]);

  return { items, addItem, removeItem, clearAll };
}
