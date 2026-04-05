import { Line } from "react-konva";
import type { PoiNode } from "@indoor/map-types";

export const PoiNodeShape = ({
  node,
  fill,
  radius,
}: {
  node: PoiNode;
  fill: string;
  radius: number;
}) => {
  return (
    <Line
      points={[0, -radius, radius, radius, -radius, radius]}
      closed
      fill={fill}
      name={`node-${node.kind}`}
      stroke="#ffffff"
      strokeWidth={2}
      lineJoin="round"
    />
  );
};
