import { Group, Line, Text } from "react-konva";
import type { MapEdge, MapNode } from "@indoor/map-types";
import {
  getEdgeLabelColor,
  getEdgeStrokeColor,
  getEdgeStrokeWidth,
} from "../constants/colors";

type Props = {
  edge: MapEdge;
  from: MapNode;
  to: MapNode;
  isSelected: boolean;
  label: string;
  onSelect: () => void;
};

export const EdgeItem = ({
  edge,
  from,
  to,
  isSelected,
  label,
  onSelect,
}: Props) => {
  const midX = (from.position.x + to.position.x) / 2;
  const midY = (from.position.y + to.position.y) / 2;

  return (
    <Group>
      <Line
        points={[
          from.position.x,
          from.position.y,
          to.position.x,
          to.position.y,
        ]}
        stroke={getEdgeStrokeColor(isSelected)}
        strokeWidth={getEdgeStrokeWidth(edge, isSelected)}
        tension={edge.geometry?.tension ?? 0}
        onClick={onSelect}
      />
      <Text
        text={label}
        x={midX + 8}
        y={midY - 14}
        fontSize={13}
        fill={getEdgeLabelColor(isSelected)}
        listening={false}
      />
    </Group>
  );
};
