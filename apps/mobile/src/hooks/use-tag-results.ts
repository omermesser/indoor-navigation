import { useEffect, useState } from "react";
import type { SearchResult } from "@indoor/map-types";
import { fetchByTag } from "@/src/api/maps-client";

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
    if (!tag) {
      setTagResults([]);
      setTagStatus("idle");
      return;
    }

    setTagStatus("loading");
    let isActive = true;

    void fetchByTag(tag, buildingId)
      .then((response) => {
        if (!isActive) return;
        setTagResults(response.results);
        setTagStatus("success");
      })
      .catch(() => {
        if (!isActive) return;
        setTagResults([]);
        setTagStatus("error");
      });

    return () => {
      isActive = false;
    };
  }, [tag, buildingId]);

  return { tagResults, tagStatus };
}
