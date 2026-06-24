import type { FloorMap, NavigationRoute, PortalNode } from "@indoor/map-types";
import {
  Canvas,
  Circle,
  Group,
  Line,
  Path,
  Rect,
} from "@shopify/react-native-skia";
import { type ReactNode, useMemo } from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import { useTheme } from "@/src/hooks/use-theme";
import Animated, {
  useAnimatedStyle,
  useDerivedValue,
  type SharedValue,
} from "react-native-reanimated";

export interface MapTransform {
  scale: SharedValue<number>;
  angle: SharedValue<number>;
  tx: SharedValue<number>;
  ty: SharedValue<number>;
}

interface PinTarget {
  id: string;
  kind: "room" | "poi";
  nodeId?: string;
  name?: string;
}

interface SkiaMapCanvasProps {
  width: number;
  height: number;
  floorMap: FloorMap | null;
  transform: MapTransform;
  baseScale: number;
  route?: NavigationRoute | null;
  pinPlace?: PinTarget | null;
  startPin?: PinTarget | null;
  highlightPortalId?: string | null;
  userLocation?: { x: number; y: number } | null;
  userDirectionAngle?: number;
}

type Position = { x: number; y: number };
type NodeLabel = {
  id: string;
  cx: number;
  cy: number;
  text: string;
  lineCount: number;
  height: number;
};

const ROOM_LABEL_FONT = 12;
const ROOM_LABEL_LINE_HEIGHT = 15;
const ROOM_LABEL_CHAR_WIDTH_FACTOR = 0.6;
const ROOM_LABEL_MAX_WIDTH = 132;
const ROOM_LABEL_MAX_LINES = 3;
const PORTAL_SIZE = 28;
const PORTAL_ICON = 18;
const USER_LOCATION_SIZE = 40;

function buildWrappedLines(
  words: string[],
  maxCharsPerLine: number,
): string[] | null {
  const lines: string[] = [];
  let currentLine = "";

  for (const word of words) {
    if (word.length > maxCharsPerLine) {
      return null;
    }

    if (!currentLine) {
      currentLine = word;
      continue;
    }

    const candidate = `${currentLine} ${word}`;
    if (candidate.length <= maxCharsPerLine) {
      currentLine = candidate;
      continue;
    }

    lines.push(currentLine);
    currentLine = word;
  }

  if (currentLine) {
    lines.push(currentLine);
  }

  return lines;
}

// Pure React Native CSS Teardrop Pin
function CSSMapPin({ color }: { color: string }) {
  const PIN_SIZE = 24;
  return (
    <View
      style={{
        width: PIN_SIZE,
        height: PIN_SIZE,
        backgroundColor: color,
        borderTopLeftRadius: PIN_SIZE / 2,
        borderTopRightRadius: PIN_SIZE / 2,
        borderBottomLeftRadius: PIN_SIZE / 2,
        borderBottomRightRadius: 0,
        transform: [{ rotate: "45deg" }],
        alignItems: "center",
        justifyContent: "center",
        borderWidth: 1.5,
        borderColor: "#ffffff",
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 3,
        elevation: 4,
      }}
    >
      <View
        style={{
          width: PIN_SIZE * 0.35,
          height: PIN_SIZE * 0.35,
          borderRadius: PIN_SIZE,
          backgroundColor: "#ffffff",
        }}
      />
    </View>
  );
}

function UprightMarker({
  transform,
  ax,
  ay,
  width,
  height,
  directionAngle,
  offsetY = 0,
  children,
}: {
  transform: MapTransform;
  ax: number;
  ay: number;
  width: number;
  height: number;
  directionAngle?: number;
  offsetY?: number;
  children: ReactNode;
}) {
  const { scale, angle, tx, ty } = transform;
  const style = useAnimatedStyle(() => {
    const cos = Math.cos(angle.value);
    const sin = Math.sin(angle.value);
    const sx = scale.value * (cos * ax - sin * ay) + tx.value;
    const sy = scale.value * (sin * ax + cos * ay) + ty.value;
    const rotRad =
      directionAngle !== undefined
        ? directionAngle + angle.value + Math.PI / 2
        : 0;
    return {
      transform: [
        { translateX: sx - width / 2 },
        { translateY: sy - height / 2 + (offsetY ?? 0) },
        { rotate: `${rotRad}rad` },
      ],
    };
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.marker, { width, height }, style]}
    >
      {children}
    </Animated.View>
  );
}

