import dotenv from "dotenv";

dotenv.config({ quiet: true });

const required = (key: string): string => {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing environment variable: ${key}`);
  }
  return value;
};

export const env = {
  port: Number(process.env.PORT) || 3000,
  mongoUri: required("MONGO_URI"),
  saltRounds: Number(process.env.SALT_ROUNDS) || 10,
  accessSecret: required("ACCESS_TOKEN_SECRET"),
  refreshSecret: required("REFRESH_TOKEN_SECRET"),
  accessExpiresIn: Number(process.env.ACCESS_TOKEN_EXPIRES_IN) || 900,
  refreshExpiresIn: Number(process.env.REFRESH_TOKEN_EXPIRES_IN) || 604800,
  smtp: {
    host: required("SMTP_HOST"),
    port: Number(process.env.SMTP_PORT) || 465,
    user: required("SMTP_USER"),
    pass: required("SMTP_PASS"),
    from: process.env.SMTP_FROM || required("SMTP_USER"),
  },
  googleClientId: required("GOOGLE_CLIENT_ID"),
};
