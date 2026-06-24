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
      {isDisconnectedPortal ? (
        <Text
          x={radius - 2}
          y={-radius - 16}
          text="⚠"
          fill="#d97706"
          fontSize={15}
          fontStyle="bold"
          listening={false}
        />
      ) : null}
      {node.hasQr ? (
        <Rect
          x={radius - 1}
          y={-radius - 9}
          width={8}
          height={8}
          cornerRadius={1.5}
          fill="#2563eb"
          stroke="#ffffff"
          strokeWidth={1}
          listening={false}
        />
      ) : null}
    </Group>
  );
};
