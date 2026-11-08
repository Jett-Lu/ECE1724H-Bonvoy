export type AuthUserStatus =
    | "ACTIVE"
    | "DISABLED"
    | "PENDING_VERIFICATION";

export type AuthSessionRiskLevel = "LOW" | "MEDIUM" | "HIGH";

export type AuthUser = {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    roles: string[];
    permissions: string[];
    status: AuthUserStatus;
    emailVerified: boolean;
};

export type LoginInput = {
    email: string;
    password: string;
    rememberMe: boolean;
};

export type LoginResponse = {
    accessToken: string;
    tokenType: string;
    expiresIn: number;
    expiresAt: string;
    user: AuthUser;
    session: {
        sessionId: string;
        newDevice: boolean;
        riskLevel: AuthSessionRiskLevel;
    };
};

export type MeResponse = {
    user: AuthUser & {
        lastLoginAt: string | null;
        lastLoginIp: string | null;
        createdAt: string;
        updatedAt: string;
    };
    session: {
        sessionId: string;
        rememberMe: boolean;
        trusted: boolean;
        newDevice: boolean;
        riskLevel: AuthSessionRiskLevel;
        issuedAt: string;
        lastUsedAt: string;
        expiresAt: string;
    };
};

export type RefreshResponse = {
    accessToken: string;
    tokenType: string;
    accessTokenExpiresIn: number;
    accessTokenExpiresAt: string;
};

export type LogoutResponse = {
    result: string;
};