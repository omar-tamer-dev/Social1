import bcrypt from "bcryptjs";
import crypto from "crypto";
import { env } from "../../config/env";

export const hashPassword = (plain: string): Promise<string> => bcrypt.hash(plain, env.saltRounds);

export const comparePassword = (plain: string, hashed: string): Promise<boolean> =>
  bcrypt.compare(plain, hashed);

export const sha256 = (value: string): string =>
  crypto.createHash("sha256").update(value).digest("hex");

export const safeEqual = (a: string, b: string): boolean => {
  const first = Buffer.from(a);
  const second = Buffer.from(b);
  return first.length === second.length && crypto.timingSafeEqual(first, second);
};
