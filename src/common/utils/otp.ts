import crypto from "crypto";
import { IOtp } from "../../DB/models/user.model";
import { safeEqual, sha256 } from "./security";

export const OTP_TTL_MS = 10 * 60 * 1000;
export const OTP_MAX_ATTEMPTS = 5;

export const createOtp = (): { code: string; record: IOtp } => {
  const code = crypto.randomInt(100000, 1000000).toString();
  return {
    code,
    record: {
      codeHash: sha256(code),
      expiresAt: new Date(Date.now() + OTP_TTL_MS),
      attempts: 0,
    },
  };
};

export const matchesOtp = (record: IOtp, code: string): boolean =>
  safeEqual(record.codeHash, sha256(code));
