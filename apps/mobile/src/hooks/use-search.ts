import { useEffect, useState } from "react";
import type { SearchResult } from "@indoor/map-types";
import { fetchSearch } from "@/src/api/maps-client";

type SearchStatus = "idle" | "loading" | "success" | "error";

export function useSearch(
  query: string,
  buildingId?: string,
): {
  results: SearchResult[];
  status: SearchStatus;
} {
  const [results, setResults] = useState<SearchResult[]>([]);
  const [status, setStatus] = useState<SearchStatus>("idle");

  useEffect(() => {
    const trimmed = query.trim();

    if (trimmed.length < 2) {
      setResults([]);
      setStatus("idle");
      return;
    }

    setStatus("loading");
    let isActive = true;

    const timer = setTimeout(() => {
      void fetchSearch(trimmed, buildingId)
        .then((response) => {
          if (!isActive) return;
          setResults(response.results);
          setStatus("success");
        })
        .catch(() => {
          if (!isActive) return;
          setResults([]);
          setStatus("error");
        });
    }, 300);

    return () => {
      isActive = false;
      clearTimeout(timer);
    };
  }, [query, buildingId]);

  return { results, status };
}
