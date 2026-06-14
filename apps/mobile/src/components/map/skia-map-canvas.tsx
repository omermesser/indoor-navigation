import type { FloorMap, NavigationRoute, PortalNode } from "@indoor/map-types";
import { Canvas, Circle, Line, Path, Rect } from "@shopify/react-native-skia";
import { useMemo } from "react";
import { Image, StyleSheet, Text, View } from "react-native";

interface SkiaMapCanvasProps {
  width: number;
  height: number;
  contentWidth?: number;
  contentHeight?: number;
  fitWidth?: number;
  fitHeight?: number;
  floorMap: FloorMap | null;
  zoom?: number;
  rotation?: number;
  route?: NavigationRoute | null;
  pinPlace?: { id: string; kind: "room" | "poi"; nodeId?: string } | null;
}

type Position = { x: number; y: number };
type LabelFrame = { x: number; y: number; width: number; height: number };
type RoomLabel = {
  id: string;
  text: string;
  frame: LabelFrame;
  fontSize: number;
  lineHeight: number;
  lineCount: number;
};
type FloorBoundary = Position[];

const PADDING = 18;
const ROOM_LABEL_FONT_SIZE = 11;
const ROOM_LABEL_MIN_FONT_SIZE = 6;
const ROOM_LABEL_FONT_STEP = 0.25;
const ROOM_LABEL_CHAR_WIDTH_FACTOR = 0.63;
const ROOM_LABEL_HORIZONTAL_INSET = 18;
const ROOM_LABEL_VERTICAL_INSET = 10;

function rotatePointAroundCenter(
  point: Position,
  center: Position,
  angleRadians: number,
): Position {
  const cos = Math.cos(angleRadians);
  const sin = Math.sin(angleRadians);
  const dx = point.x - center.x;
  const dy = point.y - center.y;

  return {
    x: center.x + dx * cos - dy * sin,
    y: center.y + dx * sin + dy * cos,
  };
}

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

function fitRoomLabel(
  name: string,
  frameWidth: number,
  frameHeight: number,
  zoom: number,
): Omit<RoomLabel, "id" | "frame"> | null {
  const normalized = name.trim().replace(/\s+/g, " ");

  if (!normalized) {
    return null;
  }

  const words = normalized.split(" ");

  const maxFontSize = ROOM_LABEL_FONT_SIZE * zoom;
  const minFontSize = Math.max(4, ROOM_LABEL_MIN_FONT_SIZE * zoom);
  const fontStep = Math.max(0.1, ROOM_LABEL_FONT_STEP * zoom);

  for (
    let fontSize = maxFontSize;
    fontSize >= minFontSize;
    fontSize -= fontStep
  ) {
    const lineHeight = Math.max(9, Math.round(fontSize * 1.22));
    const maxLines = Math.max(
      1,
      Math.floor(
        Math.max(frameHeight - ROOM_LABEL_VERTICAL_INSET, 1) / lineHeight,
      ),
    );
    const maxCharsPerLine = Math.max(
      1,
      Math.floor(
        Math.max(frameWidth - ROOM_LABEL_HORIZONTAL_INSET, 1) /
          (fontSize * ROOM_LABEL_CHAR_WIDTH_FACTOR),
      ),
    );
    const lines = buildWrappedLines(words, maxCharsPerLine);

    if (!lines || lines.length > maxLines) {
      continue;
    }

    return {
      text: lines.join("\n"),
      fontSize,
      lineHeight,
      lineCount: lines.length,
    };
  }

  return null;
}

