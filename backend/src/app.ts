import express from "express";
import cors from "cors";
import helmet from "helmet";

import { AppError } from "./common/errors/app-error.js";
import { errorHandler } from "./middleware/error-handler.js";
import { requestBasicGuard } from "./middleware/request-basic-guard.js";
import { requestIdMiddleware } from "./middleware/request-id.js";
import {httpConfig} from "./config/http.js";
import {authRouter} from "./modules/auth/auth.routes.js";
import {userRouter} from "./modules/user/user.route.js";

const frontendOrigin = process.env.FRONTEND_ORIGIN;

if (!frontendOrigin) {
    throw new Error("FRONTEND_ORIGIN is not defined.");
}

export const app = express();

app.use(requestIdMiddleware);

app.use(helmet());

app.use(cors({
    origin: httpConfig.frontendOrigin,
    credentials: true,
    methods: [
        "GET",
        "POST",
        "PUT",
        "PATCH",
        "DELETE",
        "OPTIONS",
    ],
    allowedHeaders: [
        "Content-Type",
        "Authorization",
        "X-Request-Id",
    ],
    exposedHeaders: [
        "X-Request-Id",
        "Retry-After",
        "RateLimit",
        "RateLimit-Policy",
    ],
}));

app.use(requestBasicGuard);

app.use(express.json({
    limit: "100kb",
    strict: true,
}));

app.get("/health", (_req, res) => {
    res.json({
        status: "ok",
    });
});

app.use("/api/auth", authRouter);
app.use("/api/user", userRouter);

app.use("/api", (_req, _res, next) => {
    next(new AppError({
        statusCode: 404,
        code: "API_NOT_FOUND",
        message: "API endpoint does not exist.",
    }));
});

app.use(errorHandler);