import { FilterQuery, HydratedDocument, PipelineStage, Types } from "mongoose";
import { IUser, UserModel } from "../../DB/models/user.model";
import { BadRequestError, ConflictError, NotFoundError } from "../../common/utils/app.error";
import { serializeMe } from "./user.serializer";
import {
  PrivacyDTO,
  SearchQueryDTO,
  SuggestionsQueryDTO,
  UpdateProfileDTO,
} from "./user.validation";

type UserDocument = HydratedDocument<IUser>;

interface UserSummary {
  id: Types.ObjectId;
  firstName: string;
  lastName: string;
  profilePrivacy: string;
  followersCount: number;
  isFollowing: boolean;
}

const summaryStage = (viewerId: Types.ObjectId): PipelineStage.Project => ({
  $project: {
    _id: 0,
    id: "$_id",
    firstName: 1,
    lastName: 1,
    profilePrivacy: 1,
    followersCount: { $size: "$followers" },
    isFollowing: { $in: [viewerId, "$followers"] },
  },
});

const escapeRegex = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

class UserService {
  getMyProfile(user: UserDocument) {
    return serializeMe(user);
  }

  async getProfile(viewer: UserDocument, userId: string) {
    const target = await UserModel.findOne({ _id: userId, isEmailVerified: true });
    if (!target) {
      throw new NotFoundError("User not found");
    }

    if (target.id === viewer.id) {
      return serializeMe(target);
    }

    const isFollowing = target.followers.some((id) => id.equals(viewer._id));
    const base = {
      id: target.id,
      firstName: target.firstName,
      lastName: target.lastName,
      profilePrivacy: target.profilePrivacy,
      followersCount: target.followers.length,
      followingCount: target.following.length,
      isFollowing,
    };

    if (target.profilePrivacy === "private" && !isFollowing) {
      return base;
    }

    return { ...base, bio: target.bio };
  }

  async updateProfile(user: UserDocument, dto: UpdateProfileDTO) {
    Object.assign(user, dto);
    await user.save();
    return serializeMe(user);
  }

  async updatePrivacy(user: UserDocument, dto: PrivacyDTO) {
    user.profilePrivacy = dto.profilePrivacy;
    await user.save();
    return serializeMe(user);
  }

  async follow(me: UserDocument, targetId: string) {
    if (me.id === targetId) {
      throw new BadRequestError("You cannot follow yourself");
    }

    const target = await UserModel.exists({ _id: targetId, isEmailVerified: true });
    if (!target) {
      throw new NotFoundError("User not found");
    }

    if (me.following.some((id) => id.toString() === targetId)) {
      throw new ConflictError("You are already following this user");
    }

    await Promise.all([
      UserModel.updateOne({ _id: targetId }, { $addToSet: { followers: me._id } }),
      UserModel.updateOne({ _id: me._id }, { $addToSet: { following: target._id } }),
    ]);
  }

  async unfollow(me: UserDocument, targetId: string) {
    if (!me.following.some((id) => id.toString() === targetId)) {
      throw new BadRequestError("You are not following this user");
    }

    await Promise.all([
      UserModel.updateOne({ _id: targetId }, { $pull: { followers: me._id } }),
      UserModel.updateOne({ _id: me._id }, { $pull: { following: new Types.ObjectId(targetId) } }),
    ]);
  }

  async search(me: UserDocument, { q, page, limit }: SearchQueryDTO) {
    const filter: FilterQuery<IUser> = {
      isEmailVerified: true,
      _id: { $ne: me._id },
      $and: q
        .split(/\s+/)
        .map((term) => new RegExp(escapeRegex(term), "i"))
        .map((regex) => ({ $or: [{ firstName: regex }, { lastName: regex }] })),
    };

    const [users, total] = await Promise.all([
      UserModel.aggregate<UserSummary>([
        { $match: filter },
        { $sort: { firstName: 1, lastName: 1, _id: 1 } },
        { $skip: (page - 1) * limit },
        { $limit: limit },
        summaryStage(me._id),
      ]),
      UserModel.countDocuments(filter),
    ]);

    return { users, page, limit, total, totalPages: Math.ceil(total / limit) };
  }

  async suggestions(me: UserDocument, { limit }: SuggestionsQueryDTO) {
    const users = await UserModel.aggregate<UserSummary>([
      {
        $match: {
          isEmailVerified: true,
          _id: { $nin: [...me.following, me._id] },
        },
      },
      {
        $addFields: {
          mutualCount: { $size: { $setIntersection: ["$followers", me.following] } },
          followersTotal: { $size: "$followers" },
        },
      },
      { $sort: { mutualCount: -1, followersTotal: -1, _id: 1 } },
      { $limit: limit },
      summaryStage(me._id),
    ]);

    return { users };
  }
}

export const userService = new UserService();
