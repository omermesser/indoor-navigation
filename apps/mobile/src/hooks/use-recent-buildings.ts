import { useCallback, useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Building } from "@indoor/map-types";

const STORAGE_KEY = "buildings:recents";
const MAX_RECENTS = 8;

export interface RecentBuilding {
  id: string;
  name: string;
  code?: string;
}

/**
 * Add (or bump) a building in the recents list. Module-level so the bootstrap
 * hook can record a recent on any successful load — QR, code, or reopen — from
 * a single place. Mirrors `use-recent-searches`' LRU/dedup behavior.
 */
export async function recordRecentBuilding(building: Building): Promise<void> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    const prev: RecentBuilding[] = raw ? JSON.parse(raw) : [];
    const entry: RecentBuilding = {
      id: building.id,
      name: building.name,
      code: building.code,
    };
    const deduped = prev.filter((b) => b.id !== entry.id);
    const next = [entry, ...deduped].slice(0, MAX_RECENTS);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Best-effort.
  }
}

export async function removeRecentBuilding(buildingId: string): Promise<void> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const prev: RecentBuilding[] = JSON.parse(raw);
    const next = prev.filter((b) => b.id !== buildingId);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Best-effort.
  }
}

export function useRecentBuildings(): {
  recents: RecentBuilding[];
  /** False until the first AsyncStorage read completes (for a loading state). */
  loaded: boolean;
  refresh: () => void;
  removeRecent: (id: string) => Promise<void>;
} {
  const [recents, setRecents] = useState<RecentBuilding[]>([]);
  const [loaded, setLoaded] = useState(false);

  const refresh = useCallback(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) =>
        setRecents(raw ? (JSON.parse(raw) as RecentBuilding[]) : []),
      )
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const removeRecent = useCallback(async (id: string) => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      const prev: RecentBuilding[] = raw ? JSON.parse(raw) : [];
      const next = prev.filter((b) => b.id !== id);
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setRecents(next);
    } catch {
      // Best-effort.
    }
  }, []);

  return { recents, loaded, refresh, removeRecent };
}
