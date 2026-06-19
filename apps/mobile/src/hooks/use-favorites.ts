import { useCallback, useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { SearchResult } from "@indoor/map-types";

const STORAGE_KEY = "favorites";

export function useFavorites(): {
  favorites: SearchResult[];
  isFavorite: (item: SearchResult) => boolean;
  toggleFavorite: (item: SearchResult) => void;
} {
  const [favorites, setFavorites] = useState<SearchResult[]>([]);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!raw) return;
        const parsed = JSON.parse(raw) as SearchResult[];
        const valid = parsed.filter((r) => r.floorId);
        setFavorites(valid);
        if (valid.length !== parsed.length) {
          void AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(valid));
        }
      })
      .catch(() => {});
  }, []);

  const isFavorite = useCallback(
    (item: SearchResult) =>
      favorites.some((f) => f.id === item.id && f.kind === item.kind),
    [favorites]
  );

  const toggleFavorite = useCallback((item: SearchResult) => {
    setFavorites((prev) => {
      const exists = prev.some((f) => f.id === item.id && f.kind === item.kind);
      const next = exists
        ? prev.filter((f) => !(f.id === item.id && f.kind === item.kind))
        : [item, ...prev];
      void AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  return { favorites, isFavorite, toggleFavorite };
}
