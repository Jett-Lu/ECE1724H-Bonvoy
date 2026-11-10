import type {
    NextFunction,
    Request,
    Response,
} from "express";

import { AppError } from "../common/errors/app-error.js";

const MAX_URL_LENGTH = 2048;

export function requestBasicGuard(
    req: Request,
    _res: Response,
    next: NextFunction,
) {
    if (req.originalUrl.length > MAX_URL_LENGTH) {
        next(new AppError({
            statusCode: 414,
            code: "REQUEST_URI_TOO_LONG",
            message: "Request URI is too long.",
        }));

        return;
    }

    if (req.is("application/json") === false) {
        next(new AppError({
            statusCode: 415,
            code: "UNSUPPORTED_MEDIA_TYPE",
            message: "Unsupported media type.",
        }));

        return;
    }

    next();
}