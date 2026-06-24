import type { MapNode, NavigationRoute } from "@indoor/map-types";

export type InstructionAction =
  | "turn-left"
  | "turn-right"
  | "straight"
  | "arrive"
  | "take-stairs"
  | "take-elevator"
  | "take-escalator";

export interface RouteInstruction {
  action: InstructionAction;
  distanceMeters: number;
  nodeIndex: number;
  direction?: "up" | "down";
  toFloorId?: string;
  toFloorName?: string;
}

const TURN_THRESHOLD = Math.PI / 6; // 30°
const EPSILON = 0.01;

function isFloorChange(action: InstructionAction): boolean {
  return (
    action === "take-stairs" ||
    action === "take-elevator" ||
    action === "take-escalator"
  );
}

export function computeInstructions(
  route: NavigationRoute,
  nodes: MapNode[],
  metersPerPixelById: Map<string, number> = new Map(),
  floorNameById: Map<string, string> = new Map(),
  floorLevelById: Map<string, number> = new Map(),
): RouteInstruction[] {
  const nodeById = new Map(nodes.map((n) => [n.id, n]));
  const routeNodes = route.nodeIds
    .map((id) => nodeById.get(id))
    .filter((n): n is MapNode => n !== undefined);

  if (routeNodes.length < 2) return [];

  const n = routeNodes.length;
  const result: RouteInstruction[] = [];
  let lastIdx = 0;

  // Pixel distance between consecutive nodes on the same floor; 0 across floors.
  const segDist = (i: number): number => {
    if (routeNodes[i].floorId !== routeNodes[i + 1].floorId) return 0;
    const a = routeNodes[i].position;
    const b = routeNodes[i + 1].position;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    return Math.sqrt(dx * dx + dy * dy);
  };

  const accumulateDist = (from: number, to: number): number => {
    let d = 0;
    for (let j = from; j < to; j++) d += segDist(j);
    return d;
  };

  for (let i = 1; i < n - 1; i++) {
    const prev = routeNodes[i - 1];
    const curr = routeNodes[i];
    const next = routeNodes[i + 1];

    // Floor transition: route moves to a different floor after this node.
    if (curr.floorId !== next.floorId) {
      const pixelDist = accumulateDist(lastIdx, i);

      let action: InstructionAction = "take-stairs";
      if (curr.kind === "portal") {
        if (curr.data.portalKind === "elevator") action = "take-elevator";
        else if (curr.data.portalKind === "escalator") action = "take-escalator";
      }

      const fromLevel = floorLevelById.get(curr.floorId) ?? 0;
      const toLevel = floorLevelById.get(next.floorId) ?? 0;

      result.push({
        action,
        distanceMeters: pixelDist * (metersPerPixelById.get(curr.floorId) ?? 1),
        nodeIndex: i,
        direction: toLevel >= fromLevel ? "up" : "down",
        toFloorId: next.floorId,
        toFloorName: floorNameById.get(next.floorId),
      });
      lastIdx = i;
      continue;
    }

    // Skip turn detection when the previous segment crossed a floor boundary
    // (vectors in different coordinate spaces are meaningless).
    if (prev.floorId !== curr.floorId) continue;

    // Turn detection (all three nodes on the same floor).
    const a = prev.position;
    const b = curr.position;
    const c = next.position;
    const ax = b.x - a.x;
    const ay = b.y - a.y;
    const bx = c.x - b.x;
    const by = c.y - b.y;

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
        distanceMeters: pixelDist * (metersPerPixelById.get(curr.floorId) ?? 1),
        nodeIndex: i,
      });
      lastIdx = i;
    }
  }

  const finalPixelDist = accumulateDist(lastIdx, n - 1);
  const finalFloorId = routeNodes[n - 1].floorId;
  result.push({
    action: "arrive",
    distanceMeters: finalPixelDist * (metersPerPixelById.get(finalFloorId) ?? 1),
    nodeIndex: n - 1,
  });

  // Merge consecutive floor-change instructions (e.g. floor 1→2→3 via same
  // staircase becomes a single "Take the stairs to Floor 3" instruction).
  const merged: RouteInstruction[] = [];
  for (const inst of result) {
    const prev = merged[merged.length - 1];
    if (prev && isFloorChange(prev.action) && isFloorChange(inst.action)) {
      merged[merged.length - 1] = {
        ...prev,
        toFloorId: inst.toFloorId,
        toFloorName: inst.toFloorName,
        // direction stays from the first instruction (always same-direction merges)
      };
    } else {
      merged.push(inst);
    }
  }
  return merged;
}
