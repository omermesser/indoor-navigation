import { Line } from "react-konva";
import type { KonvaEventObject } from "konva/lib/Node";
import type { Room } from "@indoor/map-types";
import { getRoomFillColor, getRoomStrokeColor } from "../constants/colors";
import { toFlatPoints } from "../utils/geometry";

type Props = {
  room: Room;
  isSelected: boolean;
  draggable: boolean;
  /** When false the shape ignores pointer events (nodes/walls/rooms can be
   *  placed on top of rooms without the room absorbing the click). */
  listening: boolean;
  onDragStart: (event: KonvaEventObject<DragEvent>) => void;
  onDragMove: (event: KonvaEventObject<DragEvent>) => void;
  onDragEnd: (event: KonvaEventObject<DragEvent>) => void;
  onSelect: () => void;
};

export const RoomItem = ({
  room,
  isSelected,
  draggable,
  listening,
  onDragStart,
  onDragMove,
  onDragEnd,
  onSelect,
}: Props) => {
  const points = room.outline ? toFlatPoints(room.outline) : [];
  if (points.length < 6) {
    return null;
  }

  return (
    <Line
      points={points}
      closed
      fill={getRoomFillColor(isSelected)}
      stroke={getRoomStrokeColor(isSelected)}
      strokeWidth={2}
      listening={listening}
      draggable={draggable}
      onDragStart={onDragStart}
      onDragMove={onDragMove}
      onDragEnd={onDragEnd}
      onClick={onSelect}
    />
  );
};
