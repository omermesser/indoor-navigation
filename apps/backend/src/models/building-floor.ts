import mongoose from "mongoose";
import { type Building, type Floor } from "@indoor/map-types";

const transform = {
  virtuals: true,
  versionKey: false,
  transform: (_doc: any, ret: any) => {
    delete ret._id;
    return ret;
  },
};

const BuildingSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    // Short, human-friendly code used to open the map on mobile ("enter code").
    // Stored uppercase and unique when present (sparse so code-less buildings
    // don't collide on a null value).
    code: {
      type: String,
      uppercase: true,
      trim: true,
      minlength: 3,
      index: { unique: true, sparse: true },
    },
    address: String,
    // Owner (User id). Every building is owned; only the owner may edit it.
    ownerId: { type: String, required: true, index: true },
  },
  { toJSON: transform, toObject: transform },
);

export const BuildingModel = mongoose.model<Building>(
  "Building",
  BuildingSchema,
  "buildings",
);

const FloorSchema = new mongoose.Schema(
  {
    buildingId: { type: String, required: true, index: true },
    level: { type: Number, required: true },
    name: { type: String, required: true },
    metersPerPixel: { type: Number, required: true },
    schemaVersion: String,
  },
  { toJSON: transform, toObject: transform },
);

export const FloorModel = mongoose.model<Floor>("Floor", FloorSchema, "floors");
