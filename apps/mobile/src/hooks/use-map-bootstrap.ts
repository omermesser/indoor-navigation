import type {
  Building,
  Floor,
  FloorMap,
  MapEdge,
  MapNode,
  Room,
} from "@indoor/map-types";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

import {
  fetchBuilding,
  fetchFloorMap,
  fetchFloors,
} from "@/src/api/maps-client";
import { useSelectedBuilding } from "@/src/context/selected-building-context";
import { recordRecentBuilding } from "@/src/hooks/use-recent-buildings";

type BootstrapStatus = "idle" | "loading" | "success" | "error";

const metaKey = (buildingId: string) => `building:${buildingId}:meta`;
const floorKey = (floorId: string) => `floor_map:${floorId}`;

interface CachedMeta {
  building: Building;
  floors: Floor[];
}

/** The whole building as one connected graph (union of loaded floors), for routing. */
export interface BuildingGraph {
  nodes: MapNode[];
  edges: MapEdge[];
  rooms: Room[];
}

export interface MapBootstrapState {
  status: BootstrapStatus;
  errorMessage: string | null;
  building: Building | null;
  floors: Floor[];
  /** Currently displayed floor. */
  floor: Floor | null;
  /** Currently displayed floor's map (null while loading, or if the floor is unavailable). */
  floorMap: FloorMap | null;
  /** Union of all loaded floors' nodes/edges/rooms (deduped) — the routing graph. */
  graph: BuildingGraph;
  /** True once every floor has been attempted (fresh, cache fallback, or given up). */
  loadSettled: boolean;
  /** True when any loaded floor came from the cache rather than a fresh fetch (possibly stale). */
  usingCachedData: boolean;
  /** True when one or more floors could not be loaded at all (no fresh fetch, no cache). */
  hasMissingFloors: boolean;
  /** True if the requested map returned a 404 NOT_FOUND from the server. */
  mapNotFound: boolean;
}

// Merge loaded floors into one graph, deduped by id (cross-floor portal edges
// appear in both endpoint floors' maps).
function unionGraph(maps: FloorMap[]): BuildingGraph {
  const nodes = new Map<string, MapNode>();
  const edges = new Map<string, MapEdge>();
  const rooms = new Map<string, Room>();
  for (const map of maps) {
    for (const node of map.nodes) nodes.set(node.id, node);
    for (const edge of map.edges) edges.set(edge.id, edge);
    for (const room of map.rooms) rooms.set(room.id, room);
  }
  return {
    nodes: [...nodes.values()],
    edges: [...edges.values()],
    rooms: [...rooms.values()],
  };
}

async function persistMeta(building: Building, floors: Floor[]): Promise<void> {
  try {
    await AsyncStorage.setItem(
      metaKey(building.id),
      JSON.stringify({ building, floors } satisfies CachedMeta),
    );
  } catch {
    // Best-effort cache.
  }
}

async function persistFloor(map: FloorMap): Promise<void> {
  try {
    await AsyncStorage.setItem(floorKey(map.floorId), JSON.stringify(map));
  } catch {
    // Best-effort cache.
  }
}

// Single-map cache: keep only the given building's data and drop every other
// building's meta + any floor_map not belonging to it. `building:last` (no
// `:meta` suffix) and `buildings:recents` (different prefix) are left untouched.
async function pruneCacheToBuilding(
  buildingId: string,
  floorIds: string[],
): Promise<void> {
  try {
    const keep = new Set<string>([
      metaKey(buildingId),
      ...floorIds.map(floorKey),
    ]);
    const keys = await AsyncStorage.getAllKeys();
    const stale = keys.filter(
      (k) =>
        ((k.startsWith("building:") && k.endsWith(":meta")) ||
          k.startsWith("floor_map:")) &&
        !keep.has(k),
    );
    if (stale.length) await AsyncStorage.multiRemove(stale);
  } catch {
    // Best-effort cache.
  }
}

export async function deleteCachedBuilding(buildingId: string): Promise<void> {
  try {
    const keys = await AsyncStorage.getAllKeys();
    const allDrop = keys.filter(
      (k) =>
        (k.startsWith("building:") && k.endsWith(":meta")) ||
        k.startsWith("floor_map:"),
    );
    await AsyncStorage.multiRemove(allDrop);
  } catch {
    // Best-effort cache.
  }
}

export async function loadCachedMeta(buildingId: string): Promise<CachedMeta | null> {
  try {
    const raw = await AsyncStorage.getItem(metaKey(buildingId));
    return raw ? (JSON.parse(raw) as CachedMeta) : null;
  } catch {
    return null;
  }
}

