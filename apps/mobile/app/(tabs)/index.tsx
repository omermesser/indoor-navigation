import { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";

import SkiaMapCanvas from "@/src/components/map/skia-map-canvas";
import { useMapBootstrap } from "@/src/hooks/use-map-bootstrap";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useSelectedPlace } from "@/src/context/selected-place-context";
import { findRoute } from "@indoor/algorithms";

const MIN_ZOOM = 0.7;
const MAX_ZOOM = 2.5;
const ZOOM_STEP = 0.2;

const ACTIVE_ZOOM_BUTTON_COLOR = "#174c8f";
const DISABLED_ZOOM_BUTTON_COLOR = "#9aaec4";

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function getRotatedBounds(
  sourceWidth: number,
  sourceHeight: number,
  angleRadians: number,
): { width: number; height: number } {
  const absCos = Math.abs(Math.cos(angleRadians));
  const absSin = Math.abs(Math.sin(angleRadians));

  return {
    width: Math.ceil(sourceWidth * absCos + sourceHeight * absSin),
    height: Math.ceil(sourceWidth * absSin + sourceHeight * absCos),
  };
}

export default function HomeScreen() {
  const router = useRouter();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { status, errorMessage, floorMap, floors, floor, reload, selectFloor } = useMapBootstrap();
  const { place, setPlace, start, setStart } = useSelectedPlace();
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [showRoute, setShowRoute] = useState(true);
  const [floorPickerVisible, setFloorPickerVisible] = useState(false);
  const [pinPlace, setPinPlace] = useState<{ id: string; kind: "room" | "poi"; nodeId?: string } | null>(null);
  const mapVerticalScrollRef = useRef<ScrollView>(null);
  const mapHorizontalScrollRef = useRef<ScrollView>(null);
  const mapViewportRef = useRef<View>(null);
  const zoomRef = useRef(1);
  const rotationRef = useRef(0);
  const pinchStartZoomRef = useRef(1);
  const pinchLastZoomRef = useRef(1);
  const rotateStartRef = useRef(0);
  const isPinchingRef = useRef(false);
  const isRotatingRef = useRef(false);
  const wasScrollableRef = useRef(false);
  const horizontalOffsetRef = useRef(0);
  const verticalOffsetRef = useRef(0);
  const viewportWindowOffsetRef = useRef({ x: 0, y: 0 });

  const canvasWidth = useMemo(() => {
    return Math.max(300, Math.round(width * 0.9));
  }, [width]);

  const canvasHeight = useMemo(() => {
    const availableHeight = Math.max(height - insets.top - insets.bottom, 300);
    return Math.round(availableHeight * 0.82);
  }, [height, insets.bottom, insets.top]);

  const isZoomedBeyondFit = zoom > 1.001;
  const renderedCanvasWidth = useMemo(() => {
    return Math.round(canvasWidth * Math.max(zoom, 1));
  }, [canvasWidth, zoom]);
  const renderedCanvasHeight = useMemo(() => {
    return Math.round(canvasHeight * Math.max(zoom, 1));
  }, [canvasHeight, zoom]);
  const rotatedBounds = useMemo(() => {
    return getRotatedBounds(
      renderedCanvasWidth,
      renderedCanvasHeight,
      rotation,
    );
  }, [renderedCanvasHeight, renderedCanvasWidth, rotation]);
  const scrollContentWidth = useMemo(() => {
    return Math.max(canvasWidth, rotatedBounds.width);
  }, [canvasWidth, rotatedBounds.width]);
  const scrollContentHeight = useMemo(() => {
    return Math.max(canvasHeight, rotatedBounds.height);
  }, [canvasHeight, rotatedBounds.height]);
  const isScrollableHorizontally = scrollContentWidth > canvasWidth + 0.5;
  const isScrollableVertically = scrollContentHeight > canvasHeight + 0.5;
  const isContentScrollable =
    isScrollableHorizontally || isScrollableVertically;

  useEffect(() => {
    zoomRef.current = zoom;
  }, [zoom]);

  useEffect(() => {
    rotationRef.current = rotation;
  }, [rotation]);

  // Switch to the correct floor when a place is selected
  useEffect(() => {
    if (!place) {
      setPinPlace(null);
      return;
    }
    const targetFloor = floors.find((f) => f.id === place.floorId);
    if (targetFloor && floor?.id !== place.floorId) {
      selectFloor(targetFloor);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [place]);

  // When a starting point is selected, jump to its floor and reset zoom so the
  // green start marker is immediately visible on the map.
  useEffect(() => {
    if (!start) return;
    const targetFloor = floors.find((f) => f.id === start.floorId);
    if (targetFloor && floor?.id !== start.floorId) {
      selectFloor(targetFloor);
    }
    setZoom(1);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [start]);

  // Show the destination marker once its floor is loaded. It persists until the
  // user clears the navigation (the ✕ in the From/To bar).
  useEffect(() => {
    if (!place || status !== "success" || !floorMap || floor?.id !== place.floorId) return;

    const exists =
      place.kind === "room"
        ? floorMap.rooms.some((r) => r.id === place.id)
        : place.kind === "poi" && !!place.nodeId
          ? floorMap.nodes.some((n) => n.id === place.nodeId)
          : false;

    if (!exists) return;

    setPinPlace({ id: place.id, kind: place.kind, nodeId: place.nodeId });
    setZoom(1);
    mapHorizontalScrollRef.current?.scrollTo({ x: 0, animated: false });
    mapVerticalScrollRef.current?.scrollTo({ y: 0, animated: false });
    horizontalOffsetRef.current = 0;
    verticalOffsetRef.current = 0;
    wasScrollableRef.current = false;
  }, [place, status, floorMap, floor]);

  const pinchGesture = useMemo(() => {
    return Gesture.Pinch()
      .runOnJS(true)
      .onBegin(() => {
        isPinchingRef.current = true;
        pinchStartZoomRef.current = zoomRef.current;
        pinchLastZoomRef.current = zoomRef.current;
      })
      .onUpdate((event) => {
        const startZoom = pinchStartZoomRef.current;
        const previousZoom = pinchLastZoomRef.current;
        const nextZoom = clamp(startZoom * event.scale, MIN_ZOOM, MAX_ZOOM);

        const previousScale = Math.max(previousZoom, 1);
        const nextScale = Math.max(nextZoom, 1);
        const localFocalX = clamp(
          event.focalX - viewportWindowOffsetRef.current.x,
          0,
          canvasWidth,
        );
        const localFocalY = clamp(
          event.focalY - viewportWindowOffsetRef.current.y,
          0,
          canvasHeight,
        );
        const nextWidth = canvasWidth * nextScale;
        const nextHeight = canvasHeight * nextScale;
        const rotatedNextBounds = getRotatedBounds(
          nextWidth,
          nextHeight,
          rotationRef.current,
        );
        const ratio = previousScale > 0 ? nextScale / previousScale : 1;

        const contentX = horizontalOffsetRef.current + localFocalX;
        const contentY = verticalOffsetRef.current + localFocalY;
        const unclampedTargetX = contentX * ratio - localFocalX;
        const unclampedTargetY = contentY * ratio - localFocalY;
        const maxOffsetX = Math.max(
          Math.max(rotatedNextBounds.width, canvasWidth) - canvasWidth,
          0,
        );
        const maxOffsetY = Math.max(
          Math.max(rotatedNextBounds.height, canvasHeight) - canvasHeight,
          0,
        );
        const targetOffsetX = clamp(unclampedTargetX, 0, maxOffsetX);
        const targetOffsetY = clamp(unclampedTargetY, 0, maxOffsetY);

        const canScrollX = maxOffsetX > 0.5;
        const canScrollY = maxOffsetY > 0.5;

        if (mapHorizontalScrollRef.current && canScrollX) {
          mapHorizontalScrollRef.current.scrollTo({
            x: targetOffsetX,
            animated: false,
          });
          horizontalOffsetRef.current = targetOffsetX;
        }

        if (mapVerticalScrollRef.current && canScrollY) {
          mapVerticalScrollRef.current.scrollTo({
            y: targetOffsetY,
            animated: false,
          });
          verticalOffsetRef.current = targetOffsetY;
        }

        if (!canScrollX) {
          horizontalOffsetRef.current = 0;
        }

        if (!canScrollY) {
          verticalOffsetRef.current = 0;
        }

        pinchLastZoomRef.current = nextZoom;
        wasScrollableRef.current = canScrollX || canScrollY;
        setZoom(nextZoom);
      })
      .onFinalize(() => {
        isPinchingRef.current = false;
      });
  }, [canvasHeight, canvasWidth]);

  const rotationGesture = useMemo(() => {
    return Gesture.Rotation()
      .runOnJS(true)
      .onBegin(() => {
        isRotatingRef.current = true;
        rotateStartRef.current = rotationRef.current;
      })
      .onUpdate((event) => {
        const nextRotation = rotateStartRef.current + event.rotation;
        setRotation(nextRotation);
      })
      .onFinalize(() => {
        isRotatingRef.current = false;
      });
  }, []);

  const mapGesture = useMemo(() => {
    return Gesture.Simultaneous(pinchGesture, rotationGesture);
  }, [pinchGesture, rotationGesture]);

  useEffect(() => {
    mapViewportRef.current?.measureInWindow((x, y) => {
      viewportWindowOffsetRef.current = { x, y };
    });
  }, [canvasHeight, canvasWidth, insets.top, insets.bottom, width, height]);

  useEffect(() => {
    if (!mapVerticalScrollRef.current || !mapHorizontalScrollRef.current) {
      return;
    }

    if (isPinchingRef.current || isRotatingRef.current) {
      return;
    }

    if (!isContentScrollable) {
      mapHorizontalScrollRef.current.scrollTo({ x: 0, animated: false });
      mapVerticalScrollRef.current.scrollTo({ y: 0, animated: false });
      horizontalOffsetRef.current = 0;
      verticalOffsetRef.current = 0;
      wasScrollableRef.current = false;
      return;
    }

    if (wasScrollableRef.current) {
      return;
    }

    const centeredOffsetX = Math.max((scrollContentWidth - canvasWidth) / 2, 0);
    const centeredOffset = Math.max(
      (scrollContentHeight - canvasHeight) / 2,
      0,
    );
    mapHorizontalScrollRef.current.scrollTo({
      x: centeredOffsetX,
      animated: false,
    });
    horizontalOffsetRef.current = centeredOffsetX;
    mapVerticalScrollRef.current.scrollTo({
      y: centeredOffset,
      animated: false,
    });
    verticalOffsetRef.current = centeredOffset;
    wasScrollableRef.current = true;
  }, [
    canvasHeight,
    canvasWidth,
    isContentScrollable,
    scrollContentHeight,
    scrollContentWidth,
  ]);

  // Compute the navigation route on-device from the selected start + destination.
  // Same-floor only for now — multi-floor routing comes later.
  // Kept as state + effect (with an isRouting flag) so a loading state is ready
  // for when pathfinding becomes asynchronous.
  const [computedRoute, setComputedRoute] =
    useState<ReturnType<typeof findRoute>>(null);
  const [isRouting, setIsRouting] = useState(false);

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
    const sameFloor =
      !!floorMap &&
      !!start &&
      !!place &&
      start.floorId === floorMap.floorId &&
      place.floorId === floorMap.floorId;

    if (!floorMap || !sameFloor || !fromId || !toId || fromId === toId) {
      setComputedRoute(null);
      setIsRouting(false);
      return;
    }

    setIsRouting(true);
    setComputedRoute(
      findRoute(floorMap.nodes, floorMap.edges, floorMap.rooms, fromId, toId),
    );
    setIsRouting(false);
  }, [floorMap, start, place]);

  // Show the selected start on the current floor (green marker), even before a
  // destination is chosen.
  const startPin = useMemo(() => {
    if (!start || !floorMap || start.floorId !== floorMap.floorId) return null;
    if (start.kind === "room") {
      return floorMap.rooms.some((r) => r.id === start.id)
        ? { id: start.id, kind: "room" as const }
        : null;
    }
    return start.nodeId && floorMap.nodes.some((n) => n.id === start.nodeId)
      ? { id: start.id, kind: "poi" as const, nodeId: start.nodeId }
      : null;
  }, [start, floorMap]);

  const isDifferentFloorNav =
    !!start && !!place && start.floorId !== place.floorId;

  const clearNavigation = () => {
    setStart(null);
    setPlace(null);
    setPinPlace(null);
  };

  const canZoomOut = zoom > MIN_ZOOM + 0.001;
  const canZoomIn = zoom < MAX_ZOOM - 0.001;
  const canResetZoom = Math.abs(zoom - 1) > 0.001;
  const canResetRotation = Math.abs(rotation) > 0.001;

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
          <Pressable
            style={[
              styles.zoomResetButton,
              {
                backgroundColor: showRoute
                  ? ACTIVE_ZOOM_BUTTON_COLOR
                  : DISABLED_ZOOM_BUTTON_COLOR,
              },
            ]}
            onPress={() => setShowRoute((prev) => !prev)}
          >
            <Text style={styles.zoomResetButtonText}>{showRoute ? "Hide Route" : "Show Route"}</Text>
          </Pressable>

          <Pressable
            style={styles.floorIndicator}
            onPress={() => setFloorPickerVisible(true)}
          >
            <Text style={styles.floorIndicatorText}>{floor?.name ?? "—"}</Text>
            <Text style={styles.floorIndicatorChevron}>▾</Text>
          </Pressable>

          <Pressable
            style={styles.searchButton}
            onPress={() => router.push("/search")}
          >
            <IconSymbol name="magnifyingglass" size={18} color="#ffffff" />
          </Pressable>
        </View>

        <View style={styles.navBar}>
          <View style={styles.navRows}>
            <Pressable
              style={styles.navRow}
              onPress={() =>
                router.push({ pathname: "/search", params: { mode: "start" } })
              }
            >
              <Text style={styles.navLabel}>From</Text>
              <Text
                style={[styles.navValue, !start && styles.navValuePlaceholder]}
                numberOfLines={1}
              >
                {start?.name ?? "Choose starting point"}
              </Text>
            </Pressable>
            <View style={styles.navDivider} />
            <Pressable
              style={styles.navRow}
              onPress={() => router.push("/search")}
            >
              <Text style={styles.navLabel}>To</Text>
              <Text
                style={[styles.navValue, !place && styles.navValuePlaceholder]}
                numberOfLines={1}
              >
                {place?.name ?? "Choose destination"}
              </Text>
            </Pressable>
          </View>
          {(start || place) && (
            <Pressable
              style={styles.navClearButton}
              hitSlop={8}
              onPress={clearNavigation}
            >
              <Text style={styles.navClearText}>✕</Text>
            </Pressable>
          )}
        </View>

        {isDifferentFloorNav ? (
          <View style={styles.navHint}>
            <Text style={styles.navHintText}>
              Start and destination are on different floors — multi-floor
              routing is coming soon.
            </Text>
          </View>
        ) : null}

        {status === "loading" ? (
          <View style={styles.loadingBadge}>
            <ActivityIndicator size="small" color="#174c8f" />
            <Text style={styles.loadingBadgeText}>Loading map data...</Text>
          </View>
        ) : null}

        {isRouting ? (
          <View style={styles.loadingBadge}>
            <ActivityIndicator size="small" color="#174c8f" />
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
      </View>

      <View style={styles.mapContainer}>
        <View style={styles.compassOverlay}>
          <Pressable
            disabled={!canZoomIn}
            hitSlop={8}
            onPress={() =>
              setZoom((currentZoom) =>
                clamp(currentZoom + ZOOM_STEP, MIN_ZOOM, MAX_ZOOM),
              )
            }
          >
            <Text style={[styles.overlayZoomText, { opacity: canZoomIn ? 1 : 0.35 }]}>+</Text>
          </Pressable>

          <Pressable
            disabled={!canZoomOut}
            hitSlop={8}
            onPress={() =>
              setZoom((currentZoom) =>
                clamp(currentZoom - ZOOM_STEP, MIN_ZOOM, MAX_ZOOM),
              )
            }
          >
            <Text style={[styles.overlayZoomText, { opacity: canZoomOut ? 1 : 0.35 }]}>−</Text>
          </Pressable>

          <Pressable
            disabled={!canResetRotation && !canResetZoom}
            hitSlop={8}
            style={{ opacity: canResetRotation || canResetZoom ? 1 : 0.45 }}
            onPress={() => { setRotation(0); setZoom(1); }}
          >
            <Image
              source={require("../../assets/images/cardinal-point.png")}
              style={styles.rotateResetIcon}
            />
          </Pressable>
        </View>
        <GestureDetector gesture={mapGesture}>
          <View
            ref={mapViewportRef}
            style={[
              styles.mapViewport,
              { width: canvasWidth, height: canvasHeight },
            ]}
            onLayout={() => {
              mapViewportRef.current?.measureInWindow((x, y) => {
                viewportWindowOffsetRef.current = { x, y };
              });
            }}
          >
            <ScrollView
              ref={mapHorizontalScrollRef}
              style={styles.mapHorizontalScroll}
              horizontal
              scrollEventThrottle={16}
              onScroll={(event) => {
                horizontalOffsetRef.current = event.nativeEvent.contentOffset.x;
              }}
              contentContainerStyle={[
                styles.mapHorizontalContent,
                { width: scrollContentWidth },
              ]}
              scrollEnabled={isScrollableHorizontally}
              showsHorizontalScrollIndicator={isScrollableHorizontally}
              showsVerticalScrollIndicator={false}
              bounces={isScrollableHorizontally}
              alwaysBounceHorizontal={isScrollableHorizontally}
            >
              <ScrollView
                ref={mapVerticalScrollRef}
                style={[styles.mapScroll, { width: scrollContentWidth }]}
                scrollEventThrottle={16}
                onScroll={(event) => {
                  verticalOffsetRef.current = event.nativeEvent.contentOffset.y;
                }}
                contentContainerStyle={[
                  styles.mapScrollContent,
                  {
                    minHeight: scrollContentHeight,
                    width: scrollContentWidth,
                  },
                ]}
                scrollEnabled={isScrollableVertically}
                showsVerticalScrollIndicator={isScrollableVertically}
                showsHorizontalScrollIndicator={false}
                bounces={isScrollableVertically}
                alwaysBounceVertical={isScrollableVertically}
              >
                <View
                  style={[
                    styles.rotatedMapFrame,
                    {
                      width: rotatedBounds.width,
                      height: rotatedBounds.height,
                      marginLeft: Math.max(
                        (scrollContentWidth - rotatedBounds.width) / 2,
                        0,
                      ),
                      marginTop: Math.max(
                        (scrollContentHeight - rotatedBounds.height) / 2,
                        0,
                      ),
                    },
                  ]}
                >
                  <SkiaMapCanvas
                    width={rotatedBounds.width}
                    height={rotatedBounds.height}
                    contentWidth={renderedCanvasWidth}
                    contentHeight={renderedCanvasHeight}
                    fitWidth={canvasWidth}
                    fitHeight={canvasHeight}
                    floorMap={floorMap}
                    zoom={zoom}
                    rotation={rotation}
                    route={showRoute ? computedRoute : null}
                    pinPlace={pinPlace}
                    startPin={startPin}
                  />
                </View>
              </ScrollView>
            </ScrollView>
          </View>
        </GestureDetector>
      </View>

      <Modal
        visible={floorPickerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setFloorPickerVisible(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setFloorPickerVisible(false)}
        >
          <View style={styles.floorPickerSheet}>
            <Text style={styles.floorPickerTitle}>Select Floor</Text>
            {floors.map((f) => (
              <Pressable
                key={f.id}
                style={[
                  styles.floorPickerItem,
                  f.id === floor?.id && styles.floorPickerItemActive,
                ]}
                onPress={() => {
                  selectFloor(f);
                  setFloorPickerVisible(false);
                }}
              >
                <Text
                  style={[
                    styles.floorPickerItemText,
                    f.id === floor?.id && styles.floorPickerItemTextActive,
                  ]}
                >
                  {f.name}
                </Text>
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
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
    backgroundColor: "#eef3f9",
  },
  mapHorizontalScroll: {
    flex: 1,
  },
  mapHorizontalContent: {
    alignItems: "flex-start",
  },
  mapScroll: {
    flex: 1,
  },
  mapScrollContent: {
    alignItems: "flex-start",
  },
  rotatedMapFrame: {
    alignItems: "center",
    justifyContent: "center",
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
    color: "#9aaec4",
    textTransform: "uppercase",
  },
  navValue: {
    flex: 1,
    fontSize: 15,
    fontWeight: "600",
    color: "#15273d",
  },
  navValuePlaceholder: {
    color: "#9aaec4",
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
    backgroundColor: "#eef3f9",
    alignItems: "center",
    justifyContent: "center",
  },
  navClearText: {
    color: "#174c8f",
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
    color: "#244768",
    fontSize: 14,
  },
  errorBadge: {
    maxWidth: 260,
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
    backgroundColor: "#174c8f",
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
    color: "#15273d",
    lineHeight: 30,
    textAlign: "center",
  },
  zoomResetButton: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
  },
  zoomResetButtonText: {
    color: "#ffffff",
    fontWeight: "700",
  },
  compassOverlay: {
    position: "absolute",
    bottom: 12,
    left: 12,
    zIndex: 10,
    alignItems: "center",
    gap: 8,
  },
  searchButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: ACTIVE_ZOOM_BUTTON_COLOR,
    alignItems: "center",
    justifyContent: "center",
  },
  rotateResetIcon: {
    width: 22,
    height: 22,
    resizeMode: "contain",
  },
  floorIndicator: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#174c8f",
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
  },
  floorIndicatorText: {
    color: "#ffffff",
    fontWeight: "700",
  },
  floorIndicatorChevron: {
    color: "#ffffff",
    fontSize: 10,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "center",
    alignItems: "center",
  },
  floorPickerSheet: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    padding: 16,
    minWidth: 220,
    gap: 4,
  },
  floorPickerTitle: {
    fontWeight: "700",
    fontSize: 16,
    color: "#15273d",
    marginBottom: 8,
  },
  floorPickerItem: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 10,
  },
  floorPickerItemActive: {
    backgroundColor: "#e8f0fb",
  },
  floorPickerItemText: {
    color: "#15273d",
    fontWeight: "600",
  },
  floorPickerItemTextActive: {
    color: "#174c8f",
  },
});
