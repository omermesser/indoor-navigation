import type { MapNode, MapEdge, Room, NavigationRoute } from "@indoor/map-types";

class MinHeap {
  private readonly heap: [number, string][] = [];

  get isEmpty(): boolean {
    return this.heap.length === 0;
  }

  push(cost: number, nodeId: string): void {
    this.heap.push([cost, nodeId]);
    this.siftUp(this.heap.length - 1);
  }

  pop(): [number, string] | undefined {
    if (this.heap.length === 0) return undefined;
    const top = this.heap[0]!;
    const last = this.heap.pop()!;
    if (this.heap.length > 0) {
      this.heap[0] = last;
      this.siftDown(0);
    }
    return top;
  }

  private siftUp(i: number): void {
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.heap[parent]![0] <= this.heap[i]![0]) break;
      [this.heap[parent], this.heap[i]] = [this.heap[i]!, this.heap[parent]!];
      i = parent;
    }
  }

  private siftDown(i: number): void {
    const n = this.heap.length;
    while (true) {
      let smallest = i;
      const left = 2 * i + 1;
      const right = 2 * i + 2;
      if (left < n && this.heap[left]![0] < this.heap[smallest]![0]) smallest = left;
      if (right < n && this.heap[right]![0] < this.heap[smallest]![0]) smallest = right;
      if (smallest === i) break;
      [this.heap[i], this.heap[smallest]] = [this.heap[smallest]!, this.heap[i]!];
      i = smallest;
    }
  }
}

type Neighbor = { to: string; cost: number };

function buildAdjacency(edges: MapEdge[]): Map<string, Neighbor[]> {
  const adj = new Map<string, Neighbor[]>();

  const addEdge = (from: string, to: string, cost: number): void => {
    let list = adj.get(from);
    if (!list) {
      list = [];
      adj.set(from, list);
    }
    list.push({ to, cost });
  };

  for (const edge of edges) {
    addEdge(edge.fromNodeId, edge.toNodeId, edge.distanceMeters);
    addEdge(edge.toNodeId, edge.fromNodeId, edge.distanceMeters);
  }

  return adj;
}

function resolveToNodeIds(
  id: string,
  nodeIdSet: Set<string>,
  roomById: Map<string, Room>,
): string[] {
  const room = roomById.get(id);
  if (room) {
    return room.entryNodeIds.filter((nid) => nodeIdSet.has(nid));
  }
  if (nodeIdSet.has(id)) return [id];
  return [];
}

export function findRoute(
  nodes: MapNode[],
  edges: MapEdge[],
  rooms: Room[],
  from: string,
  to: string,
): NavigationRoute | null {
  const nodeIdSet = new Set(nodes.map((n) => n.id));
  const roomById = new Map(rooms.map((r) => [r.id, r]));

  const sourceIds = resolveToNodeIds(from, nodeIdSet, roomById);
  const targetIds = new Set(resolveToNodeIds(to, nodeIdSet, roomById));

  if (sourceIds.length === 0 || targetIds.size === 0) return null;

  for (const sid of sourceIds) {
    if (targetIds.has(sid)) return { nodeIds: [sid] };
  }

  const adj = buildAdjacency(edges);
  const dist = new Map<string, number>();
  const prev = new Map<string, string | null>();

  for (const id of nodeIdSet) dist.set(id, Infinity);
  for (const sid of sourceIds) {
    dist.set(sid, 0);
    prev.set(sid, null);
  }

  const pq = new MinHeap();
  for (const sid of sourceIds) pq.push(0, sid);

  while (!pq.isEmpty) {
    const [cost, nodeId] = pq.pop()!;

    if (cost > (dist.get(nodeId) ?? Infinity)) continue;

    if (targetIds.has(nodeId)) {
      const path: string[] = [];
      let current: string | null = nodeId;
      while (current !== null) {
        path.push(current);
        current = prev.get(current) ?? null;
      }
      path.reverse();
      return { nodeIds: path };
    }

    for (const { to: neighbor, cost: edgeCost } of adj.get(nodeId) ?? []) {
      const newCost = cost + edgeCost;
      if (newCost < (dist.get(neighbor) ?? Infinity)) {
        dist.set(neighbor, newCost);
        prev.set(neighbor, nodeId);
        pq.push(newCost, neighbor);
      }
    }
  }

  return null;
}