export default function SkiaMapCanvas({
  width,
  height,
  floorMap,
  transform,
  baseScale,
  route = null,
  pinPlace = null,
  startPin = null,
  highlightPortalId = null,
  userLocation = null,
  userDirectionAngle = 0,
}: SkiaMapCanvasProps) {
  const { scheme } = useTheme();
  const dark = scheme === "dark";

  const mapBg          = dark ? "#1a2420" : "#ffffff";
  const roomLine       = dark ? "#2e4a42" : "#d9e7f7";
  const wallBlocking   = dark ? "#6aaa96" : "#223449";
  const wallSoft       = dark ? "#3a5a50" : "#89a0ba";
  const boundaryColor  = dark ? "#4a8070" : "#4e647d";
  const labelText      = dark ? "#c0dcd4" : "#223449";
  const labelBg        = dark ? "rgba(22,35,32,0.88)" : "rgba(255,255,255,0.82)";

  const { scale, angle, tx, ty } = transform;

  const groupTransform = useDerivedValue(() => [
    { translateX: tx.value },
    { translateY: ty.value },
    { rotate: angle.value },
    { scale: scale.value },
  ]);
  const k = baseScale > 0 ? 1 / baseScale : 1;

  const {
    poiLabels,
    hasContent,
    routePathString,
    portalMarkers,
    startCenter,
    endCenter,
    boundary,
  } = useMemo(() => {
    const nodes = floorMap?.nodes ?? [];
    const rooms = floorMap?.rooms ?? [];
    const walls = floorMap?.walls ?? [];

    if (nodes.length === 0 && rooms.length === 0 && walls.length === 0) {
      return {
        poiLabels: [] as NodeLabel[],
        hasContent: false,
        routePathString: null as string | null,
        portalMarkers: [] as {
          id: string;
          position: Position;
          portalKind: string;
        }[],
        startCenter: null as Position | null,
        endCenter: null as Position | null,
        boundary: null as Position[] | null,
      };
    }

    const nodeLookup = new Map(nodes.map((n) => [n.id, n.position]));
      
    const poiPositionByName = new Map<string, Position>();
    for (const n of nodes) {
      if (n.kind === "poi" && n.data.label) {
        poiPositionByName.set(n.data.label.trim().toLowerCase(), n.position);
      }
    }

    const routePositions = (route?.nodeIds ?? [])
      .map((id) => nodeLookup.get(id))
      .filter((p): p is Position => p !== undefined);
    const routePathString =
      routePositions.length >= 2
        ? routePositions
            .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`)
            .join(" ")
        : null;

    const portalMarkers = nodes
      .filter((n): n is PortalNode => n.kind === "portal")
      .map((n) => ({ id: n.id, position: n.position, portalKind: n.data.portalKind }));

    const centerFor = (pin: PinTarget | null): Position | null => {
      if (!pin) return null;
      if (pin.kind === "room") {
        if (pin.name) {
          const pos = poiPositionByName.get(pin.name.trim().toLowerCase());
          if (pos) return pos;
        }
        const room = rooms.find((r) => r.id === pin.id);
        const outline = room?.outline ?? [];
        if (outline.length > 0) {
          const xs = outline.map((p) => p.x);
          const ys = outline.map((p) => p.y);
          return {
            x: (Math.min(...xs) + Math.max(...xs)) / 2,
            y: (Math.min(...ys) + Math.max(...ys)) / 2,
          };
        }
      }
      if (pin.nodeId) {
        const pos = nodeLookup.get(pin.nodeId);
        if (pos) return pos;
      }
      return null;
    };
      
    const startCenter = centerFor(startPin);
    const endCenter = centerFor(pinPlace);

    const maxChars = Math.max(
      4,
      Math.floor((ROOM_LABEL_MAX_WIDTH - 12) / (ROOM_LABEL_FONT * ROOM_LABEL_CHAR_WIDTH_FACTOR)),
    );

    const poiLabels = nodes
      .filter((n): n is import("@indoor/map-types").PoiNode => n.kind === "poi")
      .map((poi): NodeLabel | null => {
        if (!poi.data.label) return null;
          
        const cx = poi.position.x;
        const cy = poi.position.y;
          
        // Don't draw background text if a pin is covering this exact POI coordinate
        if (startCenter && cx === startCenter.x && cy === startCenter.y) return null;
        if (endCenter && cx === endCenter.x && cy === endCenter.y) return null;

        const normalized = poi.data.label.trim().replace(/\s+/g, " ");
        let lines = buildWrappedLines(normalized.split(" "), maxChars) ?? [normalized];
        if (lines.length > ROOM_LABEL_MAX_LINES) lines = lines.slice(0, ROOM_LABEL_MAX_LINES);
        return {
          id: poi.id,
          cx,
          cy,
          text: lines.join("\n"),
          lineCount: lines.length,
          height: lines.length * ROOM_LABEL_LINE_HEIGHT + 6,
        };
      })
      .filter((label): label is NodeLabel => label !== null);

    const allPoints: Position[] = [
      ...nodes.map((n) => n.position),
      ...rooms.flatMap((r) => r.outline ?? []),
      ...walls.flatMap((w) => w.points),
    ];
    const xs = allPoints.map((p) => p.x);
    const ys = allPoints.map((p) => p.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const boundary: Position[] = [
      { x: minX, y: minY },
      { x: maxX, y: minY },
      { x: maxX, y: maxY },
      { x: minX, y: maxY },
    ];

    return {
      poiLabels,
      hasContent: true,
      routePathString,
      portalMarkers,
      startCenter,
      endCenter,
      boundary,
    };
  }, [floorMap, route, pinPlace, startPin]);

  const rooms = floorMap?.rooms ?? [];
  const walls = floorMap?.walls ?? [];
  const stroke = 2 * k;
  const routeStroke = 4 * k;

  return (
    <View style={[styles.container, { width, height, backgroundColor: mapBg }]}>
      <Canvas style={styles.canvas}>
        <Rect x={0} y={0} width={width} height={height} color={mapBg} />
        <Group transform={groupTransform}>
          {rooms.map((room) => {
            const outline = room.outline ?? [];
            if (outline.length < 2) return null;
            return outline.map((point, index) => {
              const next = outline[(index + 1) % outline.length];
              return (
                <Line
                  key={`${room.id}-${index}`}
                  p1={point}
                  p2={next}
                  color={roomLine}
                  style="stroke"
                  strokeWidth={stroke}
                />
              );
            });
          })}

          {walls.map((wall) => {
            if (wall.points.length < 2) return null;
            return (
              <Line
                key={wall.id}
                p1={wall.points[0]}
                p2={wall.points[1]}
                color={wall.isBlocking ? wallBlocking : wallSoft}
                style="stroke"
                strokeWidth={stroke}
              />
            );
          })}

          {routePathString !== null ? (
            <Path
              path={routePathString}
              color="#2563eb"
              style="stroke"
              strokeWidth={routeStroke}
              strokeCap="round"
              strokeJoin="round"
            />
          ) : null}

          {boundary
            ? boundary.map((point, index) => {
                const next = boundary[(index + 1) % boundary.length];
                return (
                  <Line
                    key={`floor-boundary-${index}`}
                    p1={point}
                    p2={next}
                    color={boundaryColor}
                    style="stroke"
                    strokeWidth={stroke}
                  />
                );
              })
            : null}
        </Group>
      </Canvas>

      {/* Upright, constant-size labels & icons positioned on the map. */}
      <View pointerEvents="none" style={styles.labelsLayer}>
        {portalMarkers.map((marker) => (
          <UprightMarker
            key={marker.id}
            transform={transform}
            ax={marker.position.x}
            ay={marker.position.y}
            width={PORTAL_SIZE}
            height={PORTAL_SIZE}
          >
            <View
              style={[
                styles.portalMarker,
                {
                  backgroundColor:
                    marker.portalKind === "elevator"
                      ? "#1d4ed8"
                      : marker.portalKind === "escalator"
                        ? "#059669"
                        : marker.portalKind === "stairs"
                          ? "#7c3aed"
                          : "#374151",
                },
                marker.id === highlightPortalId
                  ? { borderWidth: 3, borderColor: "#f59e0b" }
                  : null,
              ]}
            >
              <Image
                source={
                  marker.portalKind === "elevator"
                    ? require("../../../assets/images/elevator-icon.png")
                    : marker.portalKind === "escalator"
                      ? require("../../../assets/images/escalator-icon.png")
                      : require("../../../assets/images/stairs-icon.png")
                }
                resizeMode="contain"
                style={styles.portalIcon}
              />
            </View>
          </UprightMarker>
        ))}

        {userLocation ? (
          <UprightMarker
            transform={transform}
            ax={userLocation.x}
            ay={userLocation.y}
            width={USER_LOCATION_SIZE}
            height={USER_LOCATION_SIZE}
            directionAngle={userDirectionAngle}
          >
            <Image
              source={require("../../../assets/images/self-location-icon.png")}
              resizeMode="contain"
              style={styles.userLocationIcon}
            />
          </UprightMarker>
        ) : null}

        {startCenter ? (
          <UprightMarker
            transform={transform}
            ax={startCenter.x}
            ay={startCenter.y}
            width={24}
            height={24}
            offsetY={-17} // Shift up so the tip (which is ~17px below center) touches the anchor
          >
            <CSSMapPin color="#16a34a" />
            {startPin?.name ? (
              <View style={styles.pinTextContainer}>
                <Text style={[styles.pinText, { color: "#16a34a" }]}>
                  {startPin.name}
                </Text>
              </View>
            ) : null}
          </UprightMarker>
        ) : null}

        {endCenter ? (
          <UprightMarker
            transform={transform}
            ax={endCenter.x}
            ay={endCenter.y}
            width={24}
            height={24}
            offsetY={-17}
          >
            <CSSMapPin color="#dc2626" />
            {pinPlace?.name ? (
              <View style={styles.pinTextContainer}>
                <Text style={[styles.pinText, { color: "#dc2626" }]}>
                  {pinPlace.name}
                </Text>
              </View>
            ) : null}
          </UprightMarker>
        ) : null}

        {poiLabels.map((label) => (
          <UprightMarker
            key={label.id}
            transform={transform}
            ax={label.cx}
            ay={label.cy}
            width={ROOM_LABEL_MAX_WIDTH}
            height={label.height}
            offsetY={0} // Text sits perfectly dead center on the floor coordinate
          >
            <Text numberOfLines={label.lineCount} style={[styles.roomLabelText, { color: labelText, backgroundColor: labelBg }]}>
              {label.text}
            </Text>
          </UprightMarker>
        ))}
      </View>

      {!hasContent ? <View style={styles.emptyOverlay} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  canvas: {
    flex: 1,
  },
  labelsLayer: {
    ...StyleSheet.absoluteFillObject,
  },
  marker: {
    position: "absolute",
    left: 0,
    top: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  roomLabelText: {
    textAlign: "center",
    fontWeight: "600",
    fontSize: ROOM_LABEL_FONT,
    lineHeight: ROOM_LABEL_LINE_HEIGHT,
    borderRadius: 6,
    paddingHorizontal: 4,
    paddingVertical: 2,
    overflow: "hidden",
  },
  emptyOverlay: {
    ...StyleSheet.absoluteFillObject,
  },
  portalMarker: {
    width: PORTAL_SIZE,
    height: PORTAL_SIZE,
    borderRadius: PORTAL_SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
  },
  portalIcon: {
    width: PORTAL_ICON,
    height: PORTAL_ICON,
    tintColor: "#ffffff",
  },
  userLocationIcon: {
    width: USER_LOCATION_SIZE,
    height: USER_LOCATION_SIZE,
  },
  pinTextContainer: {
    position: "absolute",
    left: 28, // Just outside the 24px pin
    top: -100, // Expand generously so it can vertically center many lines
    bottom: -100,
    justifyContent: "center",
    paddingLeft: 4,
    width: 150,
  },
  pinText: {
    textAlign: "left",
    fontWeight: "700",
    fontSize: 14,
    elevation: 4,
    textShadowColor: "rgba(255, 255, 255, 0.9)",
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 4,
  },
});
