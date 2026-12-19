import crypto from "crypto";
import jwt from "jsonwebtoken";
import { env } from "../../config/env";
import { UnauthorizedError } from "./app.error";

export interface TokenPayload {
  userId: string;
  sessionId: string;
}

const sign = (payload: TokenPayload, secret: string, expiresIn: number): string =>
  jwt.sign({ sid: payload.sessionId }, secret, {
    subject: payload.userId,
    expiresIn,
    jwtid: crypto.randomUUID(),
  });

const verify = (token: string, secret: string): TokenPayload => {
  try {
    const decoded = jwt.verify(token, secret);
    if (typeof decoded === "string" || !decoded.sub || typeof decoded.sid !== "string") {
      throw new Error("Malformed token");
    }
    return { userId: decoded.sub, sessionId: decoded.sid };
  } catch {
    throw new UnauthorizedError("Invalid or expired token");
  }
};

export const signAccessToken = (payload: TokenPayload): string =>
  sign(payload, env.accessSecret, env.accessExpiresIn);

export const signRefreshToken = (payload: TokenPayload): string =>
  sign(payload, env.refreshSecret, env.refreshExpiresIn);

export const verifyAccessToken = (token: string): TokenPayload => verify(token, env.accessSecret);

export const verifyRefreshToken = (token: string): TokenPayload => verify(token, env.refreshSecret);
