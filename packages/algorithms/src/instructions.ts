import type { MapNode, NavigationRoute } from "@indoor/map-types";

export type InstructionAction = "turn-left" | "turn-right" | "straight" | "arrive";

export interface RouteInstruction {
  action: InstructionAction;
  distanceMeters: number;
  nodeIndex: number;
}

const TURN_THRESHOLD = Math.PI / 6; // 30°
const EPSILON = 0.01; // minimum vector length to avoid degenerate atan2

export function computeInstructions(
  route: NavigationRoute,
  nodes: MapNode[],
  metersPerPixel: number,
): RouteInstruction[] {
  const lookup = new Map(nodes.map((n) => [n.id, n.position]));
  const positions = route.nodeIds
    .map((id) => lookup.get(id))
    .filter((p): p is { x: number; y: number } => p !== undefined);

  if (positions.length < 2) return [];

  const n = positions.length;
  const result: RouteInstruction[] = [];
  let lastIdx = 0;

  const segDist = (i: number) => {
    const dx = positions[i + 1].x - positions[i].x;
    const dy = positions[i + 1].y - positions[i].y;
    return Math.sqrt(dx * dx + dy * dy);
  };

  const accumulateDist = (from: number, to: number) => {
    let d = 0;
    for (let j = from; j < to; j++) d += segDist(j);
    return d;
  };

  for (let i = 1; i < n - 1; i++) {
    const ax = positions[i].x - positions[i - 1].x;
    const ay = positions[i].y - positions[i - 1].y;
    const bx = positions[i + 1].x - positions[i].x;
    const by = positions[i + 1].y - positions[i].y;

    const lenA = Math.sqrt(ax * ax + ay * ay);
    const lenB = Math.sqrt(bx * bx + by * by);
    if (lenA < EPSILON || lenB < EPSILON) continue;

    // In screen coords (y-down): cross > 0 → clockwise → right turn
    const cross = ax * by - ay * bx;
    const dot = ax * bx + ay * by;
    const angle = Math.atan2(cross, dot);

    if (Math.abs(angle) > TURN_THRESHOLD) {
      const pixelDist = accumulateDist(lastIdx, i);
      result.push({
        action: cross > 0 ? "turn-right" : "turn-left",
        distanceMeters: pixelDist * metersPerPixel,
        nodeIndex: i,
      });
      lastIdx = i;
    }
  }

  const finalPixelDist = accumulateDist(lastIdx, n - 1);
  result.push({
    action: "arrive",
    distanceMeters: finalPixelDist * metersPerPixel,
    nodeIndex: n - 1,
  });

  return result;
}
