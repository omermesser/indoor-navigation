import {
  createContext,
  useMemo,
  useContext,
  useState,
  type ReactNode,
} from "react";
import type {
  FloorMap,
  ID,
  MapEdge,
  MapNode,
  Point,
  Room,
  Wall,
} from "@indoor/map-types";
import type { GridVisibility, Selection, Tool } from "../types";
import { INITIAL_FLOOR_MAP, makeId } from "../constants/editor.constants";
import { distanceBetween, polygonAreaInPixels } from "../utils/geometry";

export type EditorContextType = {
  // State
  map: FloorMap;
  activeTool: Tool;
  selection: Selection;
  edgeStartNodeId: ID | null;
  draftPoints: Point[];
  gridVisibility: GridVisibility;
  canvasResetTrigger: number;

  // Setters
  setActiveTool: (tool: Tool) => void;
  setSelection: (selection: Selection) => void;
  setEdgeStartNodeId: (id: ID | null) => void;
  setDraftPoints: (points: Point[]) => void;
  setGridVisibility: (visibility: GridVisibility) => void;
  setMap: (updateFn: (current: FloorMap) => FloorMap) => void;

  // Derived state
  nodeLookup: Map<ID, MapNode>;
  selectedNode: MapNode | null;
  selectedEdge: MapEdge | null;
  selectedWall: Wall | null;
  selectedRoom: Room | null;
  selectedSummary: string;

  // CRUD operations
  createNode: (
    position: Point,
    kind?: "intersection" | "room" | "portal" | "poi",
  ) => MapNode;
  createEdge: (fromNodeId: ID, toNodeId: ID) => MapEdge | null;
  createWall: (points: Point[]) => Wall | null;
  createRoom: (points: Point[]) => Room | null;
  deleteSelection: () => void;
  updateSelectedNode: (patch: Partial<MapNode>) => void;
  updateSelectedEdgeWidth: (width: number) => void;
  setMapName: (name: string) => void;
  setMetersPerPixel: (value: number) => void;

  // Utilities
  clearDraftState: () => void;
  triggerCanvasReset: () => void;
};

const EditorContext = createContext<EditorContextType | null>(null);

