import { HydratedDocument } from "mongoose";
import { SessionModel } from "../DB/models/session.model";
import { IUser, UserModel } from "../DB/models/user.model";
import { UnauthorizedError } from "../common/utils/app.error";
import { asyncHandler } from "../common/utils/async.handler";
import { verifyAccessToken } from "../common/utils/token";

declare global {
  namespace Express {
    interface Request {
      user?: HydratedDocument<IUser>;
      sessionId?: string;
    }
  }
}

export const authentication = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    throw new UnauthorizedError("Missing authorization token");
  }

  const { userId, sessionId } = verifyAccessToken(header.slice(7));

  const session = await SessionModel.findById(sessionId);
  if (!session || session.userId.toString() !== userId) {
    throw new UnauthorizedError("Session expired or revoked");
  }

  const user = await UserModel.findById(userId);
  if (!user) {
    throw new UnauthorizedError("User no longer exists");
  }

  req.user = user;
  req.sessionId = session.id;
  next();
});
