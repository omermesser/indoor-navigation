import type { ID } from "@indoor/map-types";

export type Tool =
  | "select"
  | "intersection"
  | "portal"
  | "poi"
  | "anchor"
  | "edge"
  | "wall"
  | "room";

export type Selection =
  | { entity: "none" }
  | { entity: "node"; id: ID }
  | { entity: "edge"; id: ID }
  | { entity: "wall"; id: ID }
  | { entity: "room"; id: ID };

export type GridVisibility = "light" | "medium" | "dark";
