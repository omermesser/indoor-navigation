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
    code: String,
    address: String,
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
