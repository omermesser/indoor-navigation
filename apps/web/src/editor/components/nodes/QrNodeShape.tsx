import { Rect } from "react-konva";
import type { QrNode } from "@indoor/map-types";

export const QrNodeShape = ({
  node,
  fill,
  radius,
}: {
  node: QrNode;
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
