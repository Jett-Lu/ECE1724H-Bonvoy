"use client";

import {
    createContext,
    useEffect,
    useState,
    type ReactNode, useContext, useCallback,
} from "react";

import {listenSessionInvalid} from "@/lib/session/session-events";
import {LoginResponse, MeResponse} from "@/features/auth/api/auth-type";
import {runSingleRefreshToken} from "@/lib/request/request";
import {clearAccessToken, getAccessToken, setAccessToken} from "@/lib/session/access-token";
import {authApi} from "@/features/auth/api/auth-api";
import {ApiError, isApiError} from "@/lib/api/api-erros";

type AuthStatus =
    | "loading"
    | "authenticated"
    | "unauthenticated";

type AuthContextValue = {
    me: MeResponse | null;
    status: AuthStatus;
    
    createSession: (response: LoginResponse) => Promise<void>;
    restoreSession: () => Promise<void>;
    clearSession: () => void;
    getMe: () => Promise<MeResponse>;
    logout: () => Promise<void>;
}

const SESSION_INVALID_ERROR_CODES = new Set([
    "AUTH_REFRESH_TOKEN_INVALID",
    "AUTH_REFRESH_TOKEN_REVOKED",
    "AUTH_SESSION_EXPIRED",
    "AUTH_TOKEN_INVALID",
    "AUTH_TOKEN_EXPIRED",
    "AUTH_ACCESS_DENIED",
    "AUTH_ADMIN_ACCESS_DENIED",
]);

export function isSessionInvalidError(error: unknown): error is ApiError {
    return isApiError(error) && SESSION_INVALID_ERROR_CODES.has(error.code);
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode}): ReactNode {
    const [me, setMe] = useState<MeResponse | null>(null);
    const [status, setStatus] = useState<AuthStatus>("loading");
    
    const getMe = useCallback(async () => {
        const response = await authApi.me();
        setMe(response);
        setStatus("authenticated");
        
        return response;
    }, []);
    
    const clearSession = useCallback(() => {
        clearAccessToken();
        setMe(null);
        setStatus("unauthenticated");
    }, []);
    
    const createSession = async (loginResponse: LoginResponse) => {
        setAccessToken(loginResponse.accessToken);
        
        try {
            await getMe();
        } catch (error) {
            clearSession();
            throw error;
        }
    };
    
    const restoreSession = useCallback(async () => {
        try {
            if (!getAccessToken()) {
                await runSingleRefreshToken();
            }
            
            await getMe();
        } catch (error) {
            if (isSessionInvalidError(error)) {
                console.error("Session invalid error:", error);
            }
            
            clearSession();
            return;
        }
    }, [clearSession, getMe])
    
    async function logout() {
        await authApi.logout();
        
        clearSession();
    }
    
    useEffect(() => {
        const unsubscribe = listenSessionInvalid(() => {
            setMe(null);
            setStatus("unauthenticated");
        });
        
        // eslint-disable-next-line react-hooks/set-state-in-effect
        void restoreSession();
        
        return unsubscribe;
    }, [restoreSession]);
    
    const value: AuthContextValue = {
        me,
        status,
        createSession,
        restoreSession,
        clearSession,
        getMe,
        logout,
    }
    
    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    )
}

export function useAuth() {
    const context = useContext(AuthContext);
    
    if (context === null) {
        throw new Error("useAuth must be used within an AuthProvider");
    }
    
    return context;
}