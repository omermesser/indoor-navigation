import type { FloorMap, NavigationRoute, PortalNode } from "@indoor/map-types";
import { Canvas, Circle, Group, Line, Path, Rect } from "@shopify/react-native-skia";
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
}

interface SkiaMapCanvasProps {
  width: number;
  height: number;
  floorMap: FloorMap | null;
  /** Source(floor-px) → screen transform, as reanimated shared values. */
  transform: MapTransform;
  /**
   * Initial fit scale. Skia stroke/pin sizes are divided by it so they read well
   * at the default zoom while still scaling with the map.
   */
  baseScale: number;
  route?: NavigationRoute | null;
  pinPlace?: PinTarget | null;
  startPin?: PinTarget | null;
  /** Portal node id to highlight as the floor-transition point for this floor. */
  highlightPortalId?: string | null;
  /** Floor-px position of the user's current location during navigation. */
  userLocation?: { x: number; y: number } | null;
  /** Direction the user is heading, as atan2(dy, dx) in floor-px space. 0 = east. */
  userDirectionAngle?: number;
}

type Position = { x: number; y: number };
type RoomLabel = {
  id: string;
  cx: number;
  cy: number;
  text: string;
  lineCount: number;
  height: number;
};

// Room labels are drawn at a constant on-screen size (readable, upright).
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

// Classic teardrop navigation pin whose tip sits exactly on (x, y).
function MapPin({
  x,
  y,
  color,
  r,
}: {
  x: number;
  y: number;
  color: string;
  r: number;
}) {
  const bulbCy = y - r * 1.6;
  const baseY = bulbCy + r * 0.25;
  const triangle = `M ${x} ${y} L ${x - r * 0.72} ${baseY} L ${x + r * 0.72} ${baseY} Z`;
  return (
    <>
      <Path path={triangle} color={color} />
      <Circle cx={x} cy={bulbCy} r={r} color={color} />
      <Circle cx={x} cy={bulbCy} r={r * 0.42} color="#ffffff" />
    </>
  );
}

// Positions a child at the transformed screen point of a source anchor, but
// applies translate ONLY — so text/icons stay upright and constant-size while
// the map rotates and zooms underneath them.
function UprightMarker({
  transform,
  ax,
  ay,
  width,
  height,
  directionAngle,
  children,
}: {
  transform: MapTransform;
  ax: number;
  ay: number;
  width: number;
  height: number;
  /** atan2(dy,dx) floor-space direction. When set, rotates the child to face that direction. */
  directionAngle?: number;
  children: ReactNode;
}) {
  const { scale, angle, tx, ty } = transform;
  const style = useAnimatedStyle(() => {
    const cos = Math.cos(angle.value);
    const sin = Math.sin(angle.value);
    const sx = scale.value * (cos * ax - sin * ay) + tx.value;
    const sy = scale.value * (sin * ax + cos * ay) + ty.value;
    // Icon image points up (−Y). To face atan2-angle α in floor space after map
    // rotation θ: screen rotation = α + θ + π/2 (the π/2 offsets icon's default up).
    const rotRad = directionAngle !== undefined
      ? directionAngle + angle.value + Math.PI / 2
      : 0;
    return {
      transform: [
        { translateX: sx - width / 2 },
        { translateY: sy - height / 2 },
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

  // Whole-scene transform for map geometry (UI thread, no React re-render).
  const groupTransform = useDerivedValue(() => [
    { translateX: tx.value },
    { translateY: ty.value },
    { rotate: angle.value },
    { scale: scale.value },
  ]);
  // Cancels the scene rotation for the nav pins so they keep pointing down.
  const counterRotate = useDerivedValue(() => [{ rotate: -angle.value }]);

  // Inverse of the base fit scale: Skia sizes authored in screen px look right
  // at the initial zoom and then scale with the map.
  const k = baseScale > 0 ? 1 / baseScale : 1;

  const { roomLabels, hasContent, routePathString, portalMarkers, startCenter, endCenter, boundary } =
    useMemo(() => {
      const nodes = floorMap?.nodes ?? [];
      const rooms = floorMap?.rooms ?? [];
      const walls = floorMap?.walls ?? [];

      if (nodes.length === 0 && rooms.length === 0 && walls.length === 0) {
        return {
          roomLabels: [] as RoomLabel[],
          hasContent: false,
          routePathString: null as string | null,
          portalMarkers: [] as { id: string; position: Position; portalKind: string }[],
          startCenter: null as Position | null,
          endCenter: null as Position | null,
          boundary: null as Position[] | null,
        };
      }

      const nodeLookup = new Map(nodes.map((n) => [n.id, n.position]));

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
          return null;
        }
        if (pin.kind === "poi" && pin.nodeId) return nodeLookup.get(pin.nodeId) ?? null;
        return null;
      };
      // Pins are per-floor: the green start pin shows only on the start floor and
      // the red destination pin only on the destination floor. They are NOT derived
      // from the route endpoints — on an intermediate floor those endpoints are
      // transition portals, not the real origin/destination.
      const startCenter = centerFor(startPin);
      const endCenter = centerFor(pinPlace);

      const maxChars = Math.max(
        4,
        Math.floor((ROOM_LABEL_MAX_WIDTH - 12) / (ROOM_LABEL_FONT * ROOM_LABEL_CHAR_WIDTH_FACTOR)),
      );
      const roomLabels = rooms
        .map((room): RoomLabel | null => {
          const outline = room.outline ?? [];
          if (!room.name || outline.length < 3) return null;
          const xs = outline.map((p) => p.x);
          const ys = outline.map((p) => p.y);
          const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
          const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
          const normalized = room.name.trim().replace(/\s+/g, " ");
          let lines = buildWrappedLines(normalized.split(" "), maxChars) ?? [normalized];
          if (lines.length > ROOM_LABEL_MAX_LINES) lines = lines.slice(0, ROOM_LABEL_MAX_LINES);
          return {
            id: room.id,
            cx,
            cy,
            text: lines.join("\n"),
            lineCount: lines.length,
            height: lines.length * ROOM_LABEL_LINE_HEIGHT + 6,
          };
        })
        .filter((label): label is RoomLabel => label !== null);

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

      return { roomLabels, hasContent: true, routePathString, portalMarkers, startCenter, endCenter, boundary };
    }, [floorMap, route, pinPlace, startPin]);

  const rooms = floorMap?.rooms ?? [];
  const walls = floorMap?.walls ?? [];
  const stroke = 2 * k;
  const routeStroke = 4 * k;
  const pinR = 9 * k;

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

          {/* Nav pins ride the scene transform but counter-rotate so they keep
              pointing down. */}
          {startCenter ? (
            <Group origin={startCenter} transform={counterRotate}>
              <MapPin x={startCenter.x} y={startCenter.y} color="#16a34a" r={pinR} />
            </Group>
          ) : null}
          {endCenter ? (
            <Group origin={endCenter} transform={counterRotate}>
              <MapPin x={endCenter.x} y={endCenter.y} color="#dc2626" r={pinR} />
            </Group>
          ) : null}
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

        {roomLabels.map((label) => (
          <UprightMarker
            key={label.id}
            transform={transform}
            ax={label.cx}
            ay={label.cy}
            width={ROOM_LABEL_MAX_WIDTH}
            height={label.height}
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
});
