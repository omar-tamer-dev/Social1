import { HydratedDocument } from "mongoose";
import { IUser } from "../../DB/models/user.model";

export const serializeMe = (user: HydratedDocument<IUser>) => ({
  id: user.id,
  firstName: user.firstName,
  lastName: user.lastName,
  email: user.email,
  bio: user.bio,
  provider: user.provider,
  profilePrivacy: user.profilePrivacy,
  followersCount: user.followers.length,
  followingCount: user.following.length,
});
