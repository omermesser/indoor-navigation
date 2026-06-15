import { createContext, useContext, useState } from "react";
import type { ReactNode } from "react";

export interface SelectedPlace {
  id: string;
  kind: "room" | "poi";
  floorId: string;
  nodeId?: string;
  name: string;
}

interface SelectedPlaceContextValue {
  place: SelectedPlace | null;
  setPlace: (place: SelectedPlace | null) => void;
}

const SelectedPlaceContext = createContext<SelectedPlaceContextValue>({
  place: null,
  setPlace: () => {},
});

export function SelectedPlaceProvider({ children }: { children: ReactNode }) {
  const [place, setPlace] = useState<SelectedPlace | null>(null);
  return (
    <SelectedPlaceContext.Provider value={{ place, setPlace }}>
      {children}
    </SelectedPlaceContext.Provider>
  );
}

export function useSelectedPlace(): SelectedPlaceContextValue {
  return useContext(SelectedPlaceContext);
}
