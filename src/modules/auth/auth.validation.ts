import { z } from "zod";

const email = z.string().trim().toLowerCase().email();

const password = z
  .string()
  .min(8)
  .max(64)
  .refine((value) => /[a-z]/.test(value) && /[A-Z]/.test(value) && /\d/.test(value), {
    message: "Password must include an uppercase letter, a lowercase letter and a number",
  });

const otp = z.string().regex(/^\d{6}$/, "Code must be 6 digits");

const name = z.string().trim().min(2).max(30);

export const registerSchema = z
  .object({
    firstName: name,
    lastName: name,
    email,
    password,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const confirmEmailSchema = z.object({ email, otp });

export const resendConfirmEmailSchema = z.object({ email });

export const loginSchema = z.object({ email, password: z.string().min(1) });

export const refreshTokenSchema = z.object({ refreshToken: z.string().min(1) });

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z
  .object({
    email,
    otp,
    newPassword: password,
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const googleLoginSchema = z.object({ idToken: z.string().min(1) });

export type RegisterDTO = z.infer<typeof registerSchema>;
export type ConfirmEmailDTO = z.infer<typeof confirmEmailSchema>;
export type ResendConfirmEmailDTO = z.infer<typeof resendConfirmEmailSchema>;
export type LoginDTO = z.infer<typeof loginSchema>;
export type RefreshTokenDTO = z.infer<typeof refreshTokenSchema>;
export type ForgotPasswordDTO = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordDTO = z.infer<typeof resetPasswordSchema>;
export type GoogleLoginDTO = z.infer<typeof googleLoginSchema>;
