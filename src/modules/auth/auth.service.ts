import { OAuth2Client } from "google-auth-library";
import { HydratedDocument } from "mongoose";
import { env } from "../../config/env";
import { SessionModel } from "../../DB/models/session.model";
import { IUser, UserModel } from "../../DB/models/user.model";
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  UnauthorizedError,
} from "../../common/utils/app.error";
import { sendOtpEmail } from "../../common/utils/email";
import { OTP_MAX_ATTEMPTS, createOtp, matchesOtp } from "../../common/utils/otp";
import { comparePassword, hashPassword, sha256 } from "../../common/utils/security";
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from "../../common/utils/token";
import { serializeMe } from "../user/user.serializer";
import {
  ConfirmEmailDTO,
  ForgotPasswordDTO,
  GoogleLoginDTO,
  LoginDTO,
  RefreshTokenDTO,
  RegisterDTO,
  ResendConfirmEmailDTO,
  ResetPasswordDTO,
} from "./auth.validation";

type UserDocument = HydratedDocument<IUser>;
type OtpField = "emailOtp" | "passwordResetOtp";

const googleClient = new OAuth2Client(env.googleClientId);

class AuthService {
  async register(dto: RegisterDTO) {
    const exists = await UserModel.exists({ email: dto.email });
    if (exists) {
      throw new ConflictError("Email already exists");
    }

    const { code, record } = createOtp();
    await UserModel.create({
      firstName: dto.firstName,
      lastName: dto.lastName,
      email: dto.email,
      password: await hashPassword(dto.password),
      emailOtp: record,
    });

    await sendOtpEmail(dto.email, "Confirm your email", code);
  }

  async confirmEmail(dto: ConfirmEmailDTO) {
    const user = await UserModel.findOne({
      email: dto.email,
      provider: "local",
      isEmailVerified: false,
    }).select("+emailOtp");

    if (!user) {
      throw new BadRequestError("Invalid or expired code");
    }

    await this.assertOtp(user, "emailOtp", dto.otp);

    user.isEmailVerified = true;
    user.set("emailOtp", undefined);
    await user.save();
  }

  async resendConfirmEmail(dto: ResendConfirmEmailDTO) {
    const user = await UserModel.findOne({
      email: dto.email,
      provider: "local",
      isEmailVerified: false,
    });

    if (!user) {
      return;
    }

    const { code, record } = createOtp();
    user.set("emailOtp", record);
    await user.save();

    await sendOtpEmail(user.email, "Confirm your email", code);
  }

  async login(dto: LoginDTO) {
    const user = await UserModel.findOne({ email: dto.email }).select("+password");

    if (!user || !user.password || !(await comparePassword(dto.password, user.password))) {
      throw new UnauthorizedError("Invalid email or password");
    }

    if (!user.isEmailVerified) {
      throw new ForbiddenError("Please confirm your email first");
    }

    const tokens = await this.createSession(user.id);
    return { ...tokens, user: serializeMe(user) };
  }

  async refreshToken(dto: RefreshTokenDTO) {
    const { userId, sessionId } = verifyRefreshToken(dto.refreshToken);

    const session = await SessionModel.findById(sessionId);
    if (!session || session.userId.toString() !== userId) {
      throw new UnauthorizedError("Session expired or revoked");
    }

    if (session.refreshTokenHash !== sha256(dto.refreshToken)) {
      await session.deleteOne();
      throw new UnauthorizedError("Refresh token is no longer valid");
    }

    const user = await UserModel.exists({ _id: userId });
    if (!user) {
      await session.deleteOne();
      throw new UnauthorizedError("User no longer exists");
    }

    const refreshToken = signRefreshToken({ userId, sessionId });
    session.refreshTokenHash = sha256(refreshToken);
    session.expiresAt = new Date(Date.now() + env.refreshExpiresIn * 1000);
    await session.save();

    return { accessToken: signAccessToken({ userId, sessionId }), refreshToken };
  }

  async logout(sessionId: string) {
    await SessionModel.deleteOne({ _id: sessionId });
  }

  async logoutAll(userId: string) {
    await SessionModel.deleteMany({ userId });
  }

  async forgotPassword(dto: ForgotPasswordDTO) {
    const user = await UserModel.findOne({
      email: dto.email,
      provider: "local",
      isEmailVerified: true,
    });

    if (!user) {
      return;
    }

    const { code, record } = createOtp();
    user.set("passwordResetOtp", record);
    await user.save();

    await sendOtpEmail(user.email, "Reset your password", code);
  }

  async resetPassword(dto: ResetPasswordDTO) {
    const user = await UserModel.findOne({
      email: dto.email,
      provider: "local",
      isEmailVerified: true,
    }).select("+passwordResetOtp");

    if (!user) {
      throw new BadRequestError("Invalid or expired code");
    }

    await this.assertOtp(user, "passwordResetOtp", dto.otp);

    user.password = await hashPassword(dto.newPassword);
    user.set("passwordResetOtp", undefined);
    await user.save();

    await SessionModel.deleteMany({ userId: user._id });
  }

  async googleLogin(dto: GoogleLoginDTO) {
    const ticket = await googleClient
      .verifyIdToken({ idToken: dto.idToken, audience: env.googleClientId })
      .catch(() => {
        throw new UnauthorizedError("Invalid Google token");
      });

    const payload = ticket.getPayload();
    if (!payload || !payload.email || !payload.email_verified) {
      throw new BadRequestError("Google account email is not verified");
    }

    const email = payload.email.toLowerCase();
    let user = await UserModel.findOne({ email });

    if (user && user.provider !== "google") {
      throw new ConflictError("Email is registered with a password, please login with it");
    }

    if (!user) {
      user = await UserModel.create({
        firstName: payload.given_name || payload.name || "User",
        lastName: payload.family_name || "",
        email,
        provider: "google",
        isEmailVerified: true,
      });
    }

    const tokens = await this.createSession(user.id);
    return { ...tokens, user: serializeMe(user) };
  }

  private async createSession(userId: string) {
    const session = new SessionModel({
      userId,
      refreshTokenHash: "pending",
      expiresAt: new Date(Date.now() + env.refreshExpiresIn * 1000),
    });

    const sessionId = session.id as string;
    const refreshToken = signRefreshToken({ userId, sessionId });
    session.refreshTokenHash = sha256(refreshToken);
    await session.save();

    return { accessToken: signAccessToken({ userId, sessionId }), refreshToken };
  }

  private async assertOtp(user: UserDocument, field: OtpField, code: string) {
    const otp = user[field];

    if (!otp || otp.expiresAt.getTime() < Date.now()) {
      throw new BadRequestError("Invalid or expired code");
    }

    if (otp.attempts >= OTP_MAX_ATTEMPTS) {
      throw new BadRequestError("Too many attempts, please request a new code");
    }

    if (!matchesOtp(otp, code)) {
      user.set(`${field}.attempts`, otp.attempts + 1);
      await user.save();
      throw new BadRequestError("Invalid or expired code");
    }
  }
}

export const authService = new AuthService();
