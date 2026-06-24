import { createContext, useContext, useState, useEffect } from "react";
import type { ReactNode } from "react";

export interface SelectedPlace {
  id: string;
  kind: "room" | "poi" | "qr";
  /** The building this place belongs to (the currently open map). */
  buildingId: string;
  floorId: string;
  nodeId?: string;
  name: string;
}

interface SelectedPlaceContextValue {
  /** Navigation destination ("To"). */
  place: SelectedPlace | null;
  setPlace: (place: SelectedPlace | null) => void;
  /** Navigation origin ("From"). Set by manual search or by scanning a QR code. */
  start: SelectedPlace | null;
  setStart: (start: SelectedPlace | null) => void;
  isSelectingStart: boolean;
  setIsSelectingStart: (v: boolean) => void;
}

const SelectedPlaceContext = createContext<SelectedPlaceContextValue>({
  place: null,
  setPlace: () => {},
  start: null,
  setStart: () => {},
  isSelectingStart: false,
  setIsSelectingStart: () => {},
});

import { useSelectedBuilding } from "./selected-building-context";

export function SelectedPlaceProvider({ children }: { children: ReactNode }) {
  const [place, setPlace] = useState<SelectedPlace | null>(null);
  const [start, setStart] = useState<SelectedPlace | null>(null);
  const [isSelectingStart, setIsSelectingStart] = useState<boolean>(false);
  const { selectedBuildingId } = useSelectedBuilding();

  useEffect(() => {
    if (place && place.buildingId !== selectedBuildingId) setPlace(null);
    if (start && start.buildingId !== selectedBuildingId) setStart(null);
  }, [selectedBuildingId, place, start]);

  return (
    <SelectedPlaceContext.Provider value={{ place, setPlace, start, setStart, isSelectingStart, setIsSelectingStart }}>
      {children}
    </SelectedPlaceContext.Provider>
  );
}

export function useSelectedPlace(): SelectedPlaceContextValue {
  return useContext(SelectedPlaceContext);
}
