import { useMemo, useState, useEffect, type ReactNode } from "react";
import {
  DEFAULT_TRANSITION_METERS,
  type Building,
  type Floor,
  type FloorMap,
  type ID,
  type MapEdge,
  type MapNode,
  type PortalNode,
  type Point,
  type Room,
  type Wall,
} from "@indoor/map-types";

export type FloorInput = {
  name: string;
  level: number;
  metersPerPixel: number;
};
import type { Selection, Tool } from "../types";
import { INITIAL_FLOOR_MAP, makeId } from "../constants/editor.constants";
import { distanceBetween, polygonAreaInPixels } from "../utils/geometry";
import {
  createNodeByKind,
  getNodeSummary,
  type AddableNodeKind,
} from "./editor-context.utils";
import { api } from "../../api/client";
import { useMapSync } from "../hooks/useMapSync";
import { EditorContext, type EditorContextType } from "./EditorContext";

export const EditorProvider = ({
  building,
  children,
}: {
  building: Building;
  children: ReactNode;
}) => {
  const [map, setMap] = useState<FloorMap>(INITIAL_FLOOR_MAP);
  const [floors, setFloors] = useState<Floor[]>([]);
  // True whenever a map/floor fetch is in flight (initial load, floor switch,
  // floor create/delete) so the canvas can show a loading state instead of
  // flashing the placeholder INITIAL_FLOOR_MAP or a stale floor.
  const [isLoading, setIsLoading] = useState(true);

  const [activeTool, setActiveToolState] = useState<Tool>("select");
  const [selection, setSelectionState] = useState<Selection>({
    entity: "none",
  });
  const [isInspectorOpen, setIsInspectorOpen] = useState(true);
  const [zoomLevel, setZoomLevel] = useState(100);
  const [edgeStartNodeId, setEdgeStartNodeId] = useState<ID | null>(null);
  const [draftPoints, setDraftPoints] = useState<Point[]>([]);
  const [canvasResetTrigger, setCanvasResetTrigger] = useState(0);

  const {
    syncStatus,
    trackSave,
    syncCreation,
    syncEdge,
    syncEntity,
    syncDelete,
  } = useMapSync({
    setMap,
    setSelectionState,
  });

  // Bootstrap: load this building's floors, then its lowest-level floor.
  useEffect(() => {
    let cancelled = false;
    async function bootstrap() {
      setIsLoading(true);
      try {
        const floorList = await api.fetchFloors(building.id);
        if (cancelled) return;
        const sorted = [...floorList].sort((a, b) => a.level - b.level);
        setFloors(sorted);

        const first = sorted[0];
        if (!first) throw new Error("No floors found");
        const floorMap = await api.fetchFloorMap(first.id);
        if (cancelled) return;
        setMap(floorMap);
      } catch (error) {
        if (!cancelled) console.error("Failed to load map:", error);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }
    bootstrap();
    return () => {
      cancelled = true;
    };
  }, [building.id]);

  // Derived state
  const nodeLookup = useMemo(() => {
    const byId = new Map<ID, MapNode>();
    for (const node of map.nodes) {
      byId.set(node.id, node);
    }
    return byId;
  }, [map.nodes]);

  const selectedNode =
    selection.entity === "node" ? (nodeLookup.get(selection.id) ?? null) : null;

  const selectedEdge =
    selection.entity === "edge"
      ? (map.edges.find((edge) => edge.id === selection.id) ?? null)
      : null;

  const selectedWall =
    selection.entity === "wall"
      ? (map.walls.find((wall) => wall.id === selection.id) ?? null)
      : null;

  const selectedRoom =
    selection.entity === "room"
      ? (map.rooms.find((room) => room.id === selection.id) ?? null)
      : null;

  const selectedSummary = selectedNode
    ? getNodeSummary(selectedNode)
    : (selectedRoom?.name ?? selectedWall?.id ?? selectedEdge?.id ?? "None");

  const setActiveTool = (tool: Tool) => {
    setActiveToolState((currentTool) => {
      if (currentTool !== tool) {
        setSelectionState({ entity: "none" });
      }
      return tool;
    });
  };

  const setSelection = (nextSelection: Selection) => {
    setSelectionState(nextSelection);
    if (nextSelection.entity !== "none") {
      setIsInspectorOpen(true);
    }
  };

  // CRUD operations
  const createNode = (position: Point, kind: AddableNodeKind) => {
    const node = createNodeByKind(map.floorId, position, kind);
    const tempId = node.id;

    setMap((current) => ({
      ...current,
      nodes: [...current.nodes, node],
    }));

    // Async persistence
    syncCreation("node", tempId, () => api.createNode(map.floorId, node));

    return node;
  };

  const createEdge = (fromNodeId: ID, toNodeId: ID) => {
    const fromNode = nodeLookup.get(fromNodeId);
    const toNode = nodeLookup.get(toNodeId);

    if (!fromNode || !toNode) {
      return null;
    }

    const edgeExists = map.edges.some(
      (edge) => edge.fromNodeId === fromNodeId && edge.toNodeId === toNodeId,
    );

    if (edgeExists) {
      return null;
    }

    const distanceMeters =
      distanceBetween(fromNode.position, toNode.position) * map.metersPerPixel;

    const edge: MapEdge = {
      id: makeId("edge"),
      kind: "walk",
      floorId: map.floorId,
      floorIds: [map.floorId],
      fromNodeId,
      toNodeId,
      distanceMeters,
      geometry: { strokeWidth: 3 },
    };
    const tempId = edge.id;

    setMap((current) => ({
      ...current,
      edges: [...current.edges, edge],
    }));

    // Async persistence
    syncEdge(tempId, edge, (finalEdge) =>
      api.createEdge(map.floorId, finalEdge),
    );

    return edge;
  };

  const createWall = (points: Point[]) => {
    if (points.length < 1) {
      return null;
    }

    const wall: Wall = {
      id: makeId("wall"),
      floorId: map.floorId,
      points,
      isBlocking: true,
    };
    const tempId = wall.id;

    setMap((current) => ({
      ...current,
      walls: [...current.walls, wall],
    }));

    // Async persistence
    syncCreation("wall", tempId, () => api.createWall(map.floorId, wall));

    return wall;
  };

  const createRoom = (points: Point[]) => {
    if (points.length < 1) {
      return null;
    }

    const areaMeters =
      polygonAreaInPixels(points) * map.metersPerPixel * map.metersPerPixel;

    const room: Room = {
      id: makeId("room"),
      floorId: map.floorId,
      name: `Room ${map.rooms.length + 1}`,
      sizeM2: Number(areaMeters.toFixed(2)),
      entryNodeIds: [],
      outline: points,
    };
    const tempId = room.id;

    setMap((current) => ({
      ...current,
      rooms: [...current.rooms, room],
    }));

    // Async persistence
    syncCreation("room", tempId, () => api.createRoom(map.floorId, room));

    return room;
  };

  const deleteSelection = () => {
    if (selection.entity === "none") {
      return;
    }

    const targetId = selection.id;
    const targetEntity = selection.entity;

    setMap((current) => {
      if (selection.entity === "node") {
        setEdgeStartNodeId(null);
        return {
          ...current,
          nodes: current.nodes.filter((node) => node.id !== selection.id),
          edges: current.edges.filter(
            (edge) =>
              edge.fromNodeId !== selection.id &&
              edge.toNodeId !== selection.id,
          ),
        };
      }

      if (selection.entity === "edge") {
        return {
          ...current,
          edges: current.edges.filter((edge) => edge.id !== selection.id),
        };
      }

      if (selection.entity === "wall") {
        return {
          ...current,
          walls: current.walls.filter((wall) => wall.id !== selection.id),
        };
      }

      return {
        ...current,
        rooms: current.rooms.filter((room) => room.id !== selection.id),
      };
    });

    setSelection({ entity: "none" });

    // Async persistence
    if (targetEntity === "node") syncDelete(targetId, api.deleteNode);
    if (targetEntity === "edge") syncDelete(targetId, api.deleteEdge);
    if (targetEntity === "wall") syncDelete(targetId, api.deleteWall);
    if (targetEntity === "room") syncDelete(targetId, api.deleteRoom);
  };

  const updateSelectedNode = (updater: (node: MapNode) => MapNode) => {
    if (!selectedNode) {
      return;
    }

    const updatedNode = updater(selectedNode);

    setMap((current) => ({
      ...current,
      nodes: current.nodes.map((node) =>
        node.id === selectedNode.id ? updatedNode : node,
      ),
    }));

    // Async persistence
    syncEntity("node", updatedNode);
  };

  const updateSelectedEdgeWidth = (width: number) => {
    if (!selectedEdge) {
      return;
    }

    const updatedEdge = {
      ...selectedEdge,
      geometry: {
        ...selectedEdge.geometry,
        strokeWidth: Number.isFinite(width)
          ? Math.max(1, Math.round(width))
          : (selectedEdge.geometry?.strokeWidth ?? 3),
      },
    };

    setMap((current) => ({
      ...current,
      edges: current.edges.map((edge) =>
        edge.id === selectedEdge.id ? updatedEdge : edge,
      ),
    }));

    // Async persistence
    syncEntity("edge", updatedEdge);
  };

  const updateSelectedWall = (updater: (wall: Wall) => Wall) => {
    if (!selectedWall) {
      return;
    }

    const updatedWall = updater(selectedWall);

    setMap((current) => ({
      ...current,
      walls: current.walls.map((wall) =>
        wall.id === selectedWall.id ? updatedWall : wall,
      ),
    }));

    // Async persistence
    syncEntity("wall", updatedWall);
  };

  const updateSelectedRoom = (updater: (room: Room) => Room) => {
    if (!selectedRoom) {
      return;
    }

    const updatedRoom = updater(selectedRoom);

    setMap((current) => ({
      ...current,
      rooms: current.rooms.map((room) =>
        room.id === selectedRoom.id ? updatedRoom : room,
      ),
    }));

    // Async persistence
    syncEntity("room", updatedRoom);
  };

  const setMapName = (name: string) => {
    setMap((current) => ({
      ...current,
      name,
    }));
  };

  const setMetersPerPixel = (value: number) => {
    setMap((current) => {
      const newMpp = Number.isFinite(value) && value > 0 ? value : current.metersPerPixel;
      if (newMpp === current.metersPerPixel) return current;

      const edges = current.edges.map((edge) => {
        const fromNode = current.nodes.find((n) => n.id === edge.fromNodeId);
        const toNode = current.nodes.find((n) => n.id === edge.toNodeId);
        if (fromNode && toNode) {
          const distanceMeters = distanceBetween(fromNode.position, toNode.position) * newMpp;
          const newEdge = { ...edge, distanceMeters };
          if (newEdge.distanceMeters !== edge.distanceMeters) {
            syncEntity("edge", newEdge);
          }
          return newEdge;
        }
        return edge;
      });

      const rooms = current.rooms.map((room) => {
        const areaMeters = polygonAreaInPixels(room.outline || []) * newMpp * newMpp;
        const newRoom = { ...room, sizeM2: Number(areaMeters.toFixed(2)) };
        if (newRoom.sizeM2 !== room.sizeM2) {
          syncEntity("room", newRoom);
        }
        return newRoom;
      });

      return {
        ...current,
        metersPerPixel: newMpp,
        edges,
        rooms,
      };
    });
  };

  const clearDraftState = () => {
    setDraftPoints([]);
    setEdgeStartNodeId(null);
  };

  const triggerCanvasReset = () => {
    setCanvasResetTrigger((prev) => prev + 1);
  };

  // --- Floor management ---

  const loadFloor = (floorId: ID) => {
    if (floorId === map.floorId) {
      return;
    }
    setIsLoading(true);
    setSelectionState({ entity: "none" });
    setDraftPoints([]);
    setEdgeStartNodeId(null);

    api
      .fetchFloorMap(floorId)
      .then((floorMap) => {
        setMap(floorMap);
        triggerCanvasReset();
      })
      .catch((error) => console.error("Failed to load floor:", error))
      .finally(() => setIsLoading(false));
  };

  // Keep the floor controls disabled for the whole create/delete span (the
  // POST/DELETE round-trip plus the floor load that follows). loadFloor clears
  // isLoading in its finally; paths that don't load a floor clear it themselves.
  const createFloor = async (input: FloorInput) => {
    setIsLoading(true);
    try {
      const floor = await trackSave(api.createFloor(map.buildingId, input));
      setFloors((prev) =>
        [...prev, floor].sort((a, b) => a.level - b.level),
      );
      loadFloor(floor.id);
    } catch (error) {
      console.error("Failed to create floor:", error);
      setIsLoading(false);
    }
  };

  const deleteFloor = async (floorId: ID) => {
    setIsLoading(true);
    try {
      await trackSave(api.deleteFloor(floorId));
      const remaining = floors.filter((floor) => floor.id !== floorId);
      setFloors(remaining);
      if (floorId === map.floorId && remaining[0]) {
        loadFloor(remaining[0].id);
      } else {
        setIsLoading(false);
      }
    } catch (error) {
      console.error("Failed to delete floor:", error);
      setIsLoading(false);
    }
  };

  const updateFloor = async (floorId: ID, patch: Partial<FloorInput>) => {
    if (Object.keys(patch).length === 0) return;
    if (patch.name !== undefined) patch = { ...patch, name: patch.name.trim() };
    if (!patch.name && patch.name !== undefined) return; // name went empty
    const updated = await trackSave(api.updateFloor(floorId, patch));
    setFloors((prev) =>
      prev
        .map((floor) => (floor.id === updated.id ? updated : floor))
        .sort((a, b) => a.level - b.level),
    );
    // Keep the loaded map's name in sync when the active floor is updated.
    if (floorId === map.floorId) {
      setMap((prev) => {
        if (prev.metersPerPixel === updated.metersPerPixel) {
          return { ...prev, name: updated.name };
        }
        
        const newMpp = updated.metersPerPixel;
        const edges = prev.edges.map((edge) => {
          const fromNode = prev.nodes.find((n) => n.id === edge.fromNodeId);
          const toNode = prev.nodes.find((n) => n.id === edge.toNodeId);
          if (fromNode && toNode) {
            const distanceMeters = distanceBetween(fromNode.position, toNode.position) * newMpp;
            const newEdge = { ...edge, distanceMeters };
            if (newEdge.distanceMeters !== edge.distanceMeters) {
              syncEntity("edge", newEdge);
            }
            return newEdge;
          }
          return edge;
        });

        const rooms = prev.rooms.map((room) => {
          const areaMeters = polygonAreaInPixels(room.outline || []) * newMpp * newMpp;
          const newRoom = { ...room, sizeM2: Number(areaMeters.toFixed(2)) };
          if (newRoom.sizeM2 !== room.sizeM2) {
            syncEntity("room", newRoom);
          }
          return newRoom;
        });

        return { ...prev, name: updated.name, metersPerPixel: newMpp, edges, rooms };
      });
    }
  };

  // --- Portal connections (cross-floor edges) ---

  const createPortalLink = (
    fromPortalId: ID,
    targetFloorId: ID,
    toPortalId: ID,
  ) => {
    const alreadyLinked = map.edges.some(
      (edge) =>
        edge.kind === "portal" &&
        ((edge.fromNodeId === fromPortalId && edge.toNodeId === toPortalId) ||
          (edge.fromNodeId === toPortalId && edge.toNodeId === fromPortalId)),
    );
    if (alreadyLinked) {
      return;
    }

    const edge: MapEdge = {
      id: makeId("edge"),
      kind: "portal",
      floorId: map.floorId,
      floorIds: [map.floorId, targetFloorId],
      fromNodeId: fromPortalId,
      toNodeId: toPortalId,
      distanceMeters: DEFAULT_TRANSITION_METERS,
    };
    const tempId = edge.id;

    setMap((current) => ({
      ...current,
      edges: [...current.edges, edge],
    }));

    syncEdge(tempId, edge, (finalEdge) =>
      api.createEdge(map.floorId, finalEdge),
    );
  };

  const removePortalLink = (edgeId: ID) => {
    setMap((current) => ({
      ...current,
      edges: current.edges.filter((edge) => edge.id !== edgeId),
    }));
    syncDelete(edgeId, api.deleteEdge);
  };

  // Portals on a given floor (current floor from memory, others fetched fresh).
  const fetchFloorPortals = async (floorId: ID): Promise<PortalNode[]> => {
    const nodes =
      floorId === map.floorId
        ? map.nodes
        : (await api.fetchFloorMap(floorId)).nodes;
    return nodes.filter((node): node is PortalNode => node.kind === "portal");
  };

  const value: EditorContextType = {
    // State
    building,
    map,
    floors,
    activeTool,
    selection,
    isInspectorOpen,
    zoomLevel,
    edgeStartNodeId,
    draftPoints,
    canvasResetTrigger,
    isLoading,
    syncStatus,
    trackSave,

    // Setters
    setActiveTool,
    setSelection,
    setIsInspectorOpen,
    setZoomLevel,
    setEdgeStartNodeId,
    setDraftPoints,
    setMap,

    // Derived state
    nodeLookup,
    selectedNode,
    selectedEdge,
    selectedWall,
    selectedRoom,
    selectedSummary,

    // CRUD operations
    createNode,
    createEdge,
    createWall,
    createRoom,
    deleteSelection,
    updateSelectedNode,
    updateSelectedEdgeWidth,
    updateSelectedWall,
    updateSelectedRoom,
    setMapName,
    setMetersPerPixel,
    syncEntity,

    // Floor management
    loadFloor,
    createFloor,
    deleteFloor,
    updateFloor,

    // Portal connections
    createPortalLink,
    removePortalLink,
    fetchFloorPortals,

    // Utilities
    clearDraftState,
    triggerCanvasReset,
  };

  return (
    <EditorContext.Provider value={value}>{children}</EditorContext.Provider>
  );
};
