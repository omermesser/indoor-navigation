import { z } from "zod";

export type ID = string;

export const PointSchema = z.object({
  x: z.number(),
  y: z.number(),
});
export type Point = z.infer<typeof PointSchema>;

export const NodeKindSchema = z.enum(["point", "poi", "portal"]);
export type NodeKind = z.infer<typeof NodeKindSchema>;

export const MapEdgeGeometrySchema = z.object({
  tension: z.number().optional(),
  strokeWidth: z.number().optional(),
});
export type MapEdgeGeometry = z.infer<typeof MapEdgeGeometrySchema>;

export const PortalKindSchema = z.enum(["stairs", "elevator", "escalator"]);
export type PortalKind = z.infer<typeof PortalKindSchema>;

export const NodeBaseSchema = z.object({
  id: z.string(),
  floorId: z.string(),
  position: PointSchema,
  kind: NodeKindSchema,
  /** Whether a physical QR sticker is placed at this node (scannable to start navigation here). */
  hasQr: z.boolean().optional(),
});
export type NodeBase = z.infer<typeof NodeBaseSchema>;

export const PoiNodeDataSchema = z.object({
  id: z.string(),
  nodeId: z.string(),
  label: z.string().min(1),
  category: z.string().optional(),
  keywords: z.array(z.string()).optional(),
  tags: z.array(z.string()).optional(),
});
export type PoiNodeData = z.infer<typeof PoiNodeDataSchema>;

export const PortalNodeDataSchema = z.object({
  id: z.string(),
  nodeId: z.string(),
  portalKind: PortalKindSchema,
  label: z.string().optional(),
});
export type PortalNodeData = z.infer<typeof PortalNodeDataSchema>;

export const PointNodeSchema = NodeBaseSchema.extend({
  kind: z.literal("point"),
  data: z.undefined(),
});
export type PointNode = z.infer<typeof PointNodeSchema>;

export const PoiNodeSchema = NodeBaseSchema.extend({
  kind: z.literal("poi"),
  data: PoiNodeDataSchema,
});
export type PoiNode = z.infer<typeof PoiNodeSchema>;

export const PortalNodeSchema = NodeBaseSchema.extend({
  kind: z.literal("portal"),
  data: PortalNodeDataSchema,
});
export type PortalNode = z.infer<typeof PortalNodeSchema>;

export const MapNodeSchema = z.discriminatedUnion("kind", [
  PointNodeSchema,
  PoiNodeSchema,
  PortalNodeSchema,
]);
export type MapNode = z.infer<typeof MapNodeSchema>;

export const FloorSchema = z.object({
  id: z.string(),
  buildingId: z.string(),
  level: z.number(),
  name: z.string(),
  metersPerPixel: z.number(),
  schemaVersion: z.string().optional(),
});
export type Floor = z.infer<typeof FloorSchema>;

/**
 * Default cost (in meters) for traversing a cross-floor portal connection.
 * A cross-floor edge connects portals in different coordinate spaces, so its
 * length cannot be measured in pixels — this stands in until navigation tunes it.
 */
export const DEFAULT_TRANSITION_METERS = 5;

export const MapEdgeSchema = z.object({
  id: z.string(),
  kind: z.enum(["walk", "portal"]),
  /** Floor the edge was created from (drives the create route + same-floor distance). */
  floorId: z.string(),
  /**
   * The set of floors this edge touches. Same-floor edge → [floorId];
   * cross-floor portal edge → [fromFloor, toFloor]. This is the field the
   * backend queries on (indexed), so a cross-floor edge is returned for both floors.
   */
  floorIds: z.array(z.string()),
  fromNodeId: z.string(),
  toNodeId: z.string(),
  distanceMeters: z.number(),
  geometry: MapEdgeGeometrySchema.optional(),
});
export type MapEdge = z.infer<typeof MapEdgeSchema>;

export const WallSchema = z.object({
  id: z.string(),
  floorId: z.string(),
  points: z.array(PointSchema),
  isBlocking: z.boolean(),
});
export type Wall = z.infer<typeof WallSchema>;

export const RoomSchema = z.object({
  id: z.string(),
  floorId: z.string(),
  name: z.string(),
  sizeM2: z.number(),
  entryNodeIds: z.array(z.string()),
  outline: z.array(PointSchema).optional(),
  tags: z.array(z.string()).optional(),
});
export type Room = z.infer<typeof RoomSchema>;

export const FloorMapSchema = z.object({
  id: z.string(),
  buildingId: z.string(),
  floorId: z.string(),
  name: z.string(),
  metersPerPixel: z.number(),
  nodes: z.array(MapNodeSchema),
  edges: z.array(MapEdgeSchema),
  walls: z.array(WallSchema),
  rooms: z.array(RoomSchema),
});
export type FloorMap = z.infer<typeof FloorMapSchema>;

export const BuildingSchema = z.object({
  id: z.string(),
  name: z.string(),
  code: z.string().min(3).optional(),
  address: z.string().optional(),
  // The user who created and owns this map. Required: every building has an
  // owner, and only the owner may edit it (its floors and all map entities).
  ownerId: z.string(),
});
export type Building = z.infer<typeof BuildingSchema>;

export const NavigationRouteSchema = z.object({
  nodeIds: z.array(z.string()),
});
export type NavigationRoute = z.infer<typeof NavigationRouteSchema>;
