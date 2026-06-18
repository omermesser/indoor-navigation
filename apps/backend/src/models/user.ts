import mongoose from "mongoose";

const transform = {
  virtuals: false,
  versionKey: false,
  transform: (_doc: unknown, ret: Record<string, unknown>) => {
    ret.id = ret._id;
    delete ret._id;
    return ret;
  },
};

const UserSchema = new mongoose.Schema(
  {
    _id:          { type: String, default: () => crypto.randomUUID() },
    email:        { type: String, required: true, unique: true, index: true },
    fullName:     { type: String, required: true },
    passwordHash: { type: String, required: true },
  },
  { _id: false, toJSON: transform, toObject: transform },
);

export interface UserDoc {
  id: string;
  email: string;
  fullName: string;
  passwordHash: string;
}

export const UserModel = mongoose.model<UserDoc>("User", UserSchema, "users");
