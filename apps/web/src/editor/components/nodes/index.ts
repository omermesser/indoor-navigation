import type { JSX } from "react";
import type { MapNode } from "@indoor/map-types";
import { QrNodeShape } from "./QrNodeShape";
import { PoiNodeShape } from "./PoiNodeShape";
import { PointNodeShape } from "./PointNodeShape";
import { PortalNodeShape } from "./PortalNodeShape";

export type NodeShapeSharedProps = {
  fill: string;
  radius: number;
};

export const nodeShapes = {
  point: PointNodeShape,
  poi: PoiNodeShape,
  qr: QrNodeShape,
  portal: PortalNodeShape,
} satisfies {
  [K in MapNode["kind"]]: (
    props: NodeShapeSharedProps & {
      node: Extract<MapNode, { kind: K }>;
    },
  ) => JSX.Element;
};
