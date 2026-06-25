import { Group, Text, Rect } from "react-konva";
import type { JSX } from "react";
import type { KonvaEventObject } from "konva/lib/Node";
import type { MapNode } from "@indoor/map-types";
import { getNodeFillColor } from "../constants/colors";
import { nodeShapes } from "./nodes";

const extractNodeText = (node: MapNode): string | undefined => {
  let value: string | undefined;

  switch (node.kind) {
    case "portal":
      value = node.data.label || node.data.portalKind;
      break;
    case "poi":
      value = node.data.label;
      break;
    default:
      value = undefined;
      break;
  }

  return value && value.trim() ? value : undefined;
};

type Props = {
  node: MapNode;
  isSelected: boolean;
  isEdgeStart: boolean;
  isDisconnectedPortal?: boolean;
  draggable: boolean;
  onDragStart: (event: KonvaEventObject<DragEvent>) => void;
  onDragMove: (event: KonvaEventObject<DragEvent>) => void;
  onDragEnd: (event: KonvaEventObject<DragEvent>) => void;
  onClick: () => void;
};

export const NodeItem = ({
  node,
  isSelected,
  isEdgeStart,
  isDisconnectedPortal = false,
  draggable,
  onDragStart,
  onDragMove,
  onDragEnd,
  onClick,
}: Props) => {
  const radius = isEdgeStart ? 11 : 9;
  const fill = getNodeFillColor(isSelected, isEdgeStart, node.kind);
  const nodeText = extractNodeText(node);

  const ShapeComponent = nodeShapes[node.kind] as (props: {
    node: typeof node;
    fill: string;
    radius: number;
  }) => JSX.Element;

  return (
    <Group
      x={node.position.x}
      y={node.position.y}
      draggable={draggable}
      onDragStart={onDragStart}
      onDragMove={onDragMove}
      onDragEnd={onDragEnd}
      onClick={onClick}
    >
      <ShapeComponent node={node} fill={fill} radius={radius} />
      {nodeText ? (
        <Text
          x={12}
          y={-18}
          text={nodeText}
          fill="#0f172a"
          fontSize={13}
          listening={false}
        />
      ) : null}
      {node.hasQr ? (
        <Rect
          x={radius - 6}
          y={-radius - 4}
          width={10}
          height={10}
          cornerRadius={2}
          fill="#2563eb"
          stroke="#ffffff"
          strokeWidth={1.5}
          listening={false}
          shadowColor="rgba(0,0,0,0.2)"
          shadowBlur={2}
          shadowOffset={{ x: 0, y: 1 }}
        />
      ) : null}
      {isDisconnectedPortal ? (
        <Text
          x={node.hasQr ? radius + 6 : radius - 4}
          y={-radius - 10}
          text="⚠"
          fill="#ea580c"
          fontSize={16}
          fontStyle="bold"
          listening={false}
          stroke="#ffffff"
          strokeWidth={2.5}
          fillAfterStrokeEnabled
        />
      ) : null}
    </Group>
  );
};
