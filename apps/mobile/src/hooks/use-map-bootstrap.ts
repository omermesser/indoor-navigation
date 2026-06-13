import type {
  Building,
  Floor,
  FloorMap,
  MapEdge,
  MapNode,
} from "@indoor/map-types";
import { useEffect, useMemo, useState } from "react";

import {
  fetchBuildings,
  fetchFloorMap,
  fetchFloors,
} from "@/src/api/maps-client";

type BootstrapStatus = "idle" | "loading" | "success" | "error";

export interface MapBootstrapState {
  status: BootstrapStatus;
  errorMessage: string | null;
  building: Building | null;
  floors: Floor[];
  floor: Floor | null;
  nodes: MapNode[];
  edges: MapEdge[];
  floorMap: FloorMap | null;
}

const initialState: MapBootstrapState = {
  status: "idle",
  errorMessage: null,
  building: null,
  floors: [],
  floor: null,
  nodes: [],
  edges: [],
  floorMap: null,
};

export function useMapBootstrap(): MapBootstrapState & {
  reload: () => void;
  selectFloor: (floor: Floor) => void;
} {
  const [state, setState] = useState<MapBootstrapState>(initialState);
  const [reloadTick, setReloadTick] = useState(0);
  const [selectedFloor, setSelectedFloor] = useState<Floor | null>(null);

  // Effect 1: load building + full floor list, then trigger floor selection
  useEffect(() => {
    let isActive = true;

    async function run(): Promise<void> {
      setState((previous) => ({
        ...previous,
        status: "loading",
        errorMessage: null,
      }));

      try {
        const buildingsResponse = await fetchBuildings();
        const building = buildingsResponse.buildings[0];

        if (!building) {
          throw new Error("No buildings found");
        }

        const floorsResponse = await fetchFloors(building.id);
        const floors = floorsResponse.floors;

        if (floors.length === 0) {
          throw new Error("No floors found for selected building");
        }

        if (!isActive) {
          return;
        }

        setState((previous) => ({ ...previous, building, floors }));
        setSelectedFloor(floors[0]);
      } catch (error) {
        if (!isActive) {
          return;
        }

        const message =
          error instanceof Error
            ? error.message
            : "Unable to load map bootstrap data";

        setState((previous) => ({
          ...previous,
          status: "error",
          errorMessage: message,
        }));
      }
    }

    void run();

    return () => {
      isActive = false;
    };
  }, [reloadTick]);

  // Effect 2: load floor map whenever the selected floor changes
  useEffect(() => {
    if (!selectedFloor) {
      return;
    }

    const floor = selectedFloor;
    let isActive = true;

    async function run(): Promise<void> {
      setState((previous) => ({
        ...previous,
        status: "loading",
        errorMessage: null,
      }));

      try {
        const floorMap = await fetchFloorMap(floor.id);

        if (!isActive) {
          return;
        }

        setState((previous) => ({
          ...previous,
          status: "success",
          errorMessage: null,
          floor,
          nodes: floorMap.nodes,
          edges: floorMap.edges,
          floorMap,
        }));
      } catch (error) {
        if (!isActive) {
          return;
        }

        const message =
          error instanceof Error ? error.message : "Unable to load floor map";

        setState((previous) => ({
          ...previous,
          status: "error",
          errorMessage: message,
        }));
      }
    }

    void run();

    return () => {
      isActive = false;
    };
  }, [selectedFloor]);

  const reload = useMemo(() => {
    return () => {
      setReloadTick((previous) => previous + 1);
    };
  }, []);

  return { ...state, reload, selectFloor: setSelectedFloor };
}
