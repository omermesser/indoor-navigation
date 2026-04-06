import { Shape } from "react-konva";
import type { Point } from "@indoor/map-types";
import { GRID_DOT_COLOR, GRID_DOT_RADIUS } from "../constants/colors";

type Props = {
  stageWidth: number;
  stageHeight: number;
  scale: number;
  position: Point;
  metersPerPixel: number;
};

export const GridLines = ({
  stageWidth,
  stageHeight,
  scale,
  position,
  metersPerPixel,
}: Props) => {
  const pixelsPerMeter = 1 / Math.max(metersPerPixel, 0.001);
  const baseSpacing = pixelsPerMeter;
  const screenSpacing = baseSpacing * scale;

  const step =
    screenSpacing < 5 ? 6 : screenSpacing < 8 ? 3 : screenSpacing < 12 ? 2 : 1;
  const renderSpacing = baseSpacing * step;

  return (
    <Shape
      listening={false}
      perfectDrawEnabled={false}
      sceneFunc={(context, shape) => {
        const left = -position.x / scale;
        const top = -position.y / scale;
        const right = left + stageWidth / scale;
        const bottom = top + stageHeight / scale;

        const startX = Math.floor(left / renderSpacing) * renderSpacing;
        const startY = Math.floor(top / renderSpacing) * renderSpacing;

        context.save();
        context.fillStyle = GRID_DOT_COLOR;

        for (let x = startX; x <= right; x += renderSpacing) {
          for (let y = startY; y <= bottom; y += renderSpacing) {
            context.beginPath();
            context.arc(x, y, GRID_DOT_RADIUS, 0, Math.PI * 2);
            context.fill();
          }
        }

        context.restore();
        context.fillStrokeShape(shape);
      }}
    />
  );
};
