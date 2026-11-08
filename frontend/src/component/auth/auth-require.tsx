"use client";

import { useEffect } from "react";
import type { ReactNode } from "react";
import { useRouter, usePathname } from "next/navigation";
import { ROUTES } from "@/lib/routes";
import {useAuth} from "@/component/auth/auth-provider";

export default function AuthRequire({ children }: { children : ReactNode}) {
    const authContext = useAuth();
    const router = useRouter();
    const pathname = usePathname();

    useEffect(() => {
        if (authContext.status === "unauthenticated") {
            router.replace(`${ROUTES.login}?redirect=${encodeURIComponent(pathname)}`);
        }
    }, [authContext.status, pathname, router]);

    if (authContext.status === "loading") {
        return (
            <></>
        );
    }

    if (authContext.status === "authenticated") {
        return <>{children}</>;
    }

    return null;
}
