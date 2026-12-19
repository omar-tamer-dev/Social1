import { Router } from "express";
import { asyncHandler } from "../../common/utils/async.handler";
import { successResponse } from "../../common/utils/success.response";
import { authentication } from "../../middleware/authentication.middleware";
import { validate } from "../../middleware/validation.middleware";
import { authService } from "./auth.service";
import {
  ConfirmEmailDTO,
  ForgotPasswordDTO,
  GoogleLoginDTO,
  LoginDTO,
  RefreshTokenDTO,
  RegisterDTO,
  ResendConfirmEmailDTO,
  ResetPasswordDTO,
  confirmEmailSchema,
  forgotPasswordSchema,
  googleLoginSchema,
  loginSchema,
  refreshTokenSchema,
  registerSchema,
  resendConfirmEmailSchema,
  resetPasswordSchema,
} from "./auth.validation";

const router = Router();

router.post(
  "/register",
  validate({ body: registerSchema }),
  asyncHandler(async (req, res) => {
    await authService.register(req.body as RegisterDTO);
    return successResponse({
      res,
      status: 201,
      message: "Account created, a confirmation code was sent to your email",
    });
  })
);

router.post(
  "/confirm-email",
  validate({ body: confirmEmailSchema }),
  asyncHandler(async (req, res) => {
    await authService.confirmEmail(req.body as ConfirmEmailDTO);
    return successResponse({ res, message: "Email confirmed" });
  })
);

router.post(
  "/resend-confirm-email",
  validate({ body: resendConfirmEmailSchema }),
  asyncHandler(async (req, res) => {
    await authService.resendConfirmEmail(req.body as ResendConfirmEmailDTO);
    return successResponse({ res, message: "If the account is pending, a new code was sent" });
  })
);

router.post(
  "/login",
  validate({ body: loginSchema }),
  asyncHandler(async (req, res) => {
    const data = await authService.login(req.body as LoginDTO);
    return successResponse({ res, message: "Logged in", data });
  })
);

router.post(
  "/google",
  validate({ body: googleLoginSchema }),
  asyncHandler(async (req, res) => {
    const data = await authService.googleLogin(req.body as GoogleLoginDTO);
    return successResponse({ res, message: "Logged in", data });
  })
);

router.post(
  "/refresh-token",
  validate({ body: refreshTokenSchema }),
  asyncHandler(async (req, res) => {
    const data = await authService.refreshToken(req.body as RefreshTokenDTO);
    return successResponse({ res, message: "Token refreshed", data });
  })
);

router.post(
  "/logout",
  authentication,
  asyncHandler(async (req, res) => {
    await authService.logout(req.sessionId!);
    return successResponse({ res, message: "Logged out" });
  })
);

router.post(
  "/logout-all",
  authentication,
  asyncHandler(async (req, res) => {
    await authService.logoutAll(req.user!.id);
    return successResponse({ res, message: "Logged out from all devices" });
  })
);

router.post(
  "/forgot-password",
  validate({ body: forgotPasswordSchema }),
  asyncHandler(async (req, res) => {
    await authService.forgotPassword(req.body as ForgotPasswordDTO);
    return successResponse({ res, message: "If the email exists, a reset code was sent" });
  })
);

router.post(
  "/reset-password",
  validate({ body: resetPasswordSchema }),
  asyncHandler(async (req, res) => {
    await authService.resetPassword(req.body as ResetPasswordDTO);
    return successResponse({ res, message: "Password reset successfully" });
  })
);

export default router;
