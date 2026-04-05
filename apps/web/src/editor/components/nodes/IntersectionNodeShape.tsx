import { Circle, Line } from "react-konva";
import type { IntersectionNode } from "@indoor/map-types";

export const IntersectionNodeShape = ({
  node,
  fill,
  radius,
}: {
  node: IntersectionNode;
  fill: string;
  radius: number;
}) => {
  const innerRadius = Math.max(3, radius - 4);
  const crossLength = innerRadius * 0.7;

  return (
    <>
      {/* Outer circle (roundabout) */}
      <Circle
        x={0}
        y={0}
        radius={radius}
        fill={fill}
        name={`node-${node.kind}`}
        stroke="#ffffff"
        strokeWidth={2}
      />
      {/* Inner circle (center) */}
      <Circle
        x={0}
        y={0}
        radius={innerRadius}
        fill="#ffffff"
        listening={false}
      />
      {/* Horizontal line of plus */}
      <Line
        points={[-crossLength, 0, crossLength, 0]}
        stroke={fill}
        strokeWidth={1.5}
        name={`node-${node.kind}`}
        lineCap="round"
        listening={false}
      />
      {/* Vertical line of plus */}
      <Line
        points={[0, -crossLength, 0, crossLength]}
        stroke={fill}
        strokeWidth={1.5}
        name={`node-${node.kind}`}
        lineCap="round"
        listening={false}
      />
    </>
  );
};
