import { useCallback, useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { SearchResult } from "@indoor/map-types";

const STORAGE_KEY = "recent_searches";
const MAX_RECENTS = 5;

export function useRecentSearches(): {
  recents: SearchResult[];
  addRecent: (result: SearchResult) => void;
  removeRecent: (id: string, kind: string) => void;
  clearAll: () => void;
} {
  const [recents, setRecents] = useState<SearchResult[]>([]);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!raw) return;
        const parsed = JSON.parse(raw) as SearchResult[];
        // Drop entries stored before floorId was added to SearchResult
        const valid = parsed.filter((r) => r.floorId);
        setRecents(valid);
        if (valid.length !== parsed.length) {
          void AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(valid));
        }
      })
      .catch(() => {});
  }, []);

  const addRecent = useCallback((result: SearchResult) => {
    setRecents((prev) => {
      const deduped = prev.filter((r) => !(r.id === result.id && r.kind === result.kind));
      const next = [result, ...deduped].slice(0, MAX_RECENTS);
      void AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const removeRecent = useCallback((id: string, kind: string) => {
    setRecents((prev) => {
      const next = prev.filter((r) => !(r.id === id && r.kind === kind));
      void AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const clearAll = useCallback(() => {
    setRecents([]);
    void AsyncStorage.removeItem(STORAGE_KEY);
  }, []);

  return { recents, addRecent, removeRecent, clearAll };
}
