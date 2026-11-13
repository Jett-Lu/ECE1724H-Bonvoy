import { AppError } from "../../../common/errors/app-error.js";
import { prisma } from "../../../lib/prisma.js";

import type { VerifiedAccessToken } from "../security/access-token.js";

export async function getMe(identity: VerifiedAccessToken) {
    const session = await prisma.authSession.findFirst({
        where: {
            id: identity.sessionId,
            userId: identity.userId,
            revokedAt: null,
            expiresAt: {
                gt: new Date(),
            },
            user: {
                is: {
                    status: "ACTIVE",
                    emailVerified: true
                }
            }
        },
        select: {
            id: true,
            rememberMe: true,
            issuedAt: true,
            lastUsedAt: true,
            expiresAt: true,
            user: {
                select: {
                    id: true,
                    email: true,
                    firstName: true,
                    lastName: true,
                    status: true,
                    emailVerified: true,
                    lastLoginAt: true,
                    lastLoginIp: true,
                    createdAt: true,
                    updatedAt: true,
                }
            }
        },
    })

    if (!session) {
        throw new AppError({
            statusCode: 401,
            code: "AUTH_SESSION_EXPIRED",
            message: "Session is no longer valid. Please sign in again.",
        });
    }

    return {
        user: {
            id: session.user.id,
            email: session.user.email,
            firstName: session.user.firstName,
            lastName: session.user.lastName,
            status: session.user.status,
            emailVerified: session.user.emailVerified,
            lastLoginAt: session.user.lastLoginAt?.toISOString() ?? null,
            lastLoginIp: session.user.lastLoginIp,
            createdAt: session.user.createdAt.toISOString(),
            updatedAt: session.user.updatedAt.toISOString(),
        },
        session: {
            sessionId: session.id,
            rememberMe: session.rememberMe,
            issuedAt: session.issuedAt.toISOString(),
            lastUsedAt: session.lastUsedAt.toISOString(),
            expiresAt: session.expiresAt.toISOString(),
        }
    }
}