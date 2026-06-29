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
import { useTheme } from "@/src/hooks/use-theme";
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
  const halfW = Math.max(500, (b.maxX - b.minX) / 2) * view.scale;
  const halfH = Math.max(500, (b.maxY - b.minY) / 2) * view.scale;
  const minX = -halfW + canvasW * 0.15;
  const maxX = canvasW * 0.85 + halfW;
  const minY = -halfH + canvasH * 0.15;
  const maxY = canvasH * 0.85 + halfH;
  return {
    ...view,
    tx: view.tx + (clamp(sx, minX, maxX) - sx),
    ty: view.ty + (clamp(sy, minY, maxY) - sy),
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
    setIsSelectingStart(false);
    setNavigationStarted(false);
    setShowRoute(false);
    setNavPanelOpen(false);
  }, [selectedBuildingId, setIsSelectingStart]);
  const { prefs } = usePreferences();
  const { colors, scheme } = useTheme();
  const [prefsDropdownOpen, setPrefsDropdownOpen] = useState(false);
  const [routeMobilityOverride, setRouteMobilityOverride] = useState<typeof prefs.mobilityMode | null>(null);
  const effectiveMobilityMode = routeMobilityOverride ?? prefs.mobilityMode;
  const [showRoute, setShowRoute] = useState(false);
  const [navigationStarted, setNavigationStarted] = useState(false);
  const [pinPlace, setPinPlace] = useState<{ id: string; kind: "room" | "poi"; nodeId?: string; name?: string } | null>(null);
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
  const floorHalfW = useSharedValue(500);
  const floorHalfH = useSharedValue(500);
  const keepCenteredSV = useSharedValue(false);
  const [keepCentered, setKeepCentered] = useState(false);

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
      floorHalfW.value = Math.max(500, (b.maxX - b.minX) / 2);
      floorHalfH.value = Math.max(500, (b.maxY - b.minY) / 2);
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
    if (status !== "success" || !floorMap) return;

    const startChanged = start !== prevStartRef.current;
    const placeChanged = place !== prevPlaceRef.current;
    prevStartRef.current = start;
    prevPlaceRef.current = place;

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
    } else if (startChanged && start) {
      if (start.floorId === floorMap.floorId) {
        focus = start;
      } else {
        const targetFloor = floors.find((f) => f.id === start.floorId);
        if (targetFloor) selectFloor(targetFloor);
      }
    } else if (placeChanged && !start && place) {
      if (place.floorId === floorMap.floorId) {
        focus = place;
      } else {
        const targetFloor = floors.find((f) => f.id === place.floorId);
        if (targetFloor) selectFloor(targetFloor);
      }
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
          if (keepCenteredSV.value) {
            keepCenteredSV.value = false;
            runOnJS(setKeepCentered)(false);
          }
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
          const padX = floorHalfW.value * scale.value;
          const padY = floorHalfH.value * scale.value;
          const minX = -padX + canvasWSV.value * 0.15;
          const maxX = canvasWSV.value * 0.85 + padX;
          const minY = -padY + canvasHSV.value * 0.15;
          const maxY = canvasHSV.value * 0.85 + padY;
          tx.value += Math.min(maxX, Math.max(minX, sx)) - sx;
          ty.value += Math.min(maxY, Math.max(minY, sy)) - sy;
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
          const padX = floorHalfW.value * scale.value;
          const padY = floorHalfH.value * scale.value;
          const minX = -padX + canvasWSV.value * 0.15;
          const maxX = canvasWSV.value * 0.85 + padX;
          const minY = -padY + canvasHSV.value * 0.15;
          const maxY = canvasHSV.value * 0.85 + padY;
          tx.value += Math.min(maxX, Math.max(minX, sx)) - sx;
          ty.value += Math.min(maxY, Math.max(minY, sy)) - sy;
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
          const padX = floorHalfW.value * scale.value;
          const padY = floorHalfH.value * scale.value;
          const minX = -padX + canvasWSV.value * 0.15;
          const maxX = canvasWSV.value * 0.85 + padX;
          const minY = -padY + canvasHSV.value * 0.15;
          const maxY = canvasHSV.value * 0.85 + padY;
          tx.value += Math.min(maxX, Math.max(minX, sx)) - sx;
          ty.value += Math.min(maxY, Math.max(minY, sy)) - sy;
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

  const floorNameById = useMemo(
    () => new Map(floors.map((f) => [f.id, f.name])),
    [floors],
  );

  const floorLevelById = useMemo(
    () => new Map(floors.map((f) => [f.id, f.level])),
    [floors],
  );

  useEffect(() => {
    if (!computedRoute || graph.nodes.length === 0) {
      setNavSteps([]);
      setStepIndex(0);
      return;
    }
    const metersPerPixelById = new Map<string, number>();
    for (const f of floors) {
      metersPerPixelById.set(f.id, f.metersPerPixel);
    }
    const steps = computeInstructions(
      computedRoute,
      graph.nodes,
      metersPerPixelById,
      floorNameById,
      floorLevelById,
    );
    setNavSteps(steps);
    setStepIndex(0);
  }, [computedRoute, graph.nodes, floors, floorNameById, floorLevelById]);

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
      const mobilityMode = routeMobilityOverride ?? prefs.mobilityMode;
      let mult = 1;
      if (mobilityMode === "prefer_elevators" && isStairs)   mult = 100;
      if (mobilityMode === "elevators_only"   && isStairs)   mult = 1e9;
      if (mobilityMode === "prefer_stairs"    && isElevatorLike) mult = 100;
      return mult === 1 ? edge : { ...edge, distanceMeters: edge.distanceMeters * mult };
    });

    setComputedRoute(
      findRoute(graph.nodes, weightedEdges, graph.rooms, fromId, toId),
    );
    setIsRouting(false);
  }, [graph, start, place, prefs.mobilityMode, routeMobilityOverride, portalKindById]);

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
    if (!navigationStarted || !computedRoute || navSteps.length === 0 || !floorMap) {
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
  }, [navigationStarted, computedRoute, navSteps, stepIndex, floorMap, nodeFloorById]);

  // Floor-independent user location — used by the "center on me" button.
  const userTrueLocation = useMemo(() => {
    if (!navigationStarted || !computedRoute || navSteps.length === 0) return null;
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
  }, [navigationStarted, computedRoute, navSteps, stepIndex, nodeFloorById, graph.nodes]);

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

  useEffect(() => {
    if (keepCentered && userLocationPoint) {
      centerOnUserLocation();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userLocationPoint, keepCentered]);

  const handleSwapEndpoints = () => {
    const prevStart = start;
    setStart(place);
    setPlace(prevStart);
  };

  const stopNavigation = () => {
    setNavigationStarted(false);
    setShowRoute(false);
    keepCenteredSV.value = false;
    setKeepCentered(false);
    // Do not clear navSteps or stepIndex here, so they can resume or restart
    // from the same computed route. If they hit "X" to clear the destination,
    // clearNavigation will clear the route.
  };

  const clearNavigation = () => {
    setStart(null);
    setPlace(null);
    setPinPlace(null);
    setNavSteps([]);
    setStepIndex(0);
    setNavPanelOpen(false);
    setIsSelectingStart(false);
    setNavigationStarted(false);
    setShowRoute(false);
    setPrefsDropdownOpen(false);
    setRouteMobilityOverride(null);
    keepCenteredSV.value = false;
    setKeepCentered(false);
    resetView();
  };

  const handleRelocateWithQr = () => router.push("/scan?from=map");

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
    if (stepIndex < navSteps.length - 1) {
      const step = navSteps[stepIndex];
      setStepIndex((i) => i + 1);

      if (step.toFloorId) {
        const targetFloor = floors.find((f) => f.id === step.toFloorId);
        if (targetFloor) selectFloor(targetFloor);
      }

      shouldCenterOnNextRender.current = true;
      keepCenteredSV.value = true;
      setKeepCentered(true);
    }
  };

  const handlePrevStep = () => {
    if (stepIndex > 0) {
      const prevIndex = stepIndex - 1;
      const prevStep = navSteps[prevIndex];
      setStepIndex(prevIndex);

      if (computedRoute && prevStep) {
        const nodeId = computedRoute.nodeIds[prevStep.nodeIndex];
        if (nodeId) {
          const floorId = nodeFloorById.get(nodeId);
          if (floorId) {
            const targetFloor = floors.find((f) => f.id === floorId);
            if (targetFloor) selectFloor(targetFloor);
          }
        }
      }

      shouldCenterOnNextRender.current = true;
      keepCenteredSV.value = true;
      setKeepCentered(true);
    }
  };

  // Wait for building:last to hydrate before deciding — otherwise a deep-link/
  // anchor entry bounces to /maps before the stored building loads.
  if (!buildingHydrated) {
    return (
      <View style={[styles.bootScreen, { backgroundColor: colors.bg }]}>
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
          backgroundColor: colors.bg,
        },
      ]}
    >
      <View style={styles.controlsSection}>
        {/* Row 1: building name + hamburger */}
        <View style={styles.controlsTopRow}>
          <View style={styles.topRowLeft}>
            <Pressable
              style={[styles.mapsButton, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}
              onPress={() => {
                setIsSelectingStart(false);
                router.replace("/maps");
              }}
              accessibilityLabel="Switch map"
            >
              <Text style={[styles.mapsButtonText, { color: colors.text }]} numberOfLines={1}>
                ‹ {building?.name ?? "Maps"}
              </Text>
            </Pressable>


            {loadSettled ? (
              <StaleDataBadge
                usingCachedData={usingCachedData}
                hasMissingFloors={hasMissingFloors}
                onRetry={reload}
              />
            ) : null}
          </View>

          <HamburgerMenu />
        </View>

        {/* Row 2: search bar + floor pill (hidden once navigation is active) */}
        {!navigationStarted ? (
          <View style={styles.searchRow}>
            <Pressable
              style={[styles.searchBar, { backgroundColor: colors.surface }]}
              onPress={() => {
                if (floorPickerExpanded) closeFloorPicker();
                router.push("/search");
              }}
              accessibilityLabel="Search destination"
            >
              <IconSymbol name="magnifyingglass" size={17} color={colors.textMuted} />
              <Text
                style={[styles.searchBarText, { color: colors.textMuted }, !!place && { color: colors.text, fontWeight: "600" }]}
                numberOfLines={1}
              >
                {place?.name ?? "Where to?"}
              </Text>
              {place ? (
                <Pressable
                  hitSlop={10}
                  onPress={(e) => {
                    e.stopPropagation();
                    clearNavigation();
                  }}
                  accessibilityLabel="Clear destination"
                >
                  <IconSymbol name="xmark.circle.fill" size={20} color={colors.textMuted} />
                </Pressable>
              ) : (
                <Pressable
                  hitSlop={10}
                  onPress={(e) => {
                    e.stopPropagation();
                    router.push("/scan?from=map");
                  }}
                  accessibilityLabel="Scan QR code for starting position"
                >
                  <IconSymbol name="qrcode.viewfinder" size={20} color={colors.textMuted} />
                </Pressable>
              )}
            </Pressable>

            {floors.length > 1 ? (
              <Pressable
                style={[styles.floorPill, { backgroundColor: colors.surface }, (!floorMap && status === "success") && { opacity: 0.7 }]}
                onPress={toggleFloorPicker}
                disabled={!floorMap && status === "success"}
              >
                <Text style={styles.floorPillText} numberOfLines={1}>{floor?.name ?? "—"}</Text>
                {(!floorMap && status === "success") ? (
                  <ActivityIndicator size={12} color="#1cb89a" />
                ) : (
                  <IconSymbol
                    name={floorPickerExpanded ? "chevron.up" : "chevron.down"}
                    size={12}
                    color="#1cb89a"
                  />
                )}
              </Pressable>
            ) : null}
          </View>
        ) : null}

        {/* Floor dropdown — expands below the search row */}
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
              {[...floors].sort((a, b) => a.level - b.level).map((f) => (
                <Pressable
                  key={f.id}
                  style={[styles.floorDropdownPill, { backgroundColor: colors.surface }, f.id === floor?.id && styles.floorDropdownPillActive]}
                  onPress={() => {
                    selectFloor(f);
                    if (floorAutoCloseTimer.current) clearTimeout(floorAutoCloseTimer.current);
                    floorAutoCloseTimer.current = setTimeout(closeFloorPicker, 10_000);
                  }}
                >
                  <Text style={[styles.floorDropdownPillText, f.id === floor?.id && styles.floorDropdownPillTextActive]}>
                    {f.name}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </Animated.View>
        ) : null}


        {status === "loading" ? (
          <View style={[styles.loadingBadge, { backgroundColor: colors.surface + "eb" }]}>
            <ActivityIndicator size="small" color="#1cb89a" />
            <Text style={[styles.loadingBadgeText, { color: colors.text }]}>Loading map data...</Text>
          </View>
        ) : null}

        {status === "success" && !floorMap && !loadSettled ? (
          <View style={[styles.loadingBadge, { backgroundColor: colors.surface + "eb" }]}>
            <ActivityIndicator size="small" color="#1cb89a" />
            <Text style={[styles.loadingBadgeText, { color: colors.text }]}>Loading floor…</Text>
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
          <View style={[styles.loadingBadge, { backgroundColor: colors.surface + "eb" }]}>
            <ActivityIndicator size="small" color="#1cb89a" />
            <Text style={[styles.loadingBadgeText, { color: colors.text }]}>Finding route…</Text>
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
        {status === "idle" || status === "loading" ? (
          <ActivityIndicator size="large" color={colors.accent} />
        ) : status === "error" ? (
          <Text style={{ textAlign: "center", padding: 20, color: colors.danger }}>
            {errorMessage || "Failed to load map."}
          </Text>
        ) : !floorMap ? (
          <ActivityIndicator size="large" color={colors.accent} />
        ) : (
          <>
            <Pressable style={styles.compassButton} onPress={resetView} accessibilityLabel="Reset map orientation">
              <Image
                source={require("../../assets/images/cardinal-point.png")}
                style={styles.compassIcon}
              />
            </Pressable>

            <GestureDetector gesture={mapGesture}>
              <View
                collapsable={false}
                style={[
                  styles.mapViewport,
                  { width: canvasWidth, height: canvasHeight, backgroundColor: scheme === "dark" ? "#1a2420" : "#d8f0ea" },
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
          </>
        )}
      </View>

      {navigationStarted && currentInstruction !== null && start && place ? (
        <View
          style={[
            styles.navigationCardWrapper,
            { bottom: insets.bottom },
          ]}
        >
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
            onCancel={stopNavigation}
            onDone={clearNavigation}
            keepCentered={keepCentered}
            onCenterLocation={() => {
              keepCenteredSV.value = true;
              setKeepCentered(true);
              centerOnUserLocation();
            }}
          />
        </View>
      ) : null}
      {navPanelOpen && !navigationStarted ? (
        <View style={[styles.navPanelOverlay, { bottom: insets.bottom + 12 }]}>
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
          <View style={styles.navCard}>
            {/* Teal header row */}
            <View style={styles.navCardHeader}>
              <Text style={styles.navCardTitle}>Directions</Text>
              <Pressable style={styles.navCardClose} hitSlop={10} onPress={clearNavigation}>
                <Text style={styles.navCardCloseText}>✕</Text>
              </Pressable>
            </View>

            {/* Fields */}
            <View style={[styles.navCardBody, { backgroundColor: colors.surface }]}>
              {/* Dot–line–pin connector */}
              <View style={styles.navConnector}>
                <View style={[styles.navConnectorDot, { backgroundColor: colors.surface }]} />
                <View style={styles.navConnectorLine} />
                <View style={styles.navConnectorPin} />
              </View>

              {/* From / To fields */}
              <View style={styles.navFields}>
                <Pressable
                  style={styles.navField}
                  onPress={() => {
                    if (!isSelectingStart) {
                      router.push({ pathname: "/search", params: { mode: "start" } })
                    }
                  }}
                >
                  <Text
                    style={[styles.navFieldText, { color: colors.text }, (!start || isSelectingStart) && { color: colors.textMuted, fontWeight: "400" }]}
                    numberOfLines={1}
                  >
                    {isSelectingStart ? "Choose starting point on the map" : (start?.name ?? "Choose starting point")}
                  </Text>
                  {isSelectingStart ? (
                    <Pressable hitSlop={10} onPress={() => setIsSelectingStart(false)}>
                      <IconSymbol name="xmark" size={19} color={colors.textMuted} />
                    </Pressable>
                  ) : (
                    <Pressable hitSlop={10} onPress={() => router.push("/scan?from=map")}>
                      <IconSymbol name="qrcode.viewfinder" size={19} color={colors.textMuted} />
                    </Pressable>
                  )}
                </Pressable>

                <View style={[styles.navFieldDivider, { backgroundColor: colors.borderSubtle }]} />

                <Pressable
                  style={styles.navField}
                  onPress={() => router.push("/search")}
                >
                  <Text
                    style={[styles.navFieldText, { color: colors.text }, !place && { color: colors.textMuted, fontWeight: "400" }]}
                    numberOfLines={1}
                  >
                    {place?.name ?? "Choose destination"}
                  </Text>
                </Pressable>
              </View>

              {/* Swap button */}
              {!isSelectingStart && (
                <Pressable
                  style={[styles.navSwapBtn, { backgroundColor: colors.accentBg }]}
                  onPress={handleSwapEndpoints}
                  hitSlop={8}
                >
                  <IconSymbol name="arrow.up.arrow.down" size={16} color="#1cb89a" />
                </Pressable>
              )}
            </View>

            {/* Accessibility dropdown */}
            {prefsDropdownOpen ? (
              <View style={[styles.prefsDropdown, { backgroundColor: colors.surface, borderTopColor: colors.borderSubtle }]}>
                <Text style={[styles.prefsDropdownHint, { color: colors.textMuted }]}>How should the route handle floors?</Text>
                {(
                  [
                    { value: "none",             label: "No preference"    },
                    { value: "prefer_elevators", label: "Prefer elevators" },
                    { value: "elevators_only",   label: "Elevators only"   },
                    { value: "prefer_stairs",    label: "Prefer stairs"    },
                  ] as const
                ).map((opt) => (
                  <Pressable
                    key={opt.value}
                    style={styles.prefsDropdownRow}
                    onPress={() => setRouteMobilityOverride(opt.value)}
                  >
                    <View style={[styles.prefsRadio, { borderColor: colors.borderSubtle }, effectiveMobilityMode === opt.value && styles.prefsRadioSelected]}>
                      {effectiveMobilityMode === opt.value && <View style={styles.prefsRadioInner} />}
                    </View>
                    <Text style={[styles.prefsDropdownLabel, { color: colors.text }]}>{opt.label}</Text>
                  </Pressable>
                ))}
                <View style={styles.prefsDropdownNoteRow}>
                  <Text style={[styles.prefsDropdownRouteNote, { color: colors.placeholder }]}>For this route only. </Text>
                  <Pressable onPress={() => { setPrefsDropdownOpen(false); router.navigate("/settings" as never); }}>
                    <Text style={styles.prefsDropdownNoteLink}>Change permanently in Settings</Text>
                  </Pressable>
                </View>
              </View>
            ) : null}

            {/* Start + Preferences — always visible, Start disabled until both endpoints chosen */}
            <View style={[styles.navCardActions, { backgroundColor: colors.surface }]}>
              <Pressable
                style={[styles.navPrefsBtn, { backgroundColor: colors.surface }]}
                onPress={() => setPrefsDropdownOpen((v) => !v)}
              >
                <IconSymbol name="figure.walk" size={15} color="#1cb89a" />
                <Text style={styles.navPrefsBtnText}>Accessibility</Text>
              </Pressable>
              <Pressable
                style={[
                  styles.navStartBtn,
                  (!start || !place || isRouting) && styles.navStartBtnDisabled,
                ]}
                disabled={!start || !place || isRouting}
                onPress={() => {
                  setStepIndex(0);
                  setNavigationStarted(true);
                  setShowRoute(true);
                  shouldCenterOnNextRender.current = true;
                  keepCenteredSV.value = true;
                  setKeepCentered(true);
                }}
              >
                {isRouting ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <>
                    <Text style={styles.navStartBtnText}>Start</Text>
                    <IconSymbol name="arrow.right.to.line" size={16} color="#ffffff" />
                  </>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      ) : null}


    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  bootScreen: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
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
  navCard: {
    width: "100%",
    borderRadius: 18,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 14,
    elevation: 8,
  },
  navCardHeader: {
    backgroundColor: "#1cb89a",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  navCardTitle: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "700",
    letterSpacing: 0.3,
  },
  navCardClose: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.22)",
    alignItems: "center",
    justifyContent: "center",
  },
  navCardCloseText: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "700",
  },
  navCardBody: {
    flexDirection: "row",
    alignItems: "stretch",
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 14,
  },
  navSwapBtn: {
    alignSelf: "center",
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  navConnector: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 6,
    width: 14,
  },
  navConnectorDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: "#1cb89a",
    backgroundColor: "#ffffff",
  },
  navConnectorLine: {
    flex: 1,
    width: 2,
    backgroundColor: "#c3e8e0",
    marginVertical: 3,
  },
  navConnectorPin: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#1cb89a",
  },
  navFields: {
    flex: 1,
  },
  navField: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    gap: 8,
  },
  navFieldText: {
    flex: 1,
    fontSize: 15,
    fontWeight: "600",
  },
  navFieldPlaceholder: {
    fontWeight: "400",
  },
  navFieldDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: "#e8eef4",
  },
  prefsDropdown: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "#e8eef4",
  },
  prefsDropdownHint: {
    fontSize: 12,
    color: "#74b5a5",
    marginBottom: 8,
    lineHeight: 16,
  },
  prefsDropdownNoteRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    marginTop: 6,
  },
  prefsDropdownRouteNote: {
    fontSize: 11,
    color: "#b0bec5",
    fontStyle: "italic",
    lineHeight: 15,
  },
  prefsDropdownNoteLink: {
    fontSize: 11,
    color: "#1cb89a",
    fontStyle: "italic",
    lineHeight: 15,
    textDecorationLine: "underline",
  },
  prefsDropdownRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 7,
  },
  prefsDropdownLabel: {
    fontSize: 14,
    fontWeight: "500",
    color: "#0a3d30",
  },
  prefsRadio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: "#c8d6e5",
    alignItems: "center",
    justifyContent: "center",
  },
  prefsRadioSelected: {
    borderColor: "#1cb89a",
  },
  prefsRadioInner: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#1cb89a",
  },
  navCardActions: {
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 16,
    paddingBottom: 14,
    paddingTop: 4,
  },
  navPrefsBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: "#1cb89a",
  },
  navPrefsBtnText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#1cb89a",
  },
  navStartBtn: {
    flex: 2,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: "#1cb89a",
  },
  navStartBtnDisabled: {
    opacity: 0.45,
  },
  navStartBtnText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#ffffff",
  },
  navHint: {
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
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  loadingBadgeText: {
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
    alignItems: "center",
  },
  errorTitle: {
    color: "#6f1f1f",
    fontWeight: "700",
    textAlign: "center",
  },
  errorMessage: {
    color: "#792f2f",
    textAlign: "center",
  },
  reloadButton: {
    alignSelf: "center",
    backgroundColor: "#1cb89a",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  reloadButtonText: {
    color: "#ffffff",
    fontWeight: "700",
  },
  compassButton: {
    position: "absolute",
    bottom: 16,
    right: 14,
    zIndex: 10,
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  topRowLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flex: 1,
    marginRight: 8,
  },
  centeredMessage: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  mapsButton: {
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    flexShrink: 1,
  },
  mapsButtonText: {
    fontWeight: "700",
    fontSize: 13,
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    width: "100%",
  },
  searchBar: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  searchBarText: {
    flex: 1,
    fontSize: 15,
  },
  searchBarTextActive: {
    fontWeight: "600",
  },
  floorPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: "#1cb89a",
    shadowColor: "#1cb89a",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.12,
    shadowRadius: 3,
    elevation: 2,
  },
  floorPillText: {
    color: "#1cb89a",
    fontWeight: "700",
    fontSize: 13,
  },
  compassIcon: {
    width: 26,
    height: 26,
    resizeMode: "contain",
    tintColor: "#000000",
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
    borderRadius: 24,
    minWidth: 48,
    paddingHorizontal: 14,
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
  navPanelOverlay: {
    position: "absolute",
    left: 12,
    right: 12,
    zIndex: 10,
    gap: 8,
  },
});
