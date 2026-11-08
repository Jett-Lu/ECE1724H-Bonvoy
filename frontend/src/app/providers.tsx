"use client"

import React, {useState} from "react";
import {QueryClient, QueryClientProvider} from "@tanstack/react-query";
import {AuthProvider} from "@/component/auth/auth-provider";

export default function Providers({children} : {children: React.ReactNode}) : React.ReactNode {
    const [client] = useState(() => new QueryClient());
    
    return (
        <QueryClientProvider client={client}>
            <AuthProvider>
                {children}
            </AuthProvider>
        </QueryClientProvider>
    )
}