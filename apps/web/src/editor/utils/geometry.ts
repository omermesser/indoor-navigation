import type { Point } from "@indoor/map-types";

export const toFlatPoints = (points: Point[]): number[] =>
  points.flatMap((point) => [point.x, point.y]);

export const distanceBetween = (from: Point, to: Point): number => {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  return Math.hypot(dx, dy);
};

export const polygonAreaInPixels = (points: Point[]): number => {
  if (points.length < 3) {
    return 0;
  }

  let sum = 0;
  for (let i = 0; i < points.length; i += 1) {
    const current = points[i];
    const next = points[(i + 1) % points.length];
    sum += current.x * next.y - next.x * current.y;
  }

  return Math.abs(sum) / 2;
};
