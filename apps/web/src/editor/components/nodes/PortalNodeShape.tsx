import { Circle } from "react-konva";
import type { PortalNode } from "@indoor/map-types";

export const PortalNodeShape = ({
  node,
  fill,
  radius,
}: {
  node: PortalNode;
  fill: string;
  radius: number;
}) => {
  return (
    <Circle
      x={0}
      y={0}
      radius={radius}
      fill={fill}
      name={`node-${node.kind}`}
      stroke="#ffffff"
      strokeWidth={2}
    />
  );
};
