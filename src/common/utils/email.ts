import nodemailer from "nodemailer";
import { env } from "../../config/env";
import { OTP_TTL_MS } from "./otp";

const transporter = nodemailer.createTransport({
  host: env.smtp.host,
  port: env.smtp.port,
  secure: env.smtp.port === 465,
  auth: { user: env.smtp.user, pass: env.smtp.pass },
});

export const sendOtpEmail = async (to: string, subject: string, code: string): Promise<void> => {
  await transporter.sendMail({
    from: env.smtp.from,
    to,
    subject,
    html: `<p>Your code is <b>${code}</b></p><p>It expires in ${OTP_TTL_MS / 60000} minutes.</p>`,
  });
};
