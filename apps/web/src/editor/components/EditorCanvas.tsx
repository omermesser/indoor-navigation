import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Circle, Layer, Line, Stage } from "react-konva";
import type { KonvaEventObject } from "konva/lib/Node";
import type { Stage as KonvaStage } from "konva/lib/Stage";
import type { ID, MapNode, Point } from "@indoor/map-types";
import { useEditorContext } from "../context/EditorContext";
import { EdgeItem } from "./EdgeItem";
import { GridLines } from "./GridLines";
import { NodeItem } from "./NodeItem";
import { RoomItem } from "./RoomItem";
import { WallItem } from "./WallItem";
import { useStageSize } from "../hooks/useStageSize";
import { toFlatPoints } from "../utils/geometry";
import { formatDistance } from "../constants/editor.constants";
import { distanceBetween } from "../utils/geometry";
import { snapPointToGridWithOffset } from "../utils/grid";

const NODE_TOOLS = ["point", "portal", "poi"] as const;
const isNodeTool = (tool: string): tool is (typeof NODE_TOOLS)[number] =>
  NODE_TOOLS.includes(tool as (typeof NODE_TOOLS)[number]);

export const EditorCanvas = () => {
  const editor = useEditorContext();
  const canSelectItems = editor.activeTool === "select";

  // Refs
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<KonvaStage | null>(null);

  // Pan & Zoom state
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState<Point>({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [isSpaceDown, setIsSpaceDown] = useState(false);
  const [isShiftDown, setIsShiftDown] = useState(false);

  // Drag tracking refs
  const panStartRef = useRef<Point | null>(null);
  const nodeDragStartRef = useRef<{
    nodePosition: Point;
    pointerPosition: Point;
  } | null>(null);
  const wallDragStartRef = useRef<{
    originalPoints: Point[];
    pointerPos: Point;
  } | null>(null);
  const roomDragStartRef = useRef<{
    originalPoints: Point[];
    pointerPos: Point;
  } | null>(null);

  const stageSize = useStageSize(containerRef);

  // Portal node ids that have at least one cross-floor connection (portal edge).
  const connectedPortalIds = useMemo(() => {
    const ids = new Set<ID>();
    for (const edge of editor.map.edges) {
      if (edge.kind === "portal") {
        ids.add(edge.fromNodeId);
        ids.add(edge.toNodeId);
      }
    }
    return ids;
  }, [editor.map.edges]);

  // Handle canvas reset trigger
  useEffect(() => {
    setScale(1); // eslint-disable-line react-hooks/set-state-in-effect
    setPosition({ x: 0, y: 0 });
  }, [editor.canvasResetTrigger]);

  useEffect(() => {
    editor.setZoomLevel(Math.round(scale * 100));
  }, [editor, scale]);

  // Space-bar pan: track keydown/up on the window so the canvas doesn't need
  // focus. When Space is held the cursor switches to "grab" and any left-drag
  // pans the canvas, matching the convention used in Figma / similar tools.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // Skip if the event originates from an input/textarea so typing spaces
      // inside form fields is unaffected.
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.code === "Space" && !e.repeat) {
        e.preventDefault();
        setIsSpaceDown(true);
      }
      if (e.key === "Shift") setIsShiftDown(true);
      // Delete / Backspace → delete selected entity
      if (
        (e.key === "Delete" || e.key === "Backspace") &&
        editor.selection.entity !== "none"
      ) {
        e.preventDefault();
        editor.deleteSelection();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        setIsSpaceDown(false);
        setIsPanning(false);
        panStartRef.current = null;
      }
      if (e.key === "Shift") setIsShiftDown(false);
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [editor]);

  // Coordinate transform utilities
  const pointerToWorld = useCallback((): Point | null => {
    const stage = stageRef.current;
    if (!stage) return null;
    const pointer = stage.getPointerPosition();
    if (!pointer) return null;
    const inverted = stage.getAbsoluteTransform().copy().invert();
    return inverted.point(pointer);
  }, []);

  const snapPointToEightDirections = useCallback(
    (anchor: Point, point: Point): Point => {
      const deltaX = point.x - anchor.x;
      const deltaY = point.y - anchor.y;
      const distance = Math.hypot(deltaX, deltaY);

      if (distance === 0) {
        return anchor;
      }

      const angle = Math.atan2(deltaY, deltaX);
      const snappedAngle = Math.round(angle / (Math.PI / 4)) * (Math.PI / 4);

      return {
        x: anchor.x + Math.cos(snappedAngle) * distance,
        y: anchor.y + Math.sin(snappedAngle) * distance,
      };
    },
    [],
  );

  const getShiftAdjustedPointer = useCallback(
    (anchor: Point, point: Point): Point =>
      snapPointToEightDirections(anchor, point),
    [snapPointToEightDirections],
  );

  // Stage interaction handlers
  const handleStagePointerDown = useCallback(
    (event: KonvaEventObject<MouseEvent>) => {
      const isStageTarget = event.target === event.target.getStage();
      const isMiddleClick = event.evt.button === 1;
      const isShiftPan =
        isStageTarget &&
        event.evt.button === 0 &&
        event.evt.shiftKey &&
        editor.activeTool === "select";
      // Space+left-drag pans regardless of tool
      const isSpacePan = isSpaceDown && event.evt.button === 0;

      if (isMiddleClick || isShiftPan || isSpacePan) {
        event.evt.preventDefault();
        setIsPanning(true);
        const pointer = stageRef.current?.getPointerPosition();
        if (pointer) panStartRef.current = pointer;
        return;
      }

      if (!isStageTarget) return;
      const worldPoint = pointerToWorld();
      if (!worldPoint) return;

      if (editor.activeTool === "select") {
        editor.setSelection({ entity: "none" });
        editor.setIsInspectorOpen(false);
        return;
      }

      if (isNodeTool(editor.activeTool)) {
        const nodePos = event.evt.ctrlKey
          ? snapPointToGridWithOffset(worldPoint, editor.map.metersPerPixel)
          : worldPoint;
        const node = editor.createNode(nodePos, editor.activeTool);
        if (node) editor.setSelection({ entity: "node", id: node.id });
        return;
      }

      if (editor.activeTool === "wall" || editor.activeTool === "room") {
        editor.setSelection({ entity: "none" });
        const previousPoint = editor.draftPoints[editor.draftPoints.length - 1];
        let pt = worldPoint;

        if (event.evt.shiftKey && previousPoint) {
          pt = snapPointToEightDirections(previousPoint, worldPoint);
        }

        if (event.evt.ctrlKey) {
          pt = snapPointToGridWithOffset(pt, editor.map.metersPerPixel);
        }

        editor.setDraftPoints([...editor.draftPoints, pt]);
        editor.setIsInspectorOpen(true);
      }
    },
    [editor, isSpaceDown, pointerToWorld, snapPointToEightDirections],
  );

  const handleStagePointerMove = useCallback(() => {
    if (!isPanning || !panStartRef.current) return;
    const currentPointer = stageRef.current?.getPointerPosition();
    if (!currentPointer) return;
    const deltaX = currentPointer.x - panStartRef.current.x;
    const deltaY = currentPointer.y - panStartRef.current.y;
    setPosition((p) => ({ x: p.x + deltaX, y: p.y + deltaY }));
    panStartRef.current = currentPointer;
  }, [isPanning]);

  const handleStagePointerUp = useCallback(() => {
    setIsPanning(false);
    panStartRef.current = null;
  }, []);

  const handleZoomByWheel = useCallback(
    (event: KonvaEventObject<WheelEvent>) => {
      event.evt.preventDefault();
      const stage = stageRef.current;
      if (!stage) return;
      const oldScale = stage.scaleX();
      const pointer = stage.getPointerPosition();
      if (!pointer) return;
      const zoomDirection = event.evt.deltaY > 0 ? -1 : 1;
      const scaleBy = 1.08;
      const nextScale =
        zoomDirection > 0 ? oldScale * scaleBy : oldScale / scaleBy;
      const boundedScale = Math.min(3.2, Math.max(0.35, nextScale));
      const mousePointTo = {
        x: (pointer.x - stage.x()) / oldScale,
        y: (pointer.y - stage.y()) / oldScale,
      };
      const nextPosition = {
        x: pointer.x - mousePointTo.x * boundedScale,
        y: pointer.y - mousePointTo.y * boundedScale,
      };
      setScale(boundedScale);
      setPosition(nextPosition);
    },
    [],
  );

  // Node drag handlers
  const handleNodeDragStart = useCallback(
    (event: KonvaEventObject<DragEvent>, nodeId: ID) => {
      if (editor.activeTool !== "select") return;
      event.cancelBubble = true;
      editor.setSelection({ entity: "node", id: nodeId });
      const node = editor.nodeLookup.get(nodeId);
      const pointer = pointerToWorld();
      if (node && pointer) {
        nodeDragStartRef.current = {
          nodePosition: node.position,
          pointerPosition: pointer,
        };
      }
    },
    [editor, pointerToWorld],
  );

  const handleNodeDragMove = useCallback(
    (event: KonvaEventObject<DragEvent>, nodeId: ID) => {
      if (editor.activeTool !== "select") return;
      event.cancelBubble = true;
      const pointer = pointerToWorld();
      const dragStart = nodeDragStartRef.current;
      let nextPosition = event.target.position();

      if (pointer && dragStart) {
        const adjustedPointer = event.evt.shiftKey
          ? getShiftAdjustedPointer(dragStart.pointerPosition, pointer)
          : pointer;

        nextPosition = {
          x:
            dragStart.nodePosition.x +
            (adjustedPointer.x - dragStart.pointerPosition.x),
          y:
            dragStart.nodePosition.y +
            (adjustedPointer.y - dragStart.pointerPosition.y),
        };

        if (event.evt.ctrlKey) {
          nextPosition = snapPointToGridWithOffset(
            nextPosition,
            editor.map.metersPerPixel,
          );
        }

        event.target.position(nextPosition);
      }

      editor.setMap((current) => {
        const nodes = current.nodes.map((n) =>
          n.id === nodeId ? { ...n, position: nextPosition } : n,
        );
        const nlookup = new Map(nodes.map((n) => [n.id, n]));
        const edges = current.edges.map((e) => {
          const from = nlookup.get(e.fromNodeId);
          const to = nlookup.get(e.toNodeId);
          if (!from || !to) return e;
          return {
            ...e,
            distanceMeters:
              distanceBetween(from.position, to.position) *
              current.metersPerPixel,
          };
        });
        return { ...current, nodes, edges };
      });
    },
    [editor, pointerToWorld, getShiftAdjustedPointer],
  );

  const handleNodeDragEnd = useCallback(
    (event: KonvaEventObject<DragEvent>, nodeId: ID) => {
      if (editor.activeTool !== "select") return;
      event.cancelBubble = true;
      const pointer = pointerToWorld();
      const dragStart = nodeDragStartRef.current;
      let finalPosition = event.target.position();

      if (pointer && dragStart) {
        const adjustedPointer = event.evt.shiftKey
          ? getShiftAdjustedPointer(dragStart.pointerPosition, pointer)
          : pointer;

        finalPosition = {
          x:
            dragStart.nodePosition.x +
            (adjustedPointer.x - dragStart.pointerPosition.x),
          y:
            dragStart.nodePosition.y +
            (adjustedPointer.y - dragStart.pointerPosition.y),
        };

        if (event.evt.ctrlKey) {
          finalPosition = snapPointToGridWithOffset(
            finalPosition,
            editor.map.metersPerPixel,
          );
        }
      }

      const nodes = editor.map.nodes.map((n) =>
        n.id === nodeId ? { ...n, position: finalPosition } : n,
      );
      const nlookup = new Map(nodes.map((n) => [n.id, n]));
      const edges = editor.map.edges.map((e) => {
        const from = nlookup.get(e.fromNodeId);
        const to = nlookup.get(e.toNodeId);
        if (!from || !to) return e;
        return {
          ...e,
          distanceMeters:
            distanceBetween(from.position, to.position) *
            editor.map.metersPerPixel,
        };
      });

      editor.setMap((current) => ({
        ...current,
        nodes,
        edges,
      }));
      nodeDragStartRef.current = null;

      const updatedNode = nodes.find((n) => n.id === nodeId);
      if (updatedNode) {
        editor.syncEntity("node", updatedNode, 0);
      }
    },
    [editor, pointerToWorld, getShiftAdjustedPointer],
  );

  // Wall drag handlers
  const handleWallDragStart = useCallback(
    (event: KonvaEventObject<DragEvent>, wallId: ID) => {
      if (editor.activeTool !== "select") return;
      event.cancelBubble = true;
      const wall = editor.map.walls.find((w) => w.id === wallId);
      const pointer = pointerToWorld();
      if (wall && pointer) {
        wallDragStartRef.current = {
          originalPoints: [...wall.points],
          pointerPos: pointer,
        };
      }
      editor.setSelection({ entity: "wall", id: wallId });
    },
    [editor, pointerToWorld],
  );

  const handleWallDragMove = useCallback(
    (event: KonvaEventObject<DragEvent>, wallId: ID) => {
      const dragStart = wallDragStartRef.current;
      if (editor.activeTool !== "select" || !dragStart) return;
      event.cancelBubble = true;
      event.target.position({ x: 0, y: 0 });
      const currentPointer = pointerToWorld();
      if (!currentPointer) return;
      const adjustedPointer = event.evt.shiftKey
        ? getShiftAdjustedPointer(dragStart.pointerPos, currentPointer)
        : currentPointer;
      const rawDelta = {
        x: adjustedPointer.x - dragStart.pointerPos.x,
        y: adjustedPointer.y - dragStart.pointerPos.y,
      };
      const originalPoints = dragStart.originalPoints;

      let delta = rawDelta;
      if (event.evt.ctrlKey) {
        // Snap the top-left corner (min-x, min-y) of the wall to the grid.
        const minX = Math.min(...originalPoints.map((p) => p.x));
        const minY = Math.min(...originalPoints.map((p) => p.y));
        const snapped = snapPointToGridWithOffset(
          { x: minX + rawDelta.x, y: minY + rawDelta.y },
          editor.map.metersPerPixel,
        );
        delta = { x: snapped.x - minX, y: snapped.y - minY };
      }

      editor.setMap((current) => ({
        ...current,
        walls: current.walls.map((w) =>
          w.id === wallId
            ? {
                ...w,
                points: originalPoints.map((p) => ({
                  x: p.x + delta.x,
                  y: p.y + delta.y,
                })),
              }
            : w,
        ),
      }));
    },
    [editor, pointerToWorld, getShiftAdjustedPointer],
  );

  const handleWallDragEnd = useCallback(
    (event: KonvaEventObject<DragEvent>, wallId: ID) => {
      const dragStart = wallDragStartRef.current;
      if (editor.activeTool !== "select" || !dragStart) return;
      event.cancelBubble = true;
      event.target.position({ x: 0, y: 0 });
      const currentPointer = pointerToWorld();
      if (currentPointer) {
        const adjustedPointer = event.evt.shiftKey
          ? getShiftAdjustedPointer(dragStart.pointerPos, currentPointer)
          : currentPointer;
        const rawDelta = {
          x: adjustedPointer.x - dragStart.pointerPos.x,
          y: adjustedPointer.y - dragStart.pointerPos.y,
        };
        const originalPoints = dragStart.originalPoints;

        let delta = rawDelta;
        if (event.evt.ctrlKey) {
          const minX = Math.min(...originalPoints.map((p) => p.x));
          const minY = Math.min(...originalPoints.map((p) => p.y));
          const snapped = snapPointToGridWithOffset(
            { x: minX + rawDelta.x, y: minY + rawDelta.y },
            editor.map.metersPerPixel,
          );
          delta = { x: snapped.x - minX, y: snapped.y - minY };
        }

        const updatedPoints = originalPoints.map((p) => ({
          x: p.x + delta.x,
          y: p.y + delta.y,
        }));

        editor.setMap((current) => ({
          ...current,
          walls: current.walls.map((w) =>
            w.id === wallId ? { ...w, points: updatedPoints } : w,
          ),
        }));

        const wallToUpdate = editor.map.walls.find((w) => w.id === wallId);
        if (wallToUpdate) {
          editor.syncEntity("wall", { ...wallToUpdate, points: updatedPoints }, 0);
        }
      }
      wallDragStartRef.current = null;
    },
    [editor, pointerToWorld, getShiftAdjustedPointer],
  );

  // Room drag handlers
  const handleRoomDragStart = useCallback(
    (event: KonvaEventObject<DragEvent>, roomId: ID) => {
      if (editor.activeTool !== "select") return;
      event.cancelBubble = true;
      const room = editor.map.rooms.find((r) => r.id === roomId);
      const pointer = pointerToWorld();
      if (room && room.outline && pointer) {
        roomDragStartRef.current = {
          originalPoints: [...room.outline],
          pointerPos: pointer,
        };
      }
      editor.setSelection({ entity: "room", id: roomId });
    },
    [editor, pointerToWorld],
  );

  const handleRoomDragMove = useCallback(
    (event: KonvaEventObject<DragEvent>, roomId: ID) => {
      const dragStart = roomDragStartRef.current;
      if (editor.activeTool !== "select" || !dragStart) return;
      event.cancelBubble = true;
      event.target.position({ x: 0, y: 0 });
      const currentPointer = pointerToWorld();
      if (!currentPointer) return;
      const adjustedPointer = event.evt.shiftKey
        ? getShiftAdjustedPointer(dragStart.pointerPos, currentPointer)
        : currentPointer;
      const rawDelta = {
        x: adjustedPointer.x - dragStart.pointerPos.x,
        y: adjustedPointer.y - dragStart.pointerPos.y,
      };
      const originalPoints = dragStart.originalPoints;

      let delta = rawDelta;
      if (event.evt.ctrlKey) {
        // Snap the top-left corner (min-x, min-y) of the room to the grid.
        const minX = Math.min(...originalPoints.map((p) => p.x));
        const minY = Math.min(...originalPoints.map((p) => p.y));
        const snapped = snapPointToGridWithOffset(
          { x: minX + rawDelta.x, y: minY + rawDelta.y },
          editor.map.metersPerPixel,
        );
        delta = { x: snapped.x - minX, y: snapped.y - minY };
      }

      editor.setMap((current) => ({
        ...current,
        rooms: current.rooms.map((r) =>
          r.id === roomId
            ? {
                ...r,
                outline: originalPoints.map((p) => ({
                  x: p.x + delta.x,
                  y: p.y + delta.y,
                })),
              }
            : r,
        ),
      }));
    },
    [editor, pointerToWorld, getShiftAdjustedPointer],
  );

  const handleRoomDragEnd = useCallback(
    (event: KonvaEventObject<DragEvent>, roomId: ID) => {
      const dragStart = roomDragStartRef.current;
      if (editor.activeTool !== "select" || !dragStart) return;
      event.cancelBubble = true;
      event.target.position({ x: 0, y: 0 });
      const currentPointer = pointerToWorld();
      if (currentPointer) {
        const adjustedPointer = event.evt.shiftKey
          ? getShiftAdjustedPointer(dragStart.pointerPos, currentPointer)
          : currentPointer;
        const rawDelta = {
          x: adjustedPointer.x - dragStart.pointerPos.x,
          y: adjustedPointer.y - dragStart.pointerPos.y,
        };
        const originalPoints = dragStart.originalPoints;

        let delta = rawDelta;
        if (event.evt.ctrlKey) {
          const minX = Math.min(...originalPoints.map((p) => p.x));
          const minY = Math.min(...originalPoints.map((p) => p.y));
          const snapped = snapPointToGridWithOffset(
            { x: minX + rawDelta.x, y: minY + rawDelta.y },
            editor.map.metersPerPixel,
          );
          delta = { x: snapped.x - minX, y: snapped.y - minY };
        }

        const updatedOutline = originalPoints.map((p) => ({
          x: p.x + delta.x,
          y: p.y + delta.y,
        }));

        editor.setMap((current) => ({
          ...current,
          rooms: current.rooms.map((r) =>
            r.id === roomId ? { ...r, outline: updatedOutline } : r,
          ),
        }));

        const roomToUpdate = editor.map.rooms.find((r) => r.id === roomId);
        if (roomToUpdate) {
          editor.syncEntity("room", { ...roomToUpdate, outline: updatedOutline }, 0);
        }
      }
      roomDragStartRef.current = null;
    },
    [editor, pointerToWorld, getShiftAdjustedPointer],
  );

  const handleNodeClick = (node: MapNode) => {
    if (editor.activeTool === "edge") {
      if (!editor.edgeStartNodeId) {
        editor.setEdgeStartNodeId(node.id);
        return;
      }
      if (editor.edgeStartNodeId === node.id) return;
      // Guard: skip if an edge already exists in either direction (#2).
      const alreadyConnected = editor.map.edges.some(
        (e) =>
          (e.fromNodeId === editor.edgeStartNodeId && e.toNodeId === node.id) ||
          (e.fromNodeId === node.id && e.toNodeId === editor.edgeStartNodeId),
      );
      if (!alreadyConnected) {
        const createdEdge = editor.createEdge(editor.edgeStartNodeId, node.id);
        if (createdEdge) {
          editor.setSelection({ entity: "edge", id: createdEdge.id });
        }
      }
      editor.setEdgeStartNodeId(null);
      return;
    }

    if (editor.activeTool === "select") {
      editor.setSelection({ entity: "node", id: node.id });
    }
  };

  return (
    <main className="flex-1 min-w-0 min-h-0">
      <div
        ref={containerRef}
        className="h-full w-full overflow-hidden bg-white"
        style={{ cursor: (isSpaceDown || (isShiftDown && editor.activeTool === "select")) ? (isPanning ? "grabbing" : "grab") : undefined }}
      >
        <Stage
          width={stageSize.width}
          height={stageSize.height}
          ref={stageRef}
          scaleX={scale}
          scaleY={scale}
          x={position.x}
          y={position.y}
          draggable={false}
          onPointerDown={handleStagePointerDown}
          onPointerMove={handleStagePointerMove}
          onPointerUp={handleStagePointerUp}
          onWheel={handleZoomByWheel}
        >
          <Layer listening={false}>
            <GridLines
              stageWidth={stageSize.width}
              stageHeight={stageSize.height}
              scale={scale}
              position={position}
              metersPerPixel={editor.map.metersPerPixel}
            />
          </Layer>

          <Layer>
            {editor.map.rooms.map((room) => {
              const isSelected =
                editor.selection.entity === "room" &&
                editor.selection.id === room.id;
              // Rooms pass through clicks when any placement tool is active
              // so nodes/walls/rooms can be created on top of them (#1).
              const roomListening = editor.activeTool === "select";
              return (
                <RoomItem
                  key={room.id}
                  room={room}
                  isSelected={isSelected}
                  listening={roomListening}
                  draggable={editor.activeTool === "select"}
                  onDragStart={(event) => handleRoomDragStart(event, room.id)}
                  onDragMove={(event) => handleRoomDragMove(event, room.id)}
                  onDragEnd={(event) => handleRoomDragEnd(event, room.id)}
                  onSelect={() => {
                    if (canSelectItems) {
                      editor.setSelection({ entity: "room", id: room.id });
                    }
                  }}
                />
              );
            })}

            {editor.map.walls.map((wall) => {
              const isSelected =
                editor.selection.entity === "wall" &&
                editor.selection.id === wall.id;
              // Walls pass through clicks when any placement tool is active
              // so nodes/POIs can be placed on top of them.
              const wallListening = editor.activeTool === "select";
              return (
                <WallItem
                  key={wall.id}
                  wall={wall}
                  isSelected={isSelected}
                  listening={wallListening}
                  draggable={editor.activeTool === "select"}
                  onDragStart={(event) => handleWallDragStart(event, wall.id)}
                  onDragMove={(event) => handleWallDragMove(event, wall.id)}
                  onDragEnd={(event) => handleWallDragEnd(event, wall.id)}
                  onSelect={() => {
                    if (canSelectItems) {
                      editor.setSelection({ entity: "wall", id: wall.id });
                    }
                  }}
                />
              );
            })}

            {editor.map.edges.map((edge) => {
              const from = editor.nodeLookup.get(edge.fromNodeId);
              const to = editor.nodeLookup.get(edge.toNodeId);
              if (!from || !to) {
                return null;
              }

              const isSelected =
                editor.selection.entity === "edge" &&
                editor.selection.id === edge.id;

              return (
                <EdgeItem
                  key={edge.id}
                  edge={edge}
                  from={from}
                  to={to}
                  isSelected={isSelected}
                  label={formatDistance(edge.distanceMeters)}
                  onSelect={() => {
                    if (canSelectItems) {
                      editor.setSelection({ entity: "edge", id: edge.id });
                    }
                  }}
                />
              );
            })}

            {editor.map.nodes.map((node) => {
              const isSelected =
                editor.selection.entity === "node" &&
                editor.selection.id === node.id;
              const isEdgeStart = editor.edgeStartNodeId === node.id;
              const isDisconnectedPortal =
                node.kind === "portal" && !connectedPortalIds.has(node.id);
              return (
                <NodeItem
                  key={node.id}
                  node={node}
                  isSelected={isSelected}
                  isEdgeStart={isEdgeStart}
                  isDisconnectedPortal={isDisconnectedPortal}
                  draggable={editor.activeTool === "select"}
                  onDragStart={(event) => handleNodeDragStart(event, node.id)}
                  onDragMove={(event) => handleNodeDragMove(event, node.id)}
                  onDragEnd={(event) => handleNodeDragEnd(event, node.id)}
                  onClick={() => handleNodeClick(node)}
                />
              );
            })}

            {editor.draftPoints.length > 0 && (
              <>
                <Line
                  points={toFlatPoints(editor.draftPoints)}
                  stroke={editor.activeTool === "room" ? "#2563eb" : "#dc2626"}
                  strokeWidth={2}
                  dash={[9, 6]}
                  lineCap="round"
                  lineJoin="round"
                  listening={false}
                  closed={
                    editor.activeTool === "room" &&
                    editor.draftPoints.length >= 1
                  }
                />
                {editor.draftPoints.map((point, idx) => (
                  <Circle
                    key={`draft-point-${idx}`}
                    x={point.x}
                    y={point.y}
                    radius={5}
                    fill={editor.activeTool === "room" ? "#2563eb" : "#dc2626"}
                    stroke="#ffffff"
                    strokeWidth={1}
                    listening={false}
                  />
                ))}
              </>
            )}
          </Layer>
        </Stage>
      </div>
    </main>
  );
};
