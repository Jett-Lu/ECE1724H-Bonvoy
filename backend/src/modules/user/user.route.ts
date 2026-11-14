import { Router } from "express";

import { AppError } from "../../common/errors/app-error.js";
import { ResultBodyFactory } from "../../common/response/result-body-factory.js";
import { requireAuth } from "../../middleware/authentication.js";
import { requireTrustedOrigin } from "../../middleware/require-trusted-origin.js";
import { requireJsonBody } from "../../middleware/request-basic-guard.js";

import { getProfile, updateProfile } from "./services/profile.service.js";
import { parseUserUpdateInput } from "./schemas/user.schemas.js";

export const userRouter = Router();

userRouter.use((_req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
});

userRouter.get("/me", requireAuth, async (req, res) => {
    const identity = req.auth;

    if (!identity) {
        throw new AppError({
            statusCode: 401,
            code: "AUTH_TOKEN_MISSING",
            message: "Authentication is required.",
        });
    }

    const result = await getProfile(identity.userId);
    const body = ResultBodyFactory.ok(result);

    body.path = `${req.baseUrl}${req.path}`;
    body.method = req.method;

    if (typeof res.locals.requestId === "string") {
        body.requestId = res.locals.requestId;
    }

    res.status(200).json(body);
});

userRouter.patch(
    "/me",
    requireAuth,
    requireTrustedOrigin,
    requireJsonBody,
    async (req, res) => {
        const identity = req.auth;

        if (!identity) {
            throw new AppError({
                statusCode: 401,
                code: "AUTH_TOKEN_MISSING",
                message: "Authentication is required.",
            });
        }

        const input = parseUserUpdateInput(req.body);
        const result = await updateProfile(identity.userId, input);

        const body = ResultBodyFactory.ok(
            result,
            "Profile updated successfully.",
        );

        body.path = `${req.baseUrl}${req.path}`;
        body.method = req.method;

        if (typeof res.locals.requestId === "string") {
            body.requestId = res.locals.requestId;
        }

        res.status(200).json(body);
    },
);
