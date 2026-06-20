import { createContext, useContext, useState } from "react";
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
}

const SelectedPlaceContext = createContext<SelectedPlaceContextValue>({
  place: null,
  setPlace: () => {},
  start: null,
  setStart: () => {},
});

export function SelectedPlaceProvider({ children }: { children: ReactNode }) {
  const [place, setPlace] = useState<SelectedPlace | null>(null);
  const [start, setStart] = useState<SelectedPlace | null>(null);
  return (
    <SelectedPlaceContext.Provider value={{ place, setPlace, start, setStart }}>
      {children}
    </SelectedPlaceContext.Provider>
  );
}

export function useSelectedPlace(): SelectedPlaceContextValue {
  return useContext(SelectedPlaceContext);
}
