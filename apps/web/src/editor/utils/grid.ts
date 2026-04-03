import type { Point } from "@indoor/map-types";

export type GridLine = {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  isMain: boolean;
};

export const generateGridLines = (
  stageWidth: number,
  stageHeight: number,
  scale: number,
  position: Point,
  metersPerPixel: number,
): GridLine[] => {
  const pixelsPerMeter = 1 / metersPerPixel;
  const lines: GridLine[] = [];

  const left = -position.x / scale;
  const top = -position.y / scale;
  const right = left + stageWidth / scale;
  const bottom = top + stageHeight / scale;

  const startX = Math.floor(left / pixelsPerMeter) * pixelsPerMeter;
  for (let x = startX; x <= right; x += pixelsPerMeter) {
    lines.push({
      x1: x,
      y1: top,
      x2: x,
      y2: bottom,
      isMain: Math.abs((x / pixelsPerMeter) % 5) < 0.1,
    });
  }

  const startY = Math.floor(top / pixelsPerMeter) * pixelsPerMeter;
  for (let y = startY; y <= bottom; y += pixelsPerMeter) {
    lines.push({
      x1: left,
      y1: y,
      x2: right,
      y2: y,
      isMain: Math.abs((y / pixelsPerMeter) % 5) < 0.1,
    });
  }

  return lines;
};
