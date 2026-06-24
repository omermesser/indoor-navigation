import { useEffect, useState } from "react";
import type { SearchResult } from "@indoor/map-types";
import { loadCachedMeta, loadCachedFloor } from "@/src/hooks/use-map-bootstrap";

type SearchStatus = "idle" | "loading" | "success" | "error";

// Module-level cache so we don't hit AsyncStorage repeatedly during search sessions
let localIndexCache: { buildingId: string; results: SearchResult[] } | null = null;

export async function getLocalSearchIndex(buildingId: string): Promise<SearchResult[]> {
  if (localIndexCache?.buildingId === buildingId) {
    return localIndexCache.results;
  }
  const meta = await loadCachedMeta(buildingId);
  if (!meta) return [];
  
  const results: SearchResult[] = [];
  const seen = new Set<string>();
  
  for (const floor of meta.floors) {
    const floorMap = await loadCachedFloor(floor.id);
    if (!floorMap) continue;
    
    for (const room of floorMap.rooms) {
      if (!room.name) continue;
      const dedupKey = `${room.name.trim().toLowerCase()}:${floor.id}`;
      if (seen.has(dedupKey)) continue;
      seen.add(dedupKey);
      
      results.push({
        id: room.id,
        kind: "room",
        floorId: floor.id,
        name: room.name,
        buildingId: meta.building.id,
        buildingName: meta.building.name,
        floorName: floor.name,
        description: room.description,
        tags: room.tags,
      });
    }
    
    for (const node of floorMap.nodes) {
      if (node.kind === "poi" && node.data.label) {
        const dedupKey = `${node.data.label.trim().toLowerCase()}:${floor.id}`;
        if (seen.has(dedupKey)) continue;
        seen.add(dedupKey);
        
        results.push({
          id: node.id,
          kind: "poi",
          floorId: floor.id,
          nodeId: node.id,
          name: node.data.label,
          buildingId: meta.building.id,
          buildingName: meta.building.name,
          floorName: floor.name,
          description: node.data.description,
          tags: node.data.tags,
        });
      }
    }
  }
  
  localIndexCache = { buildingId, results };
  return results;
}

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
    const trimmed = query.trim().toLowerCase();

    if (trimmed.length < 2 || !buildingId) {
      setResults([]);
      setStatus("idle");
      return;
    }

    setStatus("loading");
    let isActive = true;

    // Small debounce so we don't block the UI thread heavily on every keystroke
    const timer = setTimeout(() => {
      getLocalSearchIndex(buildingId).then((index) => {
        if (!isActive) return;
        const matches = index.filter(
          (item) =>
            item.name.toLowerCase().includes(trimmed) ||
            item.description?.toLowerCase().includes(trimmed)
        );
        // Sort exact prefix matches first, then alphabetically
        matches.sort((a, b) => {
          const aName = a.name.toLowerCase();
          const bName = b.name.toLowerCase();
          const aStarts = aName.startsWith(trimmed);
          const bStarts = bName.startsWith(trimmed);
          if (aStarts && !bStarts) return -1;
          if (!aStarts && bStarts) return 1;
          return aName.localeCompare(bName);
        });
        setResults(matches);
        setStatus("success");
      });
    }, 150);

    return () => {
      isActive = false;
      clearTimeout(timer);
    };
  }, [query, buildingId]);

  return { results, status };
}
