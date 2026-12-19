import { Schema, model, Types } from "mongoose";

export const PROVIDERS = ["local", "google"] as const;
export const PRIVACY_OPTIONS = ["public", "private"] as const;

export interface IOtp {
  codeHash: string;
  expiresAt: Date;
  attempts: number;
}

export interface IUser {
  firstName: string;
  lastName: string;
  email: string;
  password?: string;
  provider: (typeof PROVIDERS)[number];
  isEmailVerified: boolean;
  bio: string;
  profilePrivacy: (typeof PRIVACY_OPTIONS)[number];
  followers: Types.ObjectId[];
  following: Types.ObjectId[];
  emailOtp?: IOtp;
  passwordResetOtp?: IOtp;
}

const otpSchema = new Schema<IOtp>(
  {
    codeHash: { type: String, required: true },
    expiresAt: { type: Date, required: true },
    attempts: { type: Number, default: 0 },
  },
  { _id: false }
);

const userSchema = new Schema<IUser>(
  {
    firstName: { type: String, required: true, trim: true, maxlength: 30 },
    lastName: { type: String, trim: true, maxlength: 30, default: "" },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, select: false },
    provider: { type: String, enum: PROVIDERS, default: "local" },
    isEmailVerified: { type: Boolean, default: false },
    bio: { type: String, trim: true, maxlength: 200, default: "" },
    profilePrivacy: { type: String, enum: PRIVACY_OPTIONS, default: "public" },
    followers: [{ type: Schema.Types.ObjectId, ref: "User" }],
    following: [{ type: Schema.Types.ObjectId, ref: "User" }],
    emailOtp: { type: otpSchema, select: false },
    passwordResetOtp: { type: otpSchema, select: false },
  },
  { timestamps: true }
);

export const UserModel = model<IUser>("User", userSchema);
