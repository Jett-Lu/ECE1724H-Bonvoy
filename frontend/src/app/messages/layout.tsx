import Link from "next/link";

export const metadata = { title: "Messages" };

export default function MessagesLayout() {
    return <div className="shell page-section">
        <h1 className="editorial-title">Messages</h1>
        <p className="lede">Direct messages aren’t available on the connected backend yet.</p>
        <Link className="text-link" href="/">Back to the journal</Link>
    </div>;
}
