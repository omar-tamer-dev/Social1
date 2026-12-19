import express from "express";
import { env } from "./config/env";
import { connectDB } from "./DB/connection";
import { errorHandler, notFoundHandler } from "./middleware/error.middleware";
import authRouter from "./modules/auth/auth.controller";
import userRouter from "./modules/user/user.controller";

export const bootstrap = async (): Promise<void> => {
  const app = express();

  app.use(express.json());
  app.use("/auth", authRouter);
  app.use("/users", userRouter);
  app.use(notFoundHandler);
  app.use(errorHandler);

  await connectDB();

  app.listen(env.port, () => {
    console.log(`Server running on port ${env.port}`);
  });
};
