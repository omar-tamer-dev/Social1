import { Router } from "express";
import { asyncHandler } from "../../common/utils/async.handler";
import { successResponse } from "../../common/utils/success.response";
import { authentication } from "../../middleware/authentication.middleware";
import { validate } from "../../middleware/validation.middleware";
import { userService } from "./user.service";
import {
  PrivacyDTO,
  SearchQueryDTO,
  SuggestionsQueryDTO,
  UpdateProfileDTO,
  privacySchema,
  searchQuerySchema,
  suggestionsQuerySchema,
  updateProfileSchema,
  userIdParamsSchema,
} from "./user.validation";

const router = Router();

router.use(authentication);

router.get(
  "/profile",
  asyncHandler(async (req, res) => {
    const data = userService.getMyProfile(req.user!);
    return successResponse({ res, data });
  })
);

router.patch(
  "/profile",
  validate({ body: updateProfileSchema }),
  asyncHandler(async (req, res) => {
    const data = await userService.updateProfile(req.user!, req.body as UpdateProfileDTO);
    return successResponse({ res, message: "Profile updated", data });
  })
);

router.patch(
  "/settings/privacy",
  validate({ body: privacySchema }),
  asyncHandler(async (req, res) => {
    const data = await userService.updatePrivacy(req.user!, req.body as PrivacyDTO);
    return successResponse({ res, message: "Privacy updated", data });
  })
);

router.get(
  "/search",
  validate({ query: searchQuerySchema }),
  asyncHandler(async (req, res) => {
    const data = await userService.search(req.user!, req.query as unknown as SearchQueryDTO);
    return successResponse({ res, data });
  })
);

router.get(
  "/suggestions",
  validate({ query: suggestionsQuerySchema }),
  asyncHandler(async (req, res) => {
    const data = await userService.suggestions(req.user!, req.query as unknown as SuggestionsQueryDTO);
    return successResponse({ res, data });
  })
);

router.get(
  "/:userId",
  validate({ params: userIdParamsSchema }),
  asyncHandler(async (req, res) => {
    const data = await userService.getProfile(req.user!, req.params.userId);
    return successResponse({ res, data });
  })
);

router.post(
  "/:userId/follow",
  validate({ params: userIdParamsSchema }),
  asyncHandler(async (req, res) => {
    await userService.follow(req.user!, req.params.userId);
    return successResponse({ res, message: "User followed" });
  })
);

router.delete(
  "/:userId/follow",
  validate({ params: userIdParamsSchema }),
  asyncHandler(async (req, res) => {
    await userService.unfollow(req.user!, req.params.userId);
    return successResponse({ res, message: "User unfollowed" });
  })
);

export default router;