export async function loadCachedFloor(
  floorId: string,
): Promise<FloorMap | null> {
  try {
    const raw = await AsyncStorage.getItem(floorKey(floorId));
    return raw ? (JSON.parse(raw) as FloorMap) : null;
  } catch {
    return null;
  }
}

/**
 * The single cached building under the single-map cache — whichever building's
 * `*:meta` is currently on disk, independent of the current selection. This is
 * what "continue where you left off" reflects, so tapping a non-cached recent
 * (which repoints `building:last`) can't blank it out.
 */
export async function loadCachedBuilding(): Promise<Building | null> {
  try {
    const keys = await AsyncStorage.getAllKeys();
    const metaK = keys.find(
      (k) => k.startsWith("building:") && k.endsWith(":meta"),
    );
    if (!metaK) return null;
    const raw = await AsyncStorage.getItem(metaK);
    return raw ? (JSON.parse(raw) as CachedMeta).building : null;
  } catch {
    return null;
  }
}

export function useMapBootstrap(): MapBootstrapState & {
  reload: () => void;
  selectFloor: (floor: Floor) => void;
} {
  const [building, setBuilding] = useState<Building | null>(null);
  const [floors, setFloors] = useState<Floor[]>([]);
  const [mapsByFloorId, setMapsByFloorId] = useState<Record<string, FloorMap>>(
    {},
  );
  const [selectedFloorId, setSelectedFloorId] = useState<string | null>(null);
  const [status, setStatus] = useState<BootstrapStatus>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fromCache, setFromCache] = useState(false);
  const [staleFloorIds, setStaleFloorIds] = useState<Set<string>>(new Set());
  const [missingFloorIds, setMissingFloorIds] = useState<Set<string>>(
    new Set(),
  );
  const [mapNotFound, setMapNotFound] = useState(false);
  const [loadSettled, setLoadSettled] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);
  const { selectedBuildingId } = useSelectedBuilding();
  // Which building's data is currently loaded, so we can detect a switch.
  const loadedBuildingIdRef = useRef<string | null>(null);

  useEffect(() => {
    let isActive = true;

    // 1) Paint the last-known map from cache immediately (no spinner). Returns
    // true only if we had enough cache to show the entry floor.
    async function hydrateFromCache(): Promise<boolean> {
      if (!selectedBuildingId) return false;
      const meta = await loadCachedMeta(selectedBuildingId);
      if (!isActive || !meta) return false;
      const entry = meta.floors[0];
      if (!entry) return false;

      const maps: Record<string, FloorMap> = {};
      const missing = new Set<string>();
      for (const f of meta.floors) {
        const cached = await loadCachedFloor(f.id);
        if (cached) maps[f.id] = cached;
        else missing.add(f.id);
      }
      if (!isActive || !maps[entry.id]) return false;

      setBuilding(meta.building);
      setFloors(meta.floors);
      setMapsByFloorId(maps);
      setMissingFloorIds(missing);
      setSelectedFloorId((current) => current ?? entry.id);
      setFromCache(true); // unverified cache → freshness warning shows
      setStatus("success");
      setErrorMessage(null);
      // A cache/offline open counts as a recent too (revalidate may never run
      // offline), so the building stays reachable from the maps home.
      void recordRecentBuilding(meta.building);
      return true;
    }

    // 2) Refresh from the network: floors list + entry floor first (fast), then
    // the rest in the background. A background floor that fails to fetch falls
    // back to its cached copy (marked stale); if there's no cache it's missing.
    async function revalidate(): Promise<void> {
      if (!selectedBuildingId) return;
      const nextBuilding = await fetchBuilding(selectedBuildingId);
      void recordRecentBuilding(nextBuilding);

      const { floors: nextFloors } = await fetchFloors(nextBuilding.id);
      if (nextFloors.length === 0) throw new Error("No floors found");
      if (!isActive) return;

      setBuilding(nextBuilding);
      setFloors(nextFloors);
      void persistMeta(nextBuilding, nextFloors);
      // Cache only the latest map — evict any previously-cached building's data.
      void pruneCacheToBuilding(
        nextBuilding.id,
        nextFloors.map((f) => f.id),
      );

      // Reconcile against the fresh floor list: drop stale/missing markers for
      // floors that no longer exist (otherwise a removed floor keeps the ⚠ lit
      // forever), and re-select the entry floor if the selected one is gone.
      const liveIds = new Set(nextFloors.map((f) => f.id));
      const pruneToLive = (prev: Set<string>) => {
        const next = new Set<string>();
        for (const id of prev) if (liveIds.has(id)) next.add(id);
        return next.size === prev.size ? prev : next;
      };
      setStaleFloorIds(pruneToLive);
      setMissingFloorIds(pruneToLive);
      setSelectedFloorId((current) =>
        current && liveIds.has(current) ? current : nextFloors[0].id,
      );

      const entry = nextFloors[0];
      const entryMap = await fetchFloorMap(entry.id);
      if (!isActive) return;

      setMapsByFloorId((prev) => ({ ...prev, [entry.id]: entryMap }));
      setMissingFloorIds((prev) => {
        const next = new Set(prev);
        next.delete(entry.id);
        return next;
      });
      setStatus("success");
      setErrorMessage(null);
      setFromCache(false); // visible floor is now verified-fresh → clear warning
      void persistFloor(entryMap);

      const rest = nextFloors.filter((f) => f.id !== entry.id);
      await Promise.allSettled(
        rest.map(async (f) => {
          try {
            const map = await fetchFloorMap(f.id);
            if (!isActive) return;
            setMapsByFloorId((prev) => ({ ...prev, [f.id]: map }));
            setStaleFloorIds((prev) => {
              const next = new Set(prev);
              next.delete(f.id);
              return next;
            });
            setMissingFloorIds((prev) => {
              const next = new Set(prev);
              next.delete(f.id);
              return next;
            });
            void persistFloor(map);
          } catch {
            const cached = await loadCachedFloor(f.id);
            if (!isActive) return;
            if (cached) {
              setMapsByFloorId((prev) => ({ ...prev, [f.id]: cached }));
              setStaleFloorIds((prev) => new Set(prev).add(f.id));
            } else {
              setMissingFloorIds((prev) => new Set(prev).add(f.id));
            }
          }
        }),
      );
    }

    async function run(): Promise<void> {
      if (!selectedBuildingId) {
        // No map chosen — the map screen redirects to the home picker.
        setStatus("idle");
        return;
      }

      // Switching buildings: drop the previous building's floors so they can't
      // flash before the new one loads. A same-building reload keeps the cache.
      if (
        loadedBuildingIdRef.current !== null &&
        loadedBuildingIdRef.current !== selectedBuildingId
      ) {
        setBuilding(null);
        setFloors([]);
        setMapsByFloorId({});
        setSelectedFloorId(null);
      }
      loadedBuildingIdRef.current = selectedBuildingId;

      setErrorMessage(null);
      setStaleFloorIds(new Set());
      setMissingFloorIds(new Set());
      setMapNotFound(false);
      setLoadSettled(false);

      const paintedFromCache = await hydrateFromCache();
      if (!isActive) return;
      // Only show the blocking spinner when there's nothing cached to show.
      if (!paintedFromCache) setStatus("loading");

      try {
        await revalidate();
      } catch (e: any) {
        if (!isActive) return;
        if (e.code === "NOT_FOUND") {
          setMapNotFound(true);
        } else if (!paintedFromCache) {
          setStatus("error");
          setErrorMessage(
            "No saved map yet — connect to the internet once to download this building.",
          );
        }
        // If we painted from cache, keep showing it; fromCache stays true so the
        // freshness warning (⚠) remains visible until a refresh succeeds.
      } finally {
        if (isActive) setLoadSettled(true);
      }
    }

    void run();
    return () => {
      isActive = false;
    };
  }, [reloadTick, selectedBuildingId]);

  const reload = useCallback(() => {
    setReloadTick((previous) => previous + 1);
  }, []);

  const selectFloor = useCallback((floor: Floor) => {
    setSelectedFloorId(floor.id);
  }, []);

  const graph = useMemo(
    () => unionGraph(Object.values(mapsByFloorId)),
    [mapsByFloorId],
  );

  const floor = useMemo(
    () => floors.find((f) => f.id === selectedFloorId) ?? null,
    [floors, selectedFloorId],
  );
  const floorMap = selectedFloorId
    ? (mapsByFloorId[selectedFloorId] ?? null)
    : null;

  return {
    status,
    errorMessage,
    building,
    floors,
    floor,
    floorMap,
    graph,
    loadSettled,
    usingCachedData: fromCache || staleFloorIds.size > 0,
    hasMissingFloors: missingFloorIds.size > 0,
    mapNotFound,
    reload,
    selectFloor,
  };
}
