import mongoose from "mongoose";
import {
  type MapNode,
  type PoiNodeData,
  type QrNodeData,
  type PortalNodeData,
  type NodeBase,
} from "@indoor/map-types";

const transform = {
  virtuals: true,
  versionKey: false,
  transform: (_doc: any, ret: any) => {
    delete ret._id;
    return ret;
  },
};

// --- Node Base ---

const NodeBaseSchema = new mongoose.Schema(
  {
    floorId: { type: String, required: true, index: true },
    position: {
      x: { type: Number, required: true },
      y: { type: Number, required: true },
    },
    kind: {
      type: String,
      required: true,
      enum: ["point", "poi", "qr", "portal"],
    },
  },
  { toJSON: transform, toObject: transform },
);

export const NodeModel = mongoose.model<NodeBase>(
  "Node",
  NodeBaseSchema,
  "nodes",
);

// --- POI Data ---

const PoiDataSchema = new mongoose.Schema(
  {
    nodeId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    label: { type: String, required: true },
    category: String,
    keywords: [String],
  },
  { toJSON: transform, toObject: transform },
);

export const PoiModel = mongoose.model<PoiNodeData>(
  "Poi",
  PoiDataSchema,
  "pois",
);

// --- QR Data ---

const QrDataSchema = new mongoose.Schema(
  {
    nodeId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    code: { type: String, required: true },
    label: String,
  },
  { toJSON: transform, toObject: transform },
);

export const QrModel = mongoose.model<QrNodeData>(
  "QrAnchor",
  QrDataSchema,
  "qrAnchors",
);

// --- Portal Data ---

const PortalDataSchema = new mongoose.Schema(
  {
    nodeId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    portalKind: { type: String, required: true },
  },
  { toJSON: transform, toObject: transform },
);

export const PortalModel = mongoose.model<PortalNodeData>(
  "Portal",
  PortalDataSchema,
  "portals",
);
