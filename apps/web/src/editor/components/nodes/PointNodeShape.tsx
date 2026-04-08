import { Circle } from "react-konva";
import type { PointNode } from "@indoor/map-types";

export const PointNodeShape = ({
  node,
  fill,
  radius,
}: {
  node: PointNode;
  fill: string;
  radius: number;
}) => {
  const pointRadius = Math.max(3, Math.round(radius * 0.4));

  return (
    <Circle
      x={0}
      y={0}
      radius={pointRadius}
      fill={fill}
      name={`node-${node.kind}`}
      stroke="#ffffff"
      strokeWidth={1.5}
    />
  );
};
