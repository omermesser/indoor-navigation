import { Circle, Group, Text } from "react-konva";
import type { KonvaEventObject } from "konva/lib/Node";
import type { MapNode } from "@indoor/map-types";
import { getNodeFillColor } from "../constants/colors";

type Props = {
  node: MapNode;
  isSelected: boolean;
  isEdgeStart: boolean;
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
  draggable,
  onDragStart,
  onDragMove,
  onDragEnd,
  onClick,
}: Props) => (
  <Group>
    <Circle
      x={node.position.x}
      y={node.position.y}
      radius={isEdgeStart ? 11 : 9}
      fill={getNodeFillColor(isSelected, isEdgeStart)}
      stroke="#ffffff"
      strokeWidth={2}
      draggable={draggable}
      onDragStart={onDragStart}
      onDragMove={onDragMove}
      onDragEnd={onDragEnd}
      onClick={onClick}
    />
    <Text
      x={node.position.x + 12}
      y={node.position.y - 18}
      text={node.label}
      fill="#0f172a"
      fontSize={13}
      listening={false}
    />
  </Group>
);
