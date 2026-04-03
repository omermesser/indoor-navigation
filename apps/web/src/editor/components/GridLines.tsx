import { Line } from "react-konva";
import type { Point } from "@indoor/map-types";
import type { GridVisibility } from "../types";
import { getGridPalette } from "../constants/colors";
import { generateGridLines } from "../utils/grid";

type Props = {
  stageWidth: number;
  stageHeight: number;
  scale: number;
  position: Point;
  metersPerPixel: number;
  visibility: GridVisibility;
};

export const GridLines = ({
  stageWidth,
  stageHeight,
  scale,
  position,
  metersPerPixel,
  visibility,
}: Props) => {
  const palette = getGridPalette(visibility);

  return generateGridLines(
    stageWidth,
    stageHeight,
    scale,
    position,
    metersPerPixel,
  ).map((line, idx) => (
    <Line
      key={`grid-${idx}`}
      points={[line.x1, line.y1, line.x2, line.y2]}
      stroke={line.isMain ? palette.mainColor : palette.minorColor}
      strokeWidth={line.isMain ? palette.mainWidth : palette.minorWidth}
      listening={false}
    />
  ));
};
