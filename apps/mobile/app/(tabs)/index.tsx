import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import {
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  runOnJS,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Redirect, useRouter, useLocalSearchParams } from "expo-router";

import SkiaMapCanvas from "@/src/components/map/skia-map-canvas";
import { StaleDataBadge } from "@/src/components/StaleDataBadge";
import { useMapBootstrap } from "@/src/hooks/use-map-bootstrap";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { HamburgerMenu } from "@/src/components/HamburgerMenu";
import { useSelectedPlace } from "@/src/context/selected-place-context";
import { useSelectedBuilding } from "@/src/context/selected-building-context";
import { removeRecentBuilding } from "@/src/hooks/use-recent-buildings";
import { deleteCachedBuilding } from "@/src/hooks/use-map-bootstrap";
import { usePreferences } from "@/src/hooks/use-preferences";
import { findRoute, computeInstructions } from "@indoor/algorithms";
import type { RouteInstruction } from "@indoor/algorithms";
import type { FloorMap } from "@indoor/map-types";
import InstructionBanner from "@/src/components/navigation/instruction-banner";

const FIT_PADDING = 18;
// Comfort band for the initial fit, and the hard zoom limits, in screen px per
// real-world meter (converted to a scale via metersPerPixel).
const COMFORT_MIN_PX_PER_M = 14;
const COMFORT_MAX_PX_PER_M = 55;
const SCALE_MIN_PX_PER_M = 6;
const SCALE_MAX_PX_PER_M = 160;
const ZOOM_BUTTON_FACTOR = 1.3;

type Pt = { x: number; y: number };
// Source(floor-px) → screen transform: screen = R(angle)·(scale·p) + {tx,ty}.
type MapView = { scale: number; angle: number; tx: number; ty: number };

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function floorBounds(
  map: FloorMap | null,
): { minX: number; minY: number; maxX: number; maxY: number } | null {
  if (!map) return null;
  const pts: Pt[] = [];
  for (const n of map.nodes) pts.push(n.position);
  for (const r of map.rooms)
    if (r.outline) for (const p of r.outline) pts.push(p);
  for (const w of map.walls) for (const p of w.points) pts.push(p);
  if (pts.length === 0) return null;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of pts) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  return { minX, minY, maxX, maxY };
}

function clampScale(scale: number, mpp: number): number {
  return clamp(scale, SCALE_MIN_PX_PER_M * mpp, SCALE_MAX_PX_PER_M * mpp);
}

// Keep the floor's center within the viewport so the map can't be lost.
function clampTranslate(
  view: MapView,
  map: FloorMap | null,
  canvasW: number,
  canvasH: number,
): MapView {
  const b = floorBounds(map);
  if (!b) return view;
  const cx = (b.minX + b.maxX) / 2;
  const cy = (b.minY + b.maxY) / 2;
  const cos = Math.cos(view.angle);
  const sin = Math.sin(view.angle);
  const sx = view.scale * (cos * cx - sin * cy) + view.tx;
  const sy = view.scale * (sin * cx + cos * cy) + view.ty;
  return {
    ...view,
    tx: view.tx + (clamp(sx, 0, canvasW) - sx),
    ty: view.ty + (clamp(sy, 0, canvasH) - sy),
  };
}

// Fit the whole floor to the viewport, clamped to a comfortable real-world scale.
function computeInitialView(
  map: FloorMap,
  canvasW: number,
  canvasH: number,
): MapView {
  const b = floorBounds(map);
  if (!b || canvasW <= 0 || canvasH <= 0) {
    return { scale: 1, angle: 0, tx: 0, ty: 0 };
  }
  const wSrc = Math.max(b.maxX - b.minX, 1);
  const hSrc = Math.max(b.maxY - b.minY, 1);
  const fit = Math.min(
    (canvasW - 2 * FIT_PADDING) / wSrc,
    (canvasH - 2 * FIT_PADDING) / hSrc,
  );
  const mpp = map.metersPerPixel || 1;
  const scale = clamp(
    fit,
    COMFORT_MIN_PX_PER_M * mpp,
    COMFORT_MAX_PX_PER_M * mpp,
  );
  const cx = (b.minX + b.maxX) / 2;
  const cy = (b.minY + b.maxY) / 2;
  return {
    scale,
    angle: 0,
    tx: canvasW / 2 - scale * cx,
    ty: canvasH / 2 - scale * cy,
  };
}

// Source-space point to center the view on for a selected place.
function placeSourcePoint(
  place: { kind: "room" | "poi" | "qr"; id: string; nodeId?: string },
  map: FloorMap,
): Pt | null {
  if ((place.kind === "poi" || place.kind === "qr") && place.nodeId) {
    const n = map.nodes.find((nn) => nn.id === place.nodeId);
    return n ? n.position : null;
  }
  if (place.kind === "room") {
    const r = map.rooms.find((rr) => rr.id === place.id);
    if (r?.outline && r.outline.length > 0) {
      const xs = r.outline.map((p) => p.x);
      const ys = r.outline.map((p) => p.y);
      return {
        x: (Math.min(...xs) + Math.max(...xs)) / 2,
        y: (Math.min(...ys) + Math.max(...ys)) / 2,
      };
    }
  }
  return null;
}

