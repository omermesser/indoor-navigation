import type { ID, MapNode, Point } from "@indoor/map-types";
import { DEFAULT_PORTAL_KIND, makeId } from "../constants/editor.constants";

export type AddableNodeKind = "point" | "portal" | "poi" | "qr";

export const createNodeBase = (
  floorId: ID,
  position: Point,
  kind: AddableNodeKind,
) => ({
  id: makeId("node"),
  floorId,
  position,
  kind,
});

export const createNodeData = {
  point: () => undefined,
  portal: (nodeId: ID) => ({
    id: makeId("portal"),
    nodeId,
    portalKind: DEFAULT_PORTAL_KIND,
  }),
  poi: (nodeId: ID) => ({
    id: makeId("poi"),
    nodeId,
    label: "POI",
    keywords: [],
  }),
  qr: (nodeId: ID) => ({
    id: makeId("qr"),
    nodeId,
    code: `QR-${Math.floor(Math.random() * 10_000)}`,
  }),
} satisfies {
  [K in AddableNodeKind]: (nodeId: ID) => Extract<MapNode, { kind: K }>["data"];
};

export const createNodeByKind = <K extends AddableNodeKind>(
  floorId: ID,
  position: Point,
  kind: K,
): Extract<MapNode, { kind: K }> => {
  const nodeBase = createNodeBase(floorId, position, kind);

  return {
    ...nodeBase,
    data: createNodeData[kind](nodeBase.id),
  } as Extract<MapNode, { kind: K }>;
};

export const getNodeSummary = (node: MapNode | null): string => {
  if (!node) {
    return "None";
  }

  if (node.kind === "portal") {
    return `portal (${node.data.portalKind})`;
  }

  if (node.kind === "poi") {
    return node.data.label || "poi";
  }

  if (node.kind === "qr") {
    return node.data.label || node.data.code || "qr";
  }

  return node.kind;
};