export const EditorProvider = ({ children }: { children: ReactNode }) => {
  const [map, setMapState] = useState<FloorMap>(INITIAL_FLOOR_MAP);

  const setMap = (updateFn: (current: FloorMap) => FloorMap) => {
    setMapState((current) => updateFn(current));
  };

  const [activeTool, setActiveTool] = useState<Tool>("select");
  const [selection, setSelection] = useState<Selection>({ entity: "none" });
  const [edgeStartNodeId, setEdgeStartNodeId] = useState<ID | null>(null);
  const [draftPoints, setDraftPoints] = useState<Point[]>([]);
  const [gridVisibility, setGridVisibility] = useState<GridVisibility>("dark");
  const [canvasResetTrigger, setCanvasResetTrigger] = useState(0);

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

  const selectedSummary =
    selectedNode?.label ??
    selectedRoom?.name ??
    selectedWall?.id ??
    selectedEdge?.id ??
    "None";

  // CRUD operations
  const createNode = (
    position: Point,
    kind: "intersection" | "room" | "portal" | "poi" = "intersection",
  ) => {
    const node: MapNode = {
      id: makeId("node"),
      floorId: map.floorId,
      kind,
      position,
      label: `Node ${map.nodes.length + 1}`,
    };

    setMap((current) => ({
      ...current,
      nodes: [...current.nodes, node],
      updatedAt: new Date().toISOString(),
    }));

    return node;
  };

  const createEdge = (fromNodeId: ID, toNodeId: ID) => {
    const fromNode = nodeLookup.get(fromNodeId);
    const toNode = nodeLookup.get(toNodeId);

    if (!fromNode || !toNode) {
      return null;
    }

    const distanceMeters =
      distanceBetween(fromNode.position, toNode.position) * map.metersPerPixel;

    const edge: MapEdge = {
      id: makeId("edge"),
      kind: "walk",
      floorId: map.floorId,
      fromNodeId,
      toNodeId,
      distanceMeters,
      geometry: { tension: 0, strokeWidth: 3 },
    };

    setMap((current) => ({
      ...current,
      edges: [...current.edges, edge],
      updatedAt: new Date().toISOString(),
    }));

    return edge;
  };

  const createWall = (points: Point[]) => {
    if (points.length < 2) {
      return null;
    }

    const wall: Wall = {
      id: makeId("wall"),
      floorId: map.floorId,
      points,
      isBlocking: true,
    };

    setMap((current) => ({
      ...current,
      walls: [...current.walls, wall],
      updatedAt: new Date().toISOString(),
    }));

    return wall;
  };

  const createRoom = (points: Point[]) => {
    if (points.length < 3) {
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

    setMap((current) => ({
      ...current,
      rooms: [...current.rooms, room],
      updatedAt: new Date().toISOString(),
    }));

    return room;
  };

  const deleteSelection = () => {
    if (selection.entity === "none") {
      return;
    }

    setMap((current) => {
      if (selection.entity === "node") {
        return {
          ...current,
          nodes: current.nodes.filter((node) => node.id !== selection.id),
          edges: current.edges.filter(
            (edge) =>
              edge.fromNodeId !== selection.id &&
              edge.toNodeId !== selection.id,
          ),
          pois: current.pois.filter((poi) => poi.nodeId !== selection.id),
          qrAnchors: current.qrAnchors.filter(
            (anchor) => anchor.nodeId !== selection.id,
          ),
          updatedAt: new Date().toISOString(),
        };
      }

      if (selection.entity === "edge") {
        return {
          ...current,
          edges: current.edges.filter((edge) => edge.id !== selection.id),
          updatedAt: new Date().toISOString(),
        };
      }

      if (selection.entity === "wall") {
        return {
          ...current,
          walls: current.walls.filter((wall) => wall.id !== selection.id),
          updatedAt: new Date().toISOString(),
        };
      }

      return {
        ...current,
        rooms: current.rooms.filter((room) => room.id !== selection.id),
        updatedAt: new Date().toISOString(),
      };
    });

    setSelection({ entity: "none" });
  };

  const updateSelectedNode = (patch: Partial<MapNode>) => {
    if (!selectedNode) {
      return;
    }
    setMap((current) => ({
      ...current,
      nodes: current.nodes.map((node) =>
        node.id === selectedNode.id
          ? {
              ...node,
              ...patch,
            }
          : node,
      ),
      updatedAt: new Date().toISOString(),
    }));
  };

  const updateSelectedEdgeWidth = (width: number) => {
    if (!selectedEdge) {
      return;
    }

    setMap((current) => ({
      ...current,
      edges: current.edges.map((edge) =>
        edge.id === selectedEdge.id
          ? {
              ...edge,
              geometry: {
                ...edge.geometry,
                strokeWidth: Number.isFinite(width)
                  ? Math.max(1, Math.round(width))
                  : (edge.geometry?.strokeWidth ?? 3),
              },
            }
          : edge,
      ),
      updatedAt: new Date().toISOString(),
    }));
  };

  const setMapName = (name: string) => {
    setMap((current) => ({
      ...current,
      name,
      updatedAt: new Date().toISOString(),
    }));
  };

  const setMetersPerPixel = (value: number) => {
    setMap((current) => ({
      ...current,
      metersPerPixel:
        Number.isFinite(value) && value > 0 ? value : current.metersPerPixel,
      updatedAt: new Date().toISOString(),
    }));
  };

  const clearDraftState = () => {
    setDraftPoints([]);
    setEdgeStartNodeId(null);
  };

  const triggerCanvasReset = () => {
    setCanvasResetTrigger((prev) => prev + 1);
  };

  const value: EditorContextType = {
    // State
    map,
    activeTool,
    selection,
    edgeStartNodeId,
    draftPoints,
    gridVisibility,
    canvasResetTrigger,

    // Setters
    setActiveTool,
    setSelection,
    setEdgeStartNodeId,
    setDraftPoints,
    setGridVisibility,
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
    setMapName,
    setMetersPerPixel,

    // Utilities
    clearDraftState,
    triggerCanvasReset,
  };

  return (
    <EditorContext.Provider value={value}>{children}</EditorContext.Provider>
  );
};

export const useEditorContext = (): EditorContextType => {
  const context = useContext(EditorContext);
  if (!context) {
    throw new Error("useEditorContext must be used within EditorProvider");
  }
  return context;
};
