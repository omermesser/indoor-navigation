import type { GraphEdge, GraphNode } from "@indoor/map-types";
import {
  Canvas,
  Circle,
  Image as SkiaImage,
  Line,
  Rect,
  useImage,
} from "@shopify/react-native-skia";
import { useMemo } from "react";
import { StyleSheet, View } from "react-native";

interface SkiaMapCanvasProps {
  width: number;
  height: number;
  mapImageUrl?: string;
  nodes: GraphNode[];
  edges: GraphEdge[];
}

type Position = { x: number; y: number };

const PADDING = 24;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export default function SkiaMapCanvas({
  width,
  height,
  mapImageUrl,
  nodes,
  edges,
}: SkiaMapCanvasProps) {
  const image = useImage(mapImageUrl);

  const { nodeLookup, hasGraph } = useMemo(() => {
    const hasNodes = nodes.length > 0;

    if (!hasNodes) {
      return {
        nodeLookup: new Map<string, Position>(),
        hasGraph: false,
        transform: (position: Position): Position => position,
      };
    }

    const xs = nodes.map((node) => node.x);
    const ys = nodes.map((node) => node.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);

    const graphWidth = Math.max(maxX - minX, 1);
    const graphHeight = Math.max(maxY - minY, 1);

    const availableWidth = Math.max(width - PADDING * 2, 1);
    const availableHeight = Math.max(height - PADDING * 2, 1);
    const scale = Math.min(
      availableWidth / graphWidth,
      availableHeight / graphHeight,
    );

    const offsetX = (width - graphWidth * scale) / 2;
    const offsetY = (height - graphHeight * scale) / 2;

    const transform = (position: Position): Position => ({
      x: offsetX + (position.x - minX) * scale,
      y: offsetY + (position.y - minY) * scale,
    });

    const nodeLookup = new Map<string, Position>(
      nodes.map((node) => [node.id, transform({ x: node.x, y: node.y })]),
    );

    return {
      nodeLookup,
      hasGraph: true,
      transform,
    };
  }, [height, nodes, width]);

  return (
    <View style={[styles.container, { width, height }]}>
      <Canvas style={styles.canvas}>
        <Rect x={0} y={0} width={width} height={height} color="#eef3f9" />

        {image ? (
          <SkiaImage
            image={image}
            x={0}
            y={0}
            width={width}
            height={height}
            fit="cover"
          />
        ) : null}

        {edges.map((edge) => {
          const from = nodeLookup.get(edge.fromNodeId);
          const to = nodeLookup.get(edge.toNodeId);

          if (!from || !to) {
            return null;
          }

          return (
            <Line
              key={edge.id}
              p1={from}
              p2={to}
              color="#1f3c5a"
              style="stroke"
              strokeWidth={3}
            />
          );
        })}

        {nodes.map((node) => {
          const position = nodeLookup.get(node.id);

          if (!position) {
            return null;
          }

          const radius = clamp(width * 0.012, 4, 8);
          const nodeColor = node.kind === "room" ? "#be6a15" : "#0f7a54";

          return (
            <Circle
              key={node.id}
              cx={position.x}
              cy={position.y}
              r={radius}
              color={nodeColor}
            />
          );
        })}
      </Canvas>

      {!hasGraph ? <View style={styles.emptyOverlay} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 14,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#ced8e2",
    backgroundColor: "#eef3f9",
  },
  canvas: {
    flex: 1,
  },
  emptyOverlay: {
    ...StyleSheet.absoluteFillObject,
  },
});
