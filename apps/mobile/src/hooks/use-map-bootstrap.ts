import type {
  Building,
  Floor,
  FloorMap,
  GraphEdge,
  GraphNode,
  PointOfInterest,
  QrAnchor,
} from "@indoor/map-types";
import { useEffect, useMemo, useState } from "react";

import {
  fetchBuildings,
  fetchFloorAnchors,
  fetchFloorGraph,
  fetchFloorPois,
  fetchFloorMap,
  fetchFloors,
} from "@/src/api/maps-client";

type BootstrapStatus = "idle" | "loading" | "success" | "error";

export interface MapBootstrapState {
  status: BootstrapStatus;
  errorMessage: string | null;
  building: Building | null;
  floor: Floor | null;
  nodes: GraphNode[];
  edges: GraphEdge[];
  pois: PointOfInterest[];
  anchors: QrAnchor[];
  floorMap: FloorMap | null;
}

const initialState: MapBootstrapState = {
  status: "idle",
  errorMessage: null,
  building: null,
  floor: null,
  nodes: [],
  edges: [],
  pois: [],
  anchors: [],
  floorMap: null,
};

export function useMapBootstrap(): MapBootstrapState & { reload: () => void } {
  const [state, setState] = useState<MapBootstrapState>(initialState);
  const [reloadTick, setReloadTick] = useState(0);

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
        const floor = floorsResponse.floors[0];

        if (!floor) {
          throw new Error("No floors found for selected building");
        }

        const [graphResponse, poisResponse, anchorsResponse] =
          await Promise.all([
            fetchFloorGraph(floor.id),
            fetchFloorPois(floor.id),
            fetchFloorAnchors(floor.id),
          ]);
        const floorMap = await fetchFloorMap(floor.id);

        if (!isActive) {
          return;
        }

        setState({
          status: "success",
          errorMessage: null,
          building,
          floor,
          nodes: graphResponse.nodes,
          edges: graphResponse.edges,
          pois: poisResponse.pois,
          anchors: anchorsResponse.anchors,
          floorMap,
        });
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

  const reload = useMemo(() => {
    return () => {
      setReloadTick((previous) => previous + 1);
    };
  }, []);

  return { ...state, reload };
}
