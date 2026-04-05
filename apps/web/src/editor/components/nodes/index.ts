import type { JSX } from "react";
import type { MapNode } from "@indoor/map-types";
import { AnchorNodeShape } from "./AnchorNodeShape";
import { IntersectionNodeShape } from "./IntersectionNodeShape";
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
  anchor: AnchorNodeShape,
  intersection: IntersectionNodeShape,
  portal: PortalNodeShape,
} satisfies {
  [K in MapNode["kind"]]: (
    props: NodeShapeSharedProps & {
      node: Extract<MapNode, { kind: K }>;
    },
  ) => JSX.Element;
};