export default function SkiaMapCanvas({
  width,
  height,
  contentWidth,
  contentHeight,
  fitWidth,
  fitHeight,
  floorMap,
  zoom = 1,
  rotation = 0,
  route = null,
  pinPlace = null,
}: SkiaMapCanvasProps) {
  const { transform, roomLabels, floorBoundary, hasContent, nodeLookup, routePositions, routePathString, portalMarkers, pinCircle } =
    useMemo(() => {
      const nodes = floorMap?.nodes ?? [];
      const roomPoints = (floorMap?.rooms ?? []).flatMap(
        (room) => room.outline ?? [],
      );
      const wallPoints = (floorMap?.walls ?? []).flatMap((wall) => wall.points);
      const graphPoints = nodes.map((node) => ({
        x: node.position.x,
        y: node.position.y,
      }));
      const allPoints = [...graphPoints, ...roomPoints, ...wallPoints];

      if (allPoints.length === 0) {
        return {
          transform: (position: Position): Position => position,
          roomLabels: [] as RoomLabel[],
          floorBoundary: [] as FloorBoundary,
          hasContent: false,
          nodeLookup: new Map<string, Position>(),
          routePositions: [] as Position[],
          routePathString: null as string | null,
          portalMarkers: [] as { id: string; position: Position; portalKind: string }[],
          pinCircle: null as { cx: number; cy: number; r: number } | null,
        };
      }

      const xs = allPoints.map((point) => point.x);
      const ys = allPoints.map((point) => point.y);
      const minX = Math.min(...xs);
      const maxX = Math.max(...xs);
      const minY = Math.min(...ys);
      const maxY = Math.max(...ys);

      const mapWidthExtent = Math.max(maxX - minX, 1);
      const mapHeightExtent = Math.max(maxY - minY, 1);
      const shouldRotateToPortrait = mapWidthExtent > mapHeightExtent;
      const projectedWidth = shouldRotateToPortrait
        ? mapHeightExtent
        : mapWidthExtent;
      const projectedHeight = shouldRotateToPortrait
        ? mapWidthExtent
        : mapHeightExtent;
      const frameWidth = Math.max(contentWidth ?? width, 1);
      const frameHeight = Math.max(contentHeight ?? height, 1);
      const targetWidth = fitWidth ?? width;
      const targetHeight = fitHeight ?? height;
      const availableWidth = Math.max(targetWidth - PADDING * 2, 1);
      const availableHeight = Math.max(targetHeight - PADDING * 2, 1);
      const scale = Math.min(
        availableWidth / projectedWidth,
        availableHeight / projectedHeight,
      );
      const effectiveScale = scale * zoom;
      const offsetX = (frameWidth - projectedWidth * effectiveScale) / 2;
      const offsetY = (frameHeight - projectedHeight * effectiveScale) / 2;
      const contentCenter = {
        x: offsetX + (projectedWidth * effectiveScale) / 2,
        y: offsetY + (projectedHeight * effectiveScale) / 2,
      };

      const rawTransform = (position: Position): Position => {
        const normalizedX = position.x - minX;
        const normalizedY = position.y - minY;
        let x: number;
        let y: number;

        if (shouldRotateToPortrait) {
          x = offsetX + normalizedY * effectiveScale;
          y = offsetY + (mapWidthExtent - normalizedX) * effectiveScale;
        } else {
          x = offsetX + normalizedX * effectiveScale;
          y = offsetY + normalizedY * effectiveScale;
        }

        return rotation === 0
          ? { x, y }
          : rotatePointAroundCenter({ x, y }, contentCenter, rotation);
      };

      const rotatedBoundsPoints = [
        { x: minX, y: minY },
        { x: maxX, y: minY },
        { x: maxX, y: maxY },
        { x: minX, y: maxY },
        ...roomPoints,
        ...wallPoints,
        ...graphPoints,
      ].map(rawTransform);

      const rotatedXs = rotatedBoundsPoints.map((point) => point.x);
      const rotatedYs = rotatedBoundsPoints.map((point) => point.y);
      const minRotatedX = Math.min(...rotatedXs);
      const minRotatedY = Math.min(...rotatedYs);
      const maxRotatedX = Math.max(...rotatedXs);
      const maxRotatedY = Math.max(...rotatedYs);
      const rotatedWidth = Math.max(maxRotatedX - minRotatedX, 1);
      const rotatedHeight = Math.max(maxRotatedY - minRotatedY, 1);
      const layoutShift = {
        x: (width - rotatedWidth) / 2 - minRotatedX,
        y: (height - rotatedHeight) / 2 - minRotatedY,
      };

      const transform = (position: Position): Position => {
        const transformed = rawTransform(position);

        return {
          x: transformed.x + layoutShift.x,
          y: transformed.y + layoutShift.y,
        };
      };

      const roomLabels = (floorMap?.rooms ?? [])
        .map((room) => {
          const outline = room.outline ?? [];

          if (!room.name || outline.length < 3) {
            return null;
          }

          const transformedOutline = outline.map(transform);
          const labelXs = transformedOutline.map((point) => point.x);
          const labelYs = transformedOutline.map((point) => point.y);
          const minLabelX = Math.min(...labelXs);
          const maxLabelX = Math.max(...labelXs);
          const minLabelY = Math.min(...labelYs);
          const maxLabelY = Math.max(...labelYs);
          const inset = 4;
          const labelWidth = Math.max(maxLabelX - minLabelX - inset * 2, 0);
          const labelHeight = Math.max(maxLabelY - minLabelY - inset * 2, 0);

          if (labelWidth < 12 || labelHeight < 10) {
            return null;
          }

          const fittedLabel = fitRoomLabel(
            room.name,
            labelWidth,
            labelHeight,
            zoom,
          );

          if (!fittedLabel) {
            return null;
          }

          return {
            id: room.id,
            text: fittedLabel.text,
            frame: {
              x: minLabelX + inset,
              y: minLabelY + inset,
              width: labelWidth,
              height: labelHeight,
            },
            fontSize: fittedLabel.fontSize,
            lineHeight: fittedLabel.lineHeight,
            lineCount: fittedLabel.lineCount,
          };
        })
        .filter((label): label is RoomLabel => Boolean(label));

      const floorBoundary = [
        transform({ x: minX, y: minY }),
        transform({ x: maxX, y: minY }),
        transform({ x: maxX, y: maxY }),
        transform({ x: minX, y: maxY }),
      ];

      const nodeLookup = new Map(
        nodes.map((node) => [
          node.id,
          transform({ x: node.position.x, y: node.position.y }),
        ]),
      );

      const routePositions = (route?.nodeIds ?? [])
        .map((id) => nodeLookup.get(id))
        .filter((pos): pos is Position => pos !== undefined);

      const routePathString =
        routePositions.length >= 2
          ? routePositions
              .map((pos, i) => `${i === 0 ? "M" : "L"} ${pos.x} ${pos.y}`)
              .join(" ")
          : null;

      const portalMarkers = (floorMap?.nodes ?? [])
        .filter((node): node is PortalNode => node.kind === "portal")
        .flatMap((node) => {
          const pos = nodeLookup.get(node.id);
          if (!pos) return [];
          return [{ id: node.id, position: pos, portalKind: node.data.portalKind }];
        });

      let pinCircle: { cx: number; cy: number; r: number } | null = null;
      if (pinPlace) {
        if (pinPlace.kind === "room") {
          const room = (floorMap?.rooms ?? []).find((r) => r.id === pinPlace.id);
          const outline = room?.outline ?? [];
          if (outline.length > 0) {
            const pts = outline.map(transform);
            const xs = pts.map((p) => p.x);
            const ys = pts.map((p) => p.y);
            const minLx = Math.min(...xs);
            const maxLx = Math.max(...xs);
            const minLy = Math.min(...ys);
            const maxLy = Math.max(...ys);
            const w = maxLx - minLx;
            const h = maxLy - minLy;
            pinCircle = {
              cx: (minLx + maxLx) / 2,
              cy: (minLy + maxLy) / 2,
              r: Math.min(w, h) / 2 + 4,
            };
          }
        } else if (pinPlace.kind === "poi" && pinPlace.nodeId) {
          const pos = nodeLookup.get(pinPlace.nodeId);
          if (pos) {
            pinCircle = { cx: pos.x, cy: pos.y, r: 12 };
          }
        }
      }

      return {
        transform,
        roomLabels,
        floorBoundary,
        hasContent: true,
        nodeLookup,
        routePositions,
        routePathString,
        portalMarkers,
        pinCircle,
      };
    }, [
      contentHeight,
      contentWidth,
      fitHeight,
      fitWidth,
      floorMap,
      height,
      rotation,
      route,
      width,
      zoom,
      pinPlace,
    ]);

  return (
    <View style={[styles.container, { width, height }]}>
      <Canvas style={styles.canvas}>
        <Rect x={0} y={0} width={width} height={height} color="#ffffff" />

        {(floorMap?.rooms ?? []).map((room) => {
          const outline = room.outline ?? [];

          if (outline.length < 2) {
            return null;
          }

          const transformedOutline = outline.map(transform);

          return transformedOutline.map((point, index) => {
            const nextPoint =
              transformedOutline[(index + 1) % transformedOutline.length];

            return (
              <Line
                key={`${room.id}-${index}`}
                p1={point}
                p2={nextPoint}
                color="#d9e7f7"
                style="stroke"
                strokeWidth={2}
              />
            );
          });
        })}

        {(floorMap?.walls ?? []).map((wall) => {
          if (wall.points.length < 2) {
            return null;
          }

          const first = transform(wall.points[0]);
          const second = transform(wall.points[1]);

          return (
            <Line
              key={wall.id}
              p1={first}
              p2={second}
              color={wall.isBlocking ? "#223449" : "#89a0ba"}
              style="stroke"
              strokeWidth={2}
            />
          );
        })}

        {routePathString !== null ? (
          <Path
            path={routePathString}
            color="#2563eb"
            style="stroke"
            strokeWidth={4}
            strokeCap="round"
            strokeJoin="round"
          />
        ) : null}

        {routePositions.length >= 1 ? (
          <Circle cx={routePositions[0].x} cy={routePositions[0].y} r={7} color="#16a34a" />
        ) : null}

        {routePositions.length >= 2 ? (
          <Circle
            cx={routePositions[routePositions.length - 1].x}
            cy={routePositions[routePositions.length - 1].y}
            r={7}
            color="#dc2626"
          />
        ) : null}

        {pinCircle ? (
          <Circle
            cx={pinCircle.cx}
            cy={pinCircle.cy}
            r={pinCircle.r}
            color="#ef4444"
            style="stroke"
            strokeWidth={3}
          />
        ) : null}

        {floorBoundary.map((point, index) => {
          const nextPoint = floorBoundary[(index + 1) % floorBoundary.length];

          return (
            <Line
              key={`floor-boundary-${index}`}
              p1={point}
              p2={nextPoint}
              color="#4e647d"
              style="stroke"
              strokeWidth={2}
            />
          );
        })}
      </Canvas>

      <View pointerEvents="none" style={styles.labelsLayer}>
        {portalMarkers.map((marker) => (
          <View
            key={marker.id}
            style={[
              styles.portalMarker,
              {
                left: marker.position.x - 14,
                top: marker.position.y - 14,
                backgroundColor:
                  marker.portalKind === "elevator"
                    ? "#1d4ed8"
                    : marker.portalKind === "stairs"
                      ? "#7c3aed"
                      : "#374151",
              },
            ]}
          >
            <Image
              source={
                marker.portalKind === "elevator"
                  ? require("../../../assets/images/elevator-icon.png")
                  : require("../../../assets/images/stairs-icon.png")
              }
              style={styles.portalMarkerIcon}
            />
          </View>
        ))}

        {roomLabels.map((label) => (
          <View
            key={label.id}
            style={[
              styles.roomLabelFrame,
              {
                left: label.frame.x,
                top: label.frame.y,
                width: label.frame.width,
                height: label.frame.height,
              },
            ]}
          >
            <Text
              numberOfLines={label.lineCount}
              style={[
                styles.roomLabelText,
                {
                  fontSize: label.fontSize,
                  lineHeight: label.lineHeight,
                },
              ]}
            >
              {label.text}
            </Text>
          </View>
        ))}
      </View>

      {!hasContent ? <View style={styles.emptyOverlay} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#eef3f9",
  },
  canvas: {
    flex: 1,
  },
  labelsLayer: {
    ...StyleSheet.absoluteFillObject,
  },
  roomLabelFrame: {
    position: "absolute",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 3,
  },
  roomLabelText: {
    textAlign: "center",
    fontWeight: "600",
    color: "#223449",
    backgroundColor: "rgba(255, 255, 255, 0.8)",
    borderRadius: 6,
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  emptyOverlay: {
    ...StyleSheet.absoluteFillObject,
  },
  portalMarker: {
    position: "absolute",
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  portalMarkerIcon: {
    width: 18,
    height: 18,
    resizeMode: "contain",
    tintColor: "#ffffff",
  },
});
