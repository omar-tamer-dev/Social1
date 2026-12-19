import { Response } from "express";

interface SuccessResponseParams<T> {
  res: Response;
  status?: number;
  message?: string;
  data?: T;
}

export const successResponse = <T>({
  res,
  status = 200,
  message = "Done",
  data,
}: SuccessResponseParams<T>): Response => {
  return res.status(status).json({ message, status, data });
};
