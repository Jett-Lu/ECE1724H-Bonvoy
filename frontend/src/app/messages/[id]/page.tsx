import { MessageThread } from "@/features/messages/messaging";

export default async function MessageThreadPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    return <MessageThread id={id} />;
}
