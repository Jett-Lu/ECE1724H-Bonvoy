import { request } from "@/lib/request/request";
import {LoginInput, LoginResponse, LogoutResponse, MeResponse} from "@/features/auth/api/auth-type";

const AUTH_ENDPOINTS = {
    login: "/api/auth/login",
    logout: "/api/auth/logout",
    me: "/api/auth/me",
} as const;

export const authApi = {
    login: (input: LoginInput) => {
        return request<LoginResponse>(AUTH_ENDPOINTS.login, {
            method: "POST",
            body: input,
            headers: { "Content-Type": "application/json" },
            auth: false,
            cache: "no-store",
            skipAuthRefresh: false
        })
    },
    me: (): Promise<MeResponse> => {
        return request<MeResponse>(AUTH_ENDPOINTS.me, {
            method: "GET"
        })
    },
    logout: (): Promise<LogoutResponse> => {
        return request<LogoutResponse>(AUTH_ENDPOINTS.logout, {
            method: "POST"
        })
    },
}