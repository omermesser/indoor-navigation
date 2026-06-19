import type {
  Building,
  Floor,
  FloorMap,
  MapEdge,
  MapNode,
  Room,
} from "@indoor/map-types";
import { useCallback, useEffect, useMemo, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

import {
  fetchBuildings,
  fetchFloorMap,
  fetchFloors,
} from "@/src/api/maps-client";

type BootstrapStatus = "idle" | "loading" | "success" | "error";

const LAST_BUILDING_KEY = "building:last";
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
    await AsyncStorage.setItem(LAST_BUILDING_KEY, building.id);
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

async function loadCachedMeta(): Promise<CachedMeta | null> {
  try {
    const lastId = await AsyncStorage.getItem(LAST_BUILDING_KEY);
    if (!lastId) return null;
    const raw = await AsyncStorage.getItem(metaKey(lastId));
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
  const [loadSettled, setLoadSettled] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let isActive = true;

    // Online: floors list + the entry floor first (fast paint), then the rest in
    // the background. A background floor that fails to fetch falls back to its
    // cached copy (marked stale); if there's no cache it's recorded as missing.
    async function online(): Promise<void> {
      const { buildings } = await fetchBuildings();
      const nextBuilding = buildings[0];
      if (!nextBuilding) throw new Error("No buildings found");

      const { floors: nextFloors } = await fetchFloors(nextBuilding.id);
      if (nextFloors.length === 0) throw new Error("No floors found");
      if (!isActive) return;

      setBuilding(nextBuilding);
      setFloors(nextFloors);
      setFromCache(false);
      void persistMeta(nextBuilding, nextFloors);

      const entry = nextFloors[0];
      const entryMap = await fetchFloorMap(entry.id);
      if (!isActive) return;

      setMapsByFloorId({ [entry.id]: entryMap });
      setSelectedFloorId((current) => current ?? entry.id);
      setStatus("success");
      setErrorMessage(null);
      void persistFloor(entryMap);

      // Background-load the remaining floors; on failure, fall back to cache.
      const rest = nextFloors.filter((f) => f.id !== entry.id);
      await Promise.allSettled(
        rest.map(async (f) => {
          try {
            const map = await fetchFloorMap(f.id);
            if (!isActive) return;
            setMapsByFloorId((prev) => ({ ...prev, [f.id]: map }));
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
      if (isActive) setLoadSettled(true);
    }

    // Offline: rebuild from whatever was cached.
    async function offline(): Promise<void> {
      const meta = await loadCachedMeta();
      if (!isActive) return;
      if (!meta) {
        setStatus("error");
        setErrorMessage(
          "No saved map yet — connect to the internet once to download this building.",
        );
        setLoadSettled(true);
        return;
      }

      const maps: Record<string, FloorMap> = {};
      const missing = new Set<string>();
      for (const f of meta.floors) {
        const cached = await loadCachedFloor(f.id);
        if (cached) maps[f.id] = cached;
        else missing.add(f.id);
      }
      if (!isActive) return;

      setBuilding(meta.building);
      setFloors(meta.floors);
      setMapsByFloorId(maps);
      setFromCache(true);
      setMissingFloorIds(missing);

      const entry = meta.floors[0];
      if (entry && maps[entry.id]) {
        setSelectedFloorId((current) => current ?? entry.id);
        setStatus("success");
        setErrorMessage(null);
      } else {
        setStatus("error");
        setErrorMessage(
          "Saved map is incomplete — reconnect to finish downloading this building.",
        );
      }
      setLoadSettled(true);
    }

    async function run(): Promise<void> {
      setStatus("loading");
      setErrorMessage(null);
      setStaleFloorIds(new Set());
      setMissingFloorIds(new Set());
      setLoadSettled(false);
      try {
        await online();
      } catch {
        await offline();
      }
    }

    void run();
    return () => {
      isActive = false;
    };
  }, [reloadTick]);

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
    reload,
    selectFloor,
  };
}
