import { createContext, useContext } from "react";
import type {
  Building,
  Floor,
  FloorMap,
  ID,
  MapEdge,
  MapNode,
  PortalNode,
  Point,
  Room,
  Wall,
} from "@indoor/map-types";
import type { Selection, Tool } from "../types";
import type { EntityType, SyncStatus } from "../hooks/useMapSync";
import type { AddableNodeKind } from "./editor-context.utils";
import type { FloorInput } from "./EditorProvider";

export type { EntityType, SyncStatus };

export type EditorContextType = {
  // State
  building: Building;
  map: FloorMap;
  floors: Floor[];
  activeTool: Tool;
  selection: Selection;
  isInspectorOpen: boolean;
  zoomLevel: number;
  edgeStartNodeId: ID | null;
  draftPoints: Point[];
  canvasResetTrigger: number;
  isLoading: boolean;
  syncStatus: SyncStatus;
  trackSave: <T>(promise: Promise<T>) => Promise<T>;

  // Setters
  setActiveTool: (tool: Tool) => void;
  setSelection: (selection: Selection) => void;
  setIsInspectorOpen: (open: boolean) => void;
  setZoomLevel: (zoom: number) => void;
  setEdgeStartNodeId: (id: ID | null) => void;
  setDraftPoints: (points: Point[]) => void;
  setMap: (updateFn: (current: FloorMap) => FloorMap) => void;

  // Derived state
  nodeLookup: Map<ID, MapNode>;
  selectedNode: MapNode | null;
  selectedEdge: MapEdge | null;
  selectedWall: Wall | null;
  selectedRoom: Room | null;
  selectedSummary: string;

  // CRUD operations
  createNode: (position: Point, kind: AddableNodeKind) => MapNode;
  createEdge: (fromNodeId: ID, toNodeId: ID) => MapEdge | null;
  createWall: (points: Point[]) => Wall | null;
  createRoom: (points: Point[]) => Room | null;
  deleteSelection: () => void;
  updateSelectedNode: (updater: (node: MapNode) => MapNode) => void;
  updateSelectedEdgeWidth: (width: number) => void;
  updateSelectedWall: (updater: (wall: Wall) => Wall) => void;
  updateSelectedRoom: (updater: (room: Room) => Room) => void;
  setMapName: (name: string) => void;
  setMetersPerPixel: (value: number) => void;
  syncEntity: (
    type: EntityType,
    entity: MapNode | MapEdge | Wall | Room,
    debounceMs?: number,
  ) => void;

  // Floor management
  loadFloor: (floorId: ID) => void;
  createFloor: (input: FloorInput) => Promise<void>;
  deleteFloor: (floorId: ID) => Promise<void>;
  updateFloor: (floorId: ID, patch: Partial<FloorInput>) => Promise<void>;

  // Portal connections
  createPortalLink: (
    fromPortalId: ID,
    targetFloorId: ID,
    toPortalId: ID,
  ) => void;
  removePortalLink: (edgeId: ID) => void;
  fetchFloorPortals: (floorId: ID) => Promise<PortalNode[]>;

  // Utilities
  clearDraftState: () => void;
  triggerCanvasReset: () => void;
};

export const EditorContext = createContext<EditorContextType | null>(null);

export const useEditorContext = (): EditorContextType => {
  const context = useContext(EditorContext);
  if (!context) {
    throw new Error("useEditorContext must be used within EditorProvider");
  }
  return context;
};
