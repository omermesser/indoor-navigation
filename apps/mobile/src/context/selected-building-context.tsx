import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

// The building the app currently has open. Persisted so it survives restarts;
// `useMapBootstrap` loads whichever building this points at. Same key the cache
// layer uses for "last building".
export const CURRENT_BUILDING_KEY = "building:last";

interface SelectedBuildingContextValue {
  selectedBuildingId: string | null;
  setSelectedBuildingId: (id: string | null) => void;
  /** False until the persisted building:last has been read on launch. */
  hydrated: boolean;
}

const SelectedBuildingContext = createContext<SelectedBuildingContextValue>({
  selectedBuildingId: null,
  setSelectedBuildingId: () => {},
  hydrated: false,
});

export function SelectedBuildingProvider({ children }: { children: ReactNode }) {
  const [selectedBuildingId, setState] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  // Restore the last-opened building on launch (offline-friendly).
  useEffect(() => {
    let cancelled = false;
    AsyncStorage.getItem(CURRENT_BUILDING_KEY)
      .then((id) => {
        if (!cancelled && id) setState(id);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setHydrated(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const setSelectedBuildingId = (id: string | null) => {
    setState(id);
    if (id) void AsyncStorage.setItem(CURRENT_BUILDING_KEY, id);
    else void AsyncStorage.removeItem(CURRENT_BUILDING_KEY);
  };

  return (
    <SelectedBuildingContext.Provider
      value={{ selectedBuildingId, setSelectedBuildingId, hydrated }}
    >
      {children}
    </SelectedBuildingContext.Provider>
  );
}

export function useSelectedBuilding(): SelectedBuildingContextValue {
  return useContext(SelectedBuildingContext);
}
