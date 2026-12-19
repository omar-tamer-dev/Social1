import { z } from "zod";
import { PRIVACY_OPTIONS } from "../../DB/models/user.model";

const objectId = z
  .string()
  .regex(/^[a-fA-F0-9]{24}$/, "Invalid user id")
  .transform((value) => value.toLowerCase());

export const userIdParamsSchema = z.object({ userId: objectId });

export const updateProfileSchema = z
  .object({
    firstName: z.string().trim().min(2).max(30),
    lastName: z.string().trim().min(2).max(30),
    bio: z.string().trim().max(200),
  })
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required",
  });

export const privacySchema = z.object({
  profilePrivacy: z.enum(PRIVACY_OPTIONS),
});

export const searchQuerySchema = z.object({
  q: z.string().trim().min(1).max(50),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const suggestionsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export type UpdateProfileDTO = z.infer<typeof updateProfileSchema>;
export type PrivacyDTO = z.infer<typeof privacySchema>;
export type SearchQueryDTO = z.infer<typeof searchQuerySchema>;
export type SuggestionsQueryDTO = z.infer<typeof suggestionsQuerySchema>;
