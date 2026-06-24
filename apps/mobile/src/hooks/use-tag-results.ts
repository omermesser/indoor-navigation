import { useEffect, useState } from "react";
import type { SearchResult } from "@indoor/map-types";
import { getLocalSearchIndex } from "./use-search";

type Status = "idle" | "loading" | "success" | "error";

export function useTagResults(
  tag: string | null,
  buildingId?: string,
): {
  tagResults: SearchResult[];
  tagStatus: Status;
} {
  const [tagResults, setTagResults] = useState<SearchResult[]>([]);
  const [tagStatus, setTagStatus] = useState<Status>("idle");

  useEffect(() => {
    if (!tag || !buildingId) {
      setTagResults([]);
      setTagStatus("idle");
      return;
    }

    setTagStatus("loading");
    let isActive = true;

    getLocalSearchIndex(buildingId).then((index) => {
      if (!isActive) return;
      const matches = index.filter((item) => item.tags?.includes(tag));
      
      matches.sort((a, b) => a.name.localeCompare(b.name));
      
      setTagResults(matches);
      setTagStatus("success");
    });

    return () => {
      isActive = false;
    };
  }, [tag, buildingId]);

  return { tagResults, tagStatus };
}
