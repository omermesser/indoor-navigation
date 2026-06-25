import { Line } from "react-konva";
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
    <Line
      points={[0, -radius, radius, 0, 0, radius, -radius, 0]}
      closed
      fill={fill}
      name={`node-${node.kind}`}
      stroke="#ffffff"
      strokeWidth={2}
      lineJoin="round"
    />
  );
};
