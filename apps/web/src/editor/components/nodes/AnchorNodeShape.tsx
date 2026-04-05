import { Rect } from "react-konva";
import type { AnchorNode } from "@indoor/map-types";

export const AnchorNodeShape = ({
  node,
  fill,
  radius,
}: {
  node: AnchorNode;
  fill: string;
  radius: number;
}) => {
  const size = radius * 2;

  return (
    <Rect
      x={-radius}
      y={-radius}
      width={size}
      height={size}
      cornerRadius={3}
      fill={fill}
      name={`node-${node.kind}`}
      stroke="#ffffff"
      strokeWidth={2}
    />
  );
};
