import { Suspense } from "react";
import { InboxHome } from "@/features/messages/messaging";

export default function MessagesPage() {
    return <Suspense fallback={<p className="mail-placeholder" role="status">Loading inbox…</p>}><InboxHome /></Suspense>;
}
