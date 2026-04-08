import type { MapEdge, MapNode } from "@indoor/map-types";

export const GRID_DOT_COLOR = "#808080";
export const GRID_DOT_RADIUS = 0.55;

export const getNodeFillColor = (
  isSelected: boolean,
  isEdgeStart: boolean,
  kind?: MapNode["kind"],
): string => {
  if (isSelected) {
    return "#f97316";
  }
  if (isEdgeStart) {
    return "#0ea5e9";
  }

  // Default colors by node kind
  switch (kind) {
    case "qr":
      return "#2563eb";
    case "poi":
      return "#059669";
    case "point":
    case "portal":
    default:
      return "#030213";
  }
};

export const getEdgeStrokeColor = (isSelected: boolean): string =>
  isSelected ? "#f97316" : "#334155";

export const getEdgeLabelColor = (isSelected: boolean): string =>
  isSelected ? "#ea580c" : "#475569";

export const getRoomFillColor = (isSelected: boolean): string =>
  isSelected ? "rgba(59, 130, 246, 0.34)" : "rgba(59, 130, 246, 0.18)";

export const getRoomStrokeColor = (isSelected: boolean): string =>
  isSelected ? "#2563eb" : "#1d4ed8";

export const getWallStrokeColor = (isSelected: boolean): string =>
  isSelected ? "#dc2626" : "#0f172a";

export const getWallStrokeWidth = (isSelected: boolean): number =>
  isSelected ? 6 : 4;

export const getEdgeStrokeWidth = (
  edge: MapEdge,
  isSelected: boolean,
): number => {
  const width = edge.geometry?.strokeWidth ?? 3;
  return isSelected ? width + 1 : width;
};
