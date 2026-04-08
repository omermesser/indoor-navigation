import type { Point } from "@indoor/map-types";

export const snapPointToGridWithOffset = (
  point: Point,
  metersPerPixel: number,
): Point => {
  // Grid spacing: 1 meter in world pixel coordinates
  const pixelsPerMeter = 1 / Math.max(metersPerPixel, 0.001);
  const gridSpacing = pixelsPerMeter;

  // Snap directly to grid multiples in world space
  return {
    x: Math.round(point.x / gridSpacing) * gridSpacing,
    y: Math.round(point.y / gridSpacing) * gridSpacing,
  };
};