export default function HomeScreen() {
  const router = useRouter();

  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const {
    status,
    errorMessage,
    building,
    floorMap,
    floors,
    floor,
    graph,
    loadSettled,
    usingCachedData,
    hasMissingFloors,
    mapNotFound,
    reload,
    selectFloor,
  } = useMapBootstrap();

  const [dismissedNotFound, setDismissedNotFound] = useState(false);

  const {
    place,
    setPlace,
    start,
    setStart,
    isSelectingStart,
    setIsSelectingStart,
  } = useSelectedPlace();
  const {
    selectedBuildingId,
    setSelectedBuildingId,
    hydrated: buildingHydrated,
  } = useSelectedBuilding();

  useEffect(() => {
    setDismissedNotFound(false);
  }, [selectedBuildingId]);
  const { prefs } = usePreferences();
  const [showRoute, setShowRoute] = useState(true);
  const [pinPlace, setPinPlace] = useState<{
    id: string;
    kind: "room" | "poi";
    nodeId?: string;
  } | null>(null);
  const [baseScale, setBaseScale] = useState(1);
  const [navPanelOpen, setNavPanelOpen] = useState(false);
  const [floorPickerExpanded, setFloorPickerExpanded] = useState(false);
  const floorListAnim = useRef(new Animated.Value(0)).current;
  const floorAutoCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const pendingCenterRef = useRef<{ x: number; y: number } | null>(null);
  const prevStartRef = useRef(start);
  const prevPlaceRef = useRef(place);
  const ignoreNextCenter = useRef(false);

  // Transform shared values (read/written on the UI thread by gestures).
  const scale = useSharedValue(1);
  const angle = useSharedValue(0);
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  // Per-gesture deltas + worklet context (kept as shared values so worklets can read them).
  const prevScale = useSharedValue(1);
  const prevRot = useSharedValue(0);
  const prevPanX = useSharedValue(0);
  const prevPanY = useSharedValue(0);
  const mppSV = useSharedValue(1);
  const canvasWSV = useSharedValue(0);
  const canvasHSV = useSharedValue(0);
  const floorCx = useSharedValue(0);
  const floorCy = useSharedValue(0);

  const canvasWidth = useMemo(() => {
    return Math.max(300, Math.round(width * 0.9));
  }, [width]);

  const canvasHeight = useMemo(() => {
    const availableHeight = Math.max(height - insets.top - insets.bottom, 300);
    return Math.round(availableHeight * 0.82);
  }, [height, insets.bottom, insets.top]);

  // Sync worklet context (canvas size, scale, floor center) from React state.
  useEffect(() => {
    canvasWSV.value = canvasWidth;
    canvasHSV.value = canvasHeight;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canvasWidth, canvasHeight]);
  useEffect(() => {
    mppSV.value = floorMap?.metersPerPixel ?? 1;
    const b = floorBounds(floorMap);
    if (b) {
      floorCx.value = (b.minX + b.maxX) / 2;
      floorCy.value = (b.minY + b.maxY) / 2;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [floorMap]);

  // Fit the floor to the viewport (comfort-clamped) on floor / size change.
  // If a pending center point exists (set by centerOnUserLocation), center on it instead.
  useEffect(() => {
    if (!floorMap || canvasWidth <= 0 || canvasHeight <= 0) return;
    const initial = computeInitialView(floorMap, canvasWidth, canvasHeight);
    setBaseScale(initial.scale);
    const pt = pendingCenterRef.current;
    if (pt) {
      pendingCenterRef.current = null;
      const mpp = floorMap.metersPerPixel ?? 1;
      const currentScale = scale.value > 0 ? scale.value : initial.scale * 2.5;
      const targetScale = clampScale(currentScale, mpp);
      const clamped = clampTranslate(
        {
          scale: targetScale,
          angle: 0,
          tx: canvasWidth / 2 - targetScale * pt.x,
          ty: canvasHeight / 2 - targetScale * pt.y,
        },
        floorMap,
        canvasWidth,
        canvasHeight,
      );
      scale.value = clamped.scale;
      angle.value = clamped.angle;
      tx.value = clamped.tx;
      ty.value = clamped.ty;
    } else {
      scale.value = initial.scale;
      angle.value = initial.angle;
      tx.value = initial.tx;
      ty.value = initial.ty;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [floorMap, canvasWidth, canvasHeight]);

  // --- JS helpers for buttons / programmatic moves (set shared values directly) ---
  const applyView = (v: MapView) => {
    const mpp = floorMap?.metersPerPixel ?? 1;
    const clamped = clampTranslate(
      { ...v, scale: clampScale(v.scale, mpp) },
      floorMap,
      canvasWidth,
      canvasHeight,
    );
    scale.value = clamped.scale;
    angle.value = clamped.angle;
    tx.value = clamped.tx;
    ty.value = clamped.ty;
  };

  const zoomByButton = (factor: number) => {
    const mpp = floorMap?.metersPerPixel ?? 1;
    const s = scale.value;
    const target = clampScale(s * factor, mpp);
    const k = s > 0 ? target / s : 1;
    applyView({
      scale: target,
      angle: angle.value,
      tx: k * tx.value + (1 - k) * (canvasWidth / 2),
      ty: k * ty.value + (1 - k) * (canvasHeight / 2),
    });
  };

  const centerOn = (p: Pt) => {
    const s = scale.value;
    const a = angle.value;
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    applyView({
      scale: s,
      angle: a,
      tx: canvasWidth / 2 - s * (cos * p.x - sin * p.y),
      ty: canvasHeight / 2 - s * (sin * p.x + cos * p.y),
    });
  };

  const resetView = () => {
    if (!floorMap) return;
    const initial = computeInitialView(floorMap, canvasWidth, canvasHeight);
    setBaseScale(initial.scale);
    applyView(initial);
  };

  // Pick the floor to display: in route mode (start + destination) begin on the
  // start floor and let the user step through floors via the picker; otherwise show
  // whichever endpoint was just selected. (Switches only when the target differs,
  // so manual floor changes during navigation aren't yanked back.)
  useEffect(() => {
    const target = start ?? place;
    if (!target) return;
    const targetFloor = floors.find((f) => f.id === target.floorId);
    if (targetFloor && floor?.id !== target.floorId) selectFloor(targetFloor);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [start, place]);

  // Auto-open the nav panel whenever a start or destination is set.
  useEffect(() => {
    if (place || start) setNavPanelOpen(true);
  }, [place, start]);

  // Once the relevant floor is loaded, show the destination pin and frame the
  // most recently set endpoint in the viewport.
  // Rules: start just changed → focus start; place just changed without start → focus place;
  // place just changed with existing start → focus start; floor changed → focus start > place.
  useEffect(() => {
    const startChanged = start !== prevStartRef.current;
    const placeChanged = place !== prevPlaceRef.current;
    prevStartRef.current = start;
    prevPlaceRef.current = place;

    if (status !== "success" || !floorMap) return;

    const placeHere =
      !!place &&
      place.floorId === floorMap.floorId &&
      (place.kind === "room"
        ? floorMap.rooms.some((r) => r.id === place.id)
        : !!place.nodeId && floorMap.nodes.some((n) => n.id === place.nodeId));
    setPinPlace(
      placeHere && place && place.kind !== "qr"
        ? {
            id: place.id,
            kind: place.kind,
            nodeId: place.nodeId,
            name: place.name,
          }
        : null,
    );

    let focus: typeof start | typeof place = null;
    if (ignoreNextCenter.current) {
      ignoreNextCenter.current = false;
      focus = null;
    } else if (startChanged && start && start.floorId === floorMap.floorId) {
      focus = start;
    } else if (
      placeChanged &&
      !start &&
      place &&
      place.floorId === floorMap.floorId
    ) {
      focus = place;
    } else if (placeChanged && start && start.floorId === floorMap.floorId) {
      focus = start;
    } else if (!startChanged && !placeChanged) {
      // Floor map changed (floor switch) — use start > place priority
      focus =
        start && start.floorId === floorMap.floorId
          ? start
          : place && place.floorId === floorMap.floorId
            ? place
            : null;
    }

    if (focus) {
      const p = placeSourcePoint(focus, floorMap);
      if (p) centerOn(p);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [place, start, status, floorMap]);

  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .averageTouches(true)
        .onBegin(() => {
          "worklet";
          prevPanX.value = 0;
          prevPanY.value = 0;
        })
        .onUpdate((e) => {
          "worklet";
          tx.value += e.translationX - prevPanX.value;
          ty.value += e.translationY - prevPanY.value;
          prevPanX.value = e.translationX;
          prevPanY.value = e.translationY;
          const cos = Math.cos(angle.value);
          const sin = Math.sin(angle.value);
          const sx =
            scale.value * (cos * floorCx.value - sin * floorCy.value) +
            tx.value;
          const sy =
            scale.value * (sin * floorCx.value + cos * floorCy.value) +
            ty.value;
          tx.value += Math.min(canvasWSV.value, Math.max(0, sx)) - sx;
          ty.value += Math.min(canvasHSV.value, Math.max(0, sy)) - sy;
        }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const pinchGesture = useMemo(
    () =>
      Gesture.Pinch()
        .onBegin(() => {
          "worklet";
          prevScale.value = 1;
        })
        .onUpdate((e) => {
          "worklet";
          // focalX/Y are already in the GestureDetector view's coordinate space
          // on iOS/Android — same space as the transform — so use them directly.
          const fx = e.focalX;
          const fy = e.focalY;
          const kRaw = prevScale.value > 0 ? e.scale / prevScale.value : 1;
          prevScale.value = e.scale;
          const minS = SCALE_MIN_PX_PER_M * mppSV.value;
          const maxS = SCALE_MAX_PX_PER_M * mppSV.value;
          const target = Math.min(maxS, Math.max(minS, scale.value * kRaw));
          const k = scale.value > 0 ? target / scale.value : 1;
          scale.value = target;
          tx.value = k * tx.value + (1 - k) * fx;
          ty.value = k * ty.value + (1 - k) * fy;
          const cos = Math.cos(angle.value);
          const sin = Math.sin(angle.value);
          const sx =
            scale.value * (cos * floorCx.value - sin * floorCy.value) +
            tx.value;
          const sy =
            scale.value * (sin * floorCx.value + cos * floorCy.value) +
            ty.value;
          tx.value += Math.min(canvasWSV.value, Math.max(0, sx)) - sx;
          ty.value += Math.min(canvasHSV.value, Math.max(0, sy)) - sy;
        }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const rotationGesture = useMemo(
    () =>
      Gesture.Rotation()
        .onBegin(() => {
          "worklet";
          prevRot.value = 0;
        })
        .onUpdate((e) => {
          "worklet";
          // anchorX/Y are view-local on iOS/Android — use directly.
          const ax = e.anchorX;
          const ay = e.anchorY;
          const d = e.rotation - prevRot.value;
          prevRot.value = e.rotation;
          const cosD = Math.cos(d);
          const sinD = Math.sin(d);
          const ndx = tx.value - ax;
          const ndy = ty.value - ay;
          angle.value += d;
          tx.value = cosD * ndx - sinD * ndy + ax;
          ty.value = sinD * ndx + cosD * ndy + ay;
          const cos = Math.cos(angle.value);
          const sin = Math.sin(angle.value);
          const sx =
            scale.value * (cos * floorCx.value - sin * floorCy.value) +
            tx.value;
          const sy =
            scale.value * (sin * floorCx.value + cos * floorCy.value) +
            ty.value;
          tx.value += Math.min(canvasWSV.value, Math.max(0, sx)) - sx;
          ty.value += Math.min(canvasHSV.value, Math.max(0, sy)) - sy;
        }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const handleMapTap = useCallback(
    (floorX: number, floorY: number, currentScale: number) => {
      if (start && place && !isSelectingStart) return;
      if (!floorMap || !building) return;

      let closestNode: {
        id: string;
        name: string;
        distance: number;
        kind: "poi" | "room";
      } | null = null;
      const maxDist = 30 / currentScale;

      for (const node of floorMap.nodes) {
        if (node.kind === "poi" && node.data?.label) {
          const dx = node.position.x - floorX;
          const dy = node.position.y - floorY;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < maxDist) {
            if (!closestNode || dist < closestNode.distance) {
              closestNode = {
                id: node.id,
                name: node.data.label,
                distance: dist,
                kind: "poi",
              };
            }
          }
        }
      }

      if (closestNode) {
        ignoreNextCenter.current = true;

        const placeObj = {
          id: closestNode.id,
          kind: closestNode.kind,
          buildingId: building.id,
          floorId: floorMap.floorId,
          nodeId: closestNode.kind === "poi" ? closestNode.id : undefined,
          name: closestNode.name,
        };

        if (isSelectingStart) {
          setStart(placeObj);
          setIsSelectingStart(false);
        } else {
          setPlace(placeObj);
        }
      } else {
      }
    },
    [
      start,
      place,
      floorMap,
      building,
      setPlace,
      setStart,
      isSelectingStart,
      router,
    ],
  );

  const tapGesture = useMemo(
    () =>
      Gesture.Tap()
        .maxDistance(10)
        .maxDuration(250)
        .onEnd((e) => {
          "worklet";
          const cScale = scale.value;
          const cAngle = angle.value;
          const cTx = tx.value;
          const cTy = ty.value;

          const dx = e.x - cTx;
          const dy = e.y - cTy;
          const cos = Math.cos(-cAngle);
          const sin = Math.sin(-cAngle);
          const cx = cos * dx - sin * dy;
          const cy = sin * dx + cos * dy;
          const floorX = cx / cScale;
          const floorY = cy / cScale;

          runOnJS(handleMapTap)(floorX, floorY, cScale);
        }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [scale, angle, tx, ty, handleMapTap],
  );

  const mapGesture = useMemo(
    () =>
      Gesture.Simultaneous(
        panGesture,
        pinchGesture,
        rotationGesture,
        tapGesture,
      ),
    [panGesture, pinchGesture, rotationGesture, tapGesture],
  );

  // Compute the navigation route on-device against the whole-building graph
  // (the union of every floor). findRoute is floor-agnostic, so cross-floor routes
  // traverse the portal edges automatically. The isRouting flag keeps a loading
  // state ready for when this becomes async.
  const [computedRoute, setComputedRoute] =
    useState<ReturnType<typeof findRoute>>(null);
  const [isRouting, setIsRouting] = useState(false);
  const [navSteps, setNavSteps] = useState<RouteInstruction[]>([]);
  const [stepIndex, setStepIndex] = useState(0);

  const currentInstruction = navSteps[stepIndex] ?? null;

  const nodeFloorById = useMemo(() => {
    const map = new Map<string, string>();
    for (const node of graph.nodes) map.set(node.id, node.floorId);
    return map;
  }, [graph.nodes]);

  const portalKindById = useMemo(() => {
    const map = new Map<string, string>();
    for (const node of graph.nodes) {
      if (node.kind === "portal") map.set(node.id, node.data.portalKind);
    }
    return map;
  }, [graph.nodes]);

  useEffect(() => {
    if (!computedRoute || graph.nodes.length === 0) {
      setNavSteps([]);
      setStepIndex(0);
      return;
    }
    const mpp = floorMap?.metersPerPixel ?? 1;
    const steps = computeInstructions(
      computedRoute,
      graph.nodes,
      mpp,
      floorNameById,
      floorLevelById,
    );
    setNavSteps(steps);
    setStepIndex(0);
  }, [computedRoute, graph.nodes, floorMap?.metersPerPixel]);

  useEffect(() => {
    // findRoute accepts a node id or a room id (rooms resolve to entryNodeIds).
    const fromId = start
      ? start.kind === "room"
        ? start.id
        : start.nodeId
      : undefined;
    const toId = place
      ? place.kind === "room"
        ? place.id
        : place.nodeId
      : undefined;

    if (!fromId || !toId || fromId === toId || graph.nodes.length === 0) {
      setComputedRoute(null);
      setIsRouting(false);
      return;
    }

    setIsRouting(true);

    const weightedEdges = graph.edges.map((edge) => {
      const kind =
        portalKindById.get(edge.fromNodeId) ??
        portalKindById.get(edge.toNodeId);
      if (!kind) return edge;
      const isStairs = kind === "stairs";
      const isElevatorLike = kind === "elevator" || kind === "escalator";
      let mult = 1;
      if (prefs.mobilityMode === "prefer_elevators" && isStairs) mult = 100;
      if (prefs.mobilityMode === "elevators_only" && isStairs) mult = 1e9;
      if (prefs.mobilityMode === "prefer_stairs" && isElevatorLike) mult = 100;
      return mult === 1
        ? edge
        : { ...edge, distanceMeters: edge.distanceMeters * mult };
    });

    setComputedRoute(
      findRoute(graph.nodes, weightedEdges, graph.rooms, fromId, toId),
    );
    setIsRouting(false);
  }, [graph, start, place, prefs.mobilityMode, portalKindById]);

  const segments = useMemo(() => {
    const ids = computedRoute?.nodeIds ?? [];
    const segs: {
      floorId: string;
      nodeIds: string[];
      toFloorId?: string;
      portalNodeId?: string;
      portalKind?: string;
    }[] = [];
    for (const id of ids) {
      const floorId = nodeFloorById.get(id);
      if (!floorId) continue;
      const last = segs[segs.length - 1];
      if (last && last.floorId === floorId) last.nodeIds.push(id);
      else segs.push({ floorId, nodeIds: [id] });
    }
    for (let i = 0; i < segs.length - 1; i++) {
      const portalNodeId = segs[i].nodeIds[segs[i].nodeIds.length - 1];
      segs[i].portalNodeId = portalNodeId;
      segs[i].portalKind = portalKindById.get(portalNodeId);
      segs[i].toFloorId = segs[i + 1].floorId;
    }
    return segs;
  }, [computedRoute, nodeFloorById, portalKindById]);

  const currentSegment = useMemo(
    () => segments.find((s) => s.floorId === floorMap?.floorId) ?? null,
    [segments, floorMap],
  );
  // Only the displayed floor's slice is drawn (avoids stray lines between
  // non-adjacent same-floor nodes when a route re-enters a floor).
  const currentFloorRoute = currentSegment
    ? { nodeIds: currentSegment.nodeIds }
    : null;

  const floorNameById = useMemo(
    () => new Map(floors.map((f) => [f.id, f.name])),
    [floors],
  );

  const floorLevelById = useMemo(
    () => new Map(floors.map((f) => [f.id, f.level])),
    [floors],
  );
  // While floors are still loading in the background, a cross-floor route may not
  // be computable yet — hold off on "no route" until the load has settled (every
  // floor fetched, fell back to cache, or was given up).
  const preparingRoutes = !!start && !!place && !loadSettled && !computedRoute;
  const noRouteFound =
    !!start && !!place && loadSettled && !isRouting && !computedRoute;

  // Show the selected start on the current floor (green marker), even before a
  // destination is chosen.
  const startPin = useMemo(() => {
    if (!start || !floorMap || start.floorId !== floorMap.floorId) return null;
    if (start.kind === "room") {
      return floorMap.rooms.some((r) => r.id === start.id)
        ? { id: start.id, kind: "room" as const, name: start.name }
        : null;
    }
    return start.nodeId && floorMap.nodes.some((n) => n.id === start.nodeId)
      ? {
          id: start.id,
          kind: "poi" as const,
          nodeId: start.nodeId,
          name: start.name,
        }
      : null;
  }, [start, floorMap]);

  const { userLocationPoint, userDirectionAngle } = useMemo(() => {
    if (!computedRoute || navSteps.length === 0 || !floorMap) {
      return { userLocationPoint: null, userDirectionAngle: 0 };
    }
    const prevStep = stepIndex > 0 ? navSteps[stepIndex - 1] : null;
    const prevWasFloorTransition =
      prevStep?.action === "take-stairs" ||
      prevStep?.action === "take-elevator" ||
      prevStep?.action === "take-escalator";

    let nodeIndex: number;
    if (prevWasFloorTransition && prevStep) {
      // Just completed a floor transition — find the arrival portal on the new floor.
      nodeIndex = prevStep.nodeIndex + 1;
      for (
        let i = prevStep.nodeIndex + 1;
        i < computedRoute.nodeIds.length;
        i++
      ) {
        if (nodeFloorById.get(computedRoute.nodeIds[i]) === floorMap.floorId) {
          nodeIndex = i;
          break;
        }
      }
    } else {
      nodeIndex = stepIndex === 0 ? 0 : (prevStep?.nodeIndex ?? 0);
    }

    const nodeId = computedRoute.nodeIds[nodeIndex];
    if (!nodeId || nodeFloorById.get(nodeId) !== floorMap.floorId) {
      return { userLocationPoint: null, userDirectionAngle: 0 };
    }
    const position =
      floorMap.nodes.find((n) => n.id === nodeId)?.position ?? null;
    if (!position) return { userLocationPoint: null, userDirectionAngle: 0 };

    let directionAngle = 0;
    const nextNodeId = computedRoute.nodeIds[nodeIndex + 1];
    if (nextNodeId && nodeFloorById.get(nextNodeId) === floorMap.floorId) {
      const nextPos = floorMap.nodes.find((n) => n.id === nextNodeId)?.position;
      if (nextPos) {
        directionAngle = Math.atan2(
          nextPos.y - position.y,
          nextPos.x - position.x,
        );
      }
    }

    return { userLocationPoint: position, userDirectionAngle: directionAngle };
  }, [computedRoute, navSteps, stepIndex, floorMap, nodeFloorById]);

  // Floor-independent user location — used by the "center on me" button.
  const userTrueLocation = useMemo(() => {
    if (!computedRoute || navSteps.length === 0) return null;
    const prevStep = stepIndex > 0 ? navSteps[stepIndex - 1] : null;
    const prevWasFloorTransition =
      prevStep?.action === "take-stairs" ||
      prevStep?.action === "take-elevator" ||
      prevStep?.action === "take-escalator";

    let nodeIndex: number;
    if (prevWasFloorTransition && prevStep) {
      const targetFloorId = prevStep.toFloorId;
      nodeIndex = prevStep.nodeIndex + 1;
      for (
        let i = prevStep.nodeIndex + 1;
        i < computedRoute.nodeIds.length;
        i++
      ) {
        if (nodeFloorById.get(computedRoute.nodeIds[i]) === targetFloorId) {
          nodeIndex = i;
          break;
        }
      }
    } else {
      nodeIndex = stepIndex === 0 ? 0 : (prevStep?.nodeIndex ?? 0);
    }

    const nodeId = computedRoute.nodeIds[nodeIndex];
    if (!nodeId) return null;
    const floorId = nodeFloorById.get(nodeId);
    if (!floorId) return null;
    const node = graph.nodes.find((n) => n.id === nodeId);
    if (!node) return null;
    return { floorId, position: node.position };
  }, [computedRoute, navSteps, stepIndex, nodeFloorById, graph.nodes]);

  const shouldCenterOnNextRender = useRef(false);

  const centerOnUserLocation = useCallback(() => {
    if (!userTrueLocation) return;
    const { floorId, position } = userTrueLocation;
    if (floorId !== floor?.id) {
      const targetFloor = floors.find((f) => f.id === floorId);
      if (targetFloor) {
        pendingCenterRef.current = position;
        selectFloor(targetFloor);
      }
    } else {
      centerOn(position);
    }
  }, [userTrueLocation, floor?.id, floors, selectFloor, centerOn]);

  useEffect(() => {
    if (shouldCenterOnNextRender.current && userTrueLocation) {
      shouldCenterOnNextRender.current = false;
      centerOnUserLocation();
    }
  }, [userTrueLocation, centerOnUserLocation]);

  const clearNavigation = () => {
    setStart(null);
    setPlace(null);
    setPinPlace(null);
    setNavSteps([]);
    setStepIndex(0);
    setNavPanelOpen(false);
    setIsSelectingStart(false);
    resetView();
  };

  const handleRelocateWithQr = () => router.push("/scan");

  const closeFloorPicker = () => {
    setFloorPickerExpanded(false);
    Animated.timing(floorListAnim, {
      toValue: 0,
      duration: 160,
      useNativeDriver: false,
    }).start();
    if (floorAutoCloseTimer.current) {
      clearTimeout(floorAutoCloseTimer.current);
      floorAutoCloseTimer.current = null;
    }
  };

  const toggleFloorPicker = () => {
    if (!floorPickerExpanded) {
      setFloorPickerExpanded(true);
      Animated.spring(floorListAnim, {
        toValue: 1,
        useNativeDriver: false,
        tension: 300,
        friction: 22,
      }).start();
    } else {
      closeFloorPicker();
    }
  };

  const handleNextStep = () => {
    setStepIndex((i) => i + 1);
    shouldCenterOnNextRender.current = true;
  };

  const handlePrevStep = () => {
    const prevIndex = stepIndex - 1;
    setStepIndex(prevIndex);
    shouldCenterOnNextRender.current = true;
  };

  // Wait for building:last to hydrate before deciding — otherwise a deep-link/
  // anchor entry bounces to /maps before the stored building loads.
  if (!buildingHydrated) {
    return (
      <View style={styles.bootScreen}>
        <ActivityIndicator size="large" color="#174c8f" />
      </View>
    );
  }
  // No map chosen — bounce to the maps home to pick/scan/enter one.
  if (!selectedBuildingId) {
    return <Redirect href="/maps" />;
  }

  return (
    <View
      style={[
        styles.screen,
        {
          paddingTop: insets.top + 12,
          paddingBottom: insets.bottom + 12,
          paddingHorizontal: 12,
        },
      ]}
    >
      <View style={styles.controlsSection}>
        <View style={styles.controlsTopRow}>
          <View style={styles.topRowLeft}>
            {/* Building name doubles as a "switch map" affordance (back to home). */}
            <Pressable
              style={styles.mapsButton}
              onPress={() => router.replace("/maps")}
              accessibilityLabel="Switch map"
            >
              <Text style={styles.mapsButtonText} numberOfLines={1}>
                ‹ {building?.name ?? "Maps"}
              </Text>
            </Pressable>

            <Pressable
              style={styles.floorIndicator}
              onPress={toggleFloorPicker}
            >
              <Text style={styles.floorIndicatorText}>
                {floor?.name ?? "—"}
              </Text>
              <IconSymbol
                name={floorPickerExpanded ? "chevron.up" : "chevron.down"}
                size={16}
                color="#1cb89a"
              />
            </Pressable>

            {/* Only warn once the refresh has settled — never while a request is
                still in flight (otherwise the ⚠ flashes on every launch). */}
            {loadSettled ? (
              <StaleDataBadge
                usingCachedData={usingCachedData}
                hasMissingFloors={hasMissingFloors}
                onRetry={reload}
              />
            ) : null}
          </View>

          <View style={styles.topRowActions}>
            <Pressable
              style={styles.searchButton}
              onPress={() => setNavPanelOpen((v) => !v)}
              accessibilityLabel="Open navigation panel"
            >
              <Image
                source={require("../../assets/images/navigate-icon.png")}
                style={[
                  styles.navigateIcon,
                  navPanelOpen && styles.navigateIconActive,
                ]}
              />
            </Pressable>
            <HamburgerMenu />
          </View>
        </View>

        {floors.length > 1 ? (
          <Animated.View
            style={[
              styles.floorDropdown,
              {
                maxHeight: floorListAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, 80],
                }),
                opacity: floorListAnim,
              },
            ]}
            pointerEvents={floorPickerExpanded ? "auto" : "none"}
          >
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.floorDropdownContent}
            >
              {[...floors]
                .sort((a, b) => a.level - b.level)
                .map((f) => (
                  <Pressable
                    key={f.id}
                    style={[
                      styles.floorDropdownPill,
                      f.id === floor?.id && styles.floorDropdownPillActive,
                    ]}
                    onPress={() => {
                      selectFloor(f);
                      if (floorAutoCloseTimer.current)
                        clearTimeout(floorAutoCloseTimer.current);
                      floorAutoCloseTimer.current = setTimeout(
                        closeFloorPicker,
                        10_000,
                      );
                    }}
                  >
                    <Text
                      style={[
                        styles.floorDropdownPillText,
                        f.id === floor?.id &&
                          styles.floorDropdownPillTextActive,
                      ]}
                    >
                      {String(f.level)}
                    </Text>
                  </Pressable>
                ))}
            </ScrollView>
          </Animated.View>
        ) : null}

        {navPanelOpen && currentInstruction === null ? (
          <View style={styles.navBar}>
            <View style={styles.navRows}>
              <Pressable
                style={styles.navRow}
                onPress={() => {
                  if (isSelectingStart) {
                    setIsSelectingStart(false);
                  } else {
                    router.push({
                      pathname: "/search",
                      params: { mode: "start" },
                    });
                  }
                }}
              >
                <Text style={styles.navLabel}>From</Text>
                <Text
                  style={[
                    styles.navValue,
                    !start && !isSelectingStart && styles.navValuePlaceholder,
                    isSelectingStart && {
                      color: "#F57C00",
                      fontStyle: "italic",
                    },
                  ]}
                  numberOfLines={1}
                >
                  {isSelectingStart
                    ? "Tap a location to set starting point"
                    : (start?.name ?? "Choose starting point")}
                </Text>
                {isSelectingStart ? (
                  <Pressable
                    hitSlop={8}
                    onPress={(e) => {
                      if (e && e.stopPropagation) e.stopPropagation();
                      setIsSelectingStart(false);
                    }}
                  >
                    <IconSymbol name="xmark" size={19} color="#F57C00" />
                  </Pressable>
                ) : (
                  <Pressable hitSlop={8} onPress={() => router.push("/scan")}>
                    <IconSymbol
                      name="qrcode.viewfinder"
                      size={19}
                      color="#74b5a5"
                    />
                  </Pressable>
                )}
              </Pressable>
              <View style={styles.navDivider} />
              <Pressable
                style={styles.navRow}
                onPress={() => router.push("/search")}
              >
                <Text style={styles.navLabel}>To</Text>
                <Text
                  style={[
                    styles.navValue,
                    !place && styles.navValuePlaceholder,
                  ]}
                  numberOfLines={1}
                >
                  {place?.name ?? "Choose destination"}
                </Text>
              </Pressable>
            </View>
            {(start || place) && !isSelectingStart && (
              <Pressable
                style={styles.navClearButton}
                hitSlop={8}
                onPress={clearNavigation}
              >
                <Text style={styles.navClearText}>✕</Text>
              </Pressable>
            )}
          </View>
        ) : null}

        {preparingRoutes ? (
          <View style={styles.navHint}>
            <Text style={styles.navHintText}>
              Preparing routes — loading floors…
            </Text>
          </View>
        ) : null}

        {noRouteFound ? (
          <View style={styles.navHint}>
            <Text style={styles.navHintText}>
              No route found between these points.
            </Text>
          </View>
        ) : null}

        {status === "loading" ? (
          <View style={styles.loadingBadge}>
            <ActivityIndicator size="small" color="#1cb89a" />
            <Text style={styles.loadingBadgeText}>Loading map data...</Text>
          </View>
        ) : null}

        {status === "success" && !floorMap && !loadSettled ? (
          <View style={styles.loadingBadge}>
            <ActivityIndicator size="small" color="#1cb89a" />
            <Text style={styles.loadingBadgeText}>Loading floor…</Text>
          </View>
        ) : null}

        {status === "success" && !floorMap && loadSettled ? (
          <View style={styles.navHint}>
            <Text style={styles.navHintText}>
              This floor isn’t available offline yet.
            </Text>
          </View>
        ) : null}

        {isRouting ? (
          <View style={styles.loadingBadge}>
            <ActivityIndicator size="small" color="#1cb89a" />
            <Text style={styles.loadingBadgeText}>Finding route…</Text>
          </View>
        ) : null}

        {status === "error" ? (
          <View style={styles.errorBadge}>
            <Text style={styles.errorTitle}>Failed to load map data</Text>
            <Text style={styles.errorMessage}>
              {errorMessage ?? "Unknown error"}
            </Text>
            <Pressable style={styles.reloadButton} onPress={reload}>
              <Text style={styles.reloadButtonText}>Retry</Text>
            </Pressable>
          </View>
        ) : null}

        {mapNotFound && !dismissedNotFound ? (
          <View style={styles.errorBadge}>
            <Text style={styles.errorTitle}>Map no longer exists</Text>
            <Text style={styles.errorMessage}>
              {usingCachedData
                ? "This map has been deleted from the server. You can continue using your saved offline version, but if you load a different map, this one will be deleted forever due to offline optimizations."
                : "This map has been deleted from the server and you have no offline version saved."}
            </Text>
            <View
              style={{
                flexDirection: "row",
                gap: 10,
                marginTop: 10,
                justifyContent: "center",
              }}
            >
              {usingCachedData && (
                <Pressable
                  style={[
                    styles.reloadButton,
                    { flex: 1, alignItems: "center" },
                  ]}
                  onPress={() => setDismissedNotFound(true)}
                >
                  <Text style={styles.reloadButtonText}>Use Offline</Text>
                </Pressable>
              )}
              <Pressable
                style={[
                  styles.reloadButton,
                  { backgroundColor: "#ef4444", flex: 1, alignItems: "center" },
                ]}
                onPress={() => {
                  if (selectedBuildingId) {
                    void removeRecentBuilding(selectedBuildingId);
                    void deleteCachedBuilding(selectedBuildingId);
                  }
                  setSelectedBuildingId(null);
                }}
              >
                <Text style={styles.reloadButtonText}>Delete Map</Text>
              </Pressable>
            </View>
          </View>
        ) : null}
      </View>

      <View style={styles.mapContainer}>
        <View style={styles.compassOverlay}>
          <Pressable
            hitSlop={8}
            onPress={() => zoomByButton(ZOOM_BUTTON_FACTOR)}
          >
            <Text style={styles.overlayZoomText}>+</Text>
          </Pressable>

          <Pressable
            hitSlop={8}
            onPress={() => zoomByButton(1 / ZOOM_BUTTON_FACTOR)}
          >
            <Text style={styles.overlayZoomText}>−</Text>
          </Pressable>

          <Pressable hitSlop={8} onPress={resetView}>
            <Image
              source={require("../../assets/images/cardinal-point.png")}
              style={styles.rotateResetIcon}
            />
          </Pressable>
        </View>

        <GestureDetector gesture={mapGesture}>
          <View
            collapsable={false}
            style={[
              styles.mapViewport,
              { width: canvasWidth, height: canvasHeight },
            ]}
          >
            <SkiaMapCanvas
              width={canvasWidth}
              height={canvasHeight}
              floorMap={floorMap}
              transform={{ scale, angle, tx, ty }}
              baseScale={baseScale}
              route={showRoute ? currentFloorRoute : null}
              pinPlace={pinPlace}
              startPin={startPin}
              highlightPortalId={
                showRoute ? (currentSegment?.portalNodeId ?? null) : null
              }
              userLocation={userLocationPoint}
              userDirectionAngle={userDirectionAngle}
            />
          </View>
        </GestureDetector>
      </View>

      {currentInstruction !== null && start && place ? (
        <View style={[styles.navigationCardWrapper, { bottom: insets.bottom }]}>
          <InstructionBanner
            instruction={currentInstruction}
            allSteps={navSteps}
            currentStepIndex={stepIndex}
            startName={start.name}
            destinationName={place.name}
            showRoute={showRoute}
            hasNextStep={stepIndex < navSteps.length - 1}
            hasPrevStep={stepIndex > 0}
            onToggleRoute={() => setShowRoute((prev) => !prev)}
            onNextStep={handleNextStep}
            onPrevStep={handlePrevStep}
            onQrScan={handleRelocateWithQr}
            onCancel={clearNavigation}
            onCenterLocation={centerOnUserLocation}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#f2faf8",
  },
  bootScreen: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f7fafc",
  },
  mapContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "flex-start",
    paddingTop: 8,
  },
  mapViewport: {
    overflow: "hidden",
    borderRadius: 14,
    backgroundColor: "#d8f0ea",
  },
  controlsSection: {
    gap: 8,
    alignItems: "flex-start",
  },
  controlsTopRow: {
    width: "100%",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  navBar: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#ffffff",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  navRows: {
    flex: 1,
  },
  navRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 6,
  },
  navLabel: {
    width: 40,
    fontSize: 12,
    fontWeight: "700",
    color: "#74b5a5",
    textTransform: "uppercase",
  },
  navValue: {
    flex: 1,
    fontSize: 15,
    fontWeight: "600",
    color: "#0a3d30",
  },
  navValuePlaceholder: {
    color: "#74b5a5",
    fontWeight: "500",
  },
  navDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: "#e2e8f0",
  },
  navClearButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "#d8f0ea",
    alignItems: "center",
    justifyContent: "center",
  },
  navClearText: {
    color: "#1cb89a",
    fontSize: 14,
    fontWeight: "700",
  },
  navHint: {
    width: "100%",
    backgroundColor: "rgba(255, 246, 224, 0.96)",
    borderColor: "#e6cf8b",
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  navHintText: {
    color: "#7a5d12",
    fontSize: 13,
  },
  loadingBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(255,255,255,0.92)",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  loadingBadgeText: {
    color: "#0e5042",
    fontSize: 14,
  },
  errorBadge: {
    width: "100%",
    borderWidth: 1,
    borderColor: "#d88b8b",
    backgroundColor: "rgba(255, 233, 233, 0.96)",
    borderRadius: 12,
    padding: 12,
    gap: 8,
  },
  errorTitle: {
    color: "#6f1f1f",
    fontWeight: "700",
  },
  errorMessage: {
    color: "#792f2f",
  },
  reloadButton: {
    alignSelf: "flex-start",
    backgroundColor: "#1cb89a",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  reloadButtonText: {
    color: "#ffffff",
    fontWeight: "700",
  },
  overlayZoomText: {
    fontSize: 26,
    fontWeight: "300",
    color: "#0a3d30",
    lineHeight: 30,
    textAlign: "center",
  },
  compassOverlay: {
    position: "absolute",
    bottom: 12,
    left: 12,
    zIndex: 10,
    alignItems: "center",
    gap: 8,
  },
  topRowLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexShrink: 1,
  },
  mapsButton: {
    backgroundColor: "#eef3f9",
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 10,
    maxWidth: 130,
  },
  mapsButtonText: {
    color: "#174c8f",
    fontWeight: "700",
    fontSize: 13,
  },
  topRowActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  searchButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  navigateIcon: {
    width: 24,
    height: 24,
    resizeMode: "contain",
  },
  navigateIconActive: {
    tintColor: "#1cb89a",
  },
  rotateResetIcon: {
    width: 22,
    height: 22,
    resizeMode: "contain",
  },
  floorIndicator: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#ffffff",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: "#1cb89a",
    shadowColor: "#1cb89a",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 5,
    elevation: 3,
  },
  floorIndicatorText: {
    color: "#1cb89a",
    fontWeight: "700",
    fontSize: 14,
  },
  floorDropdown: {
    width: "100%",
    overflow: "hidden",
  },
  floorDropdownContent: {
    flexDirection: "row",
    gap: 8,
    paddingVertical: 4,
    paddingHorizontal: 2,
  },
  floorDropdownPill: {
    backgroundColor: "#ffffff",
    borderRadius: 24,
    minWidth: 36,
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#1cb89a",
    shadowColor: "#1cb89a",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 2,
  },
  selectingBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#ffffff",
    borderColor: "#F57C00",
    borderWidth: 1.5,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    alignSelf: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  selectingBannerText: {
    color: "#F57C00",
    fontWeight: "600",
    fontSize: 13,
  },
  floorDropdownPillActive: {
    backgroundColor: "#1cb89a",
  },
  floorDropdownPillText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1cb89a",
  },
  floorDropdownPillTextActive: {
    color: "#ffffff",
  },
  navigationCardWrapper: {
    position: "absolute",
    left: 12,
    right: 12,
    zIndex: 10,
  },
});
