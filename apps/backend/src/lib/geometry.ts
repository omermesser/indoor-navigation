import type { Point } from "@indoor/map-types";

export const distanceBetween = (from: Point, to: Point): number => {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  return Math.hypot(dx, dy);
};
