import mongoose from "mongoose";
import { type MapEdge, type Wall, type Room } from "@indoor/map-types";

const transform = {
  virtuals: true,
  versionKey: false,
  transform: (_doc: any, ret: any) => {
    delete ret._id;
    return ret;
  },
};

// --- Edge ---

const EdgeSchema = new mongoose.Schema(
  {
    floorId: { type: String, required: true, index: true },
    // Floors this edge touches. Same-floor → [floorId]; cross-floor → [from, to].
    // Multikey index so a floor's edges (incl. cross-floor links) are an indexed lookup.
    floorIds: { type: [String], required: true, index: true },
    fromNodeId: { type: String, required: true },
    toNodeId: { type: String, required: true },
    distanceMeters: { type: Number, required: true },
    kind: { type: String, default: "walk" },
    geometry: {
      tension: Number,
      strokeWidth: Number,
    },
  },
  { toJSON: transform, toObject: transform },
);

export const EdgeModel = mongoose.model<MapEdge>("Edge", EdgeSchema, "edges");

// --- Wall ---

const WallSchema = new mongoose.Schema(
  {
    floorId: { type: String, required: true, index: true },
    points: [
      {
        x: { type: Number, required: true },
        y: { type: Number, required: true },
      },
    ],
    isBlocking: { type: Boolean, default: true },
  },
  { toJSON: transform, toObject: transform },
);

export const WallModel = mongoose.model<Wall>("Wall", WallSchema, "walls");

// --- Room ---

const RoomSchema = new mongoose.Schema(
  {
    floorId: { type: String, required: true, index: true },
    name: { type: String, required: true },
    sizeM2: { type: Number, default: 0 },
    entryNodeIds: [String],
    outline: [
      {
        x: { type: Number, required: true },
        y: { type: Number, required: true },
      },
    ],
    tags: { type: [String], default: [] },
  },
  { toJSON: transform, toObject: transform },
);

export const RoomModel = mongoose.model<Room>("Room", RoomSchema, "rooms");
