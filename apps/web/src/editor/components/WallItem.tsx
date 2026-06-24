import { Line } from "react-konva";
import type { KonvaEventObject } from "konva/lib/Node";
import type { Wall } from "@indoor/map-types";
import { getWallStrokeColor, getWallStrokeWidth } from "../constants/colors";
import { toFlatPoints } from "../utils/geometry";

type Props = {
  wall: Wall;
  isSelected: boolean;
  draggable: boolean;
  /** When false the shape ignores pointer events so nodes/POIs can be
   *  placed on top of walls without the wall absorbing the click. */
  listening: boolean;
  onDragStart: (event: KonvaEventObject<DragEvent>) => void;
  onDragMove: (event: KonvaEventObject<DragEvent>) => void;
  onDragEnd: (event: KonvaEventObject<DragEvent>) => void;
  onSelect: () => void;
};

export const WallItem = ({
  wall,
  isSelected,
  draggable,
  listening,
  onDragStart,
  onDragMove,
  onDragEnd,
  onSelect,
}: Props) => (
  <Line
    points={toFlatPoints(wall.points)}
    stroke={getWallStrokeColor(isSelected)}
    strokeWidth={getWallStrokeWidth(isSelected)}
    lineCap="round"
    lineJoin="round"
    listening={listening}
    draggable={draggable}
    onDragStart={onDragStart}
    onDragMove={onDragMove}
    onDragEnd={onDragEnd}
    onClick={onSelect}
  />
);
