import Link from "next/link";
import { unsubscribeByToken } from "@/lib/email-settings";
import { redirect } from "next/navigation";

export const metadata = { title: "Unsubscribe · Decoded", robots: { index: false } };

export default async function Unsubscribe({ searchParams }: { searchParams: Promise<{ token?: string; done?: string }> }) {
  const { token = "", done } = await searchParams;

  async function confirm() {
    "use server";
    const ok = await unsubscribeByToken(token);
    redirect(`/email/unsubscribe?done=${ok ? "1" : "0"}`);
  }

  return (
    <div className="card mx-auto mt-6 max-w-md p-6 text-center">
      {done === "1" ? (
        <>
          <h1 className="font-serif text-3xl font-semibold">You&apos;re unsubscribed</h1>
          <p className="mt-2 text-ink-2">No more daily emails. You can turn them back on anytime from your progress page.</p>
        </>
      ) : done === "0" ? (
        <>
          <h1 className="font-serif text-3xl font-semibold">That link didn&apos;t work</h1>
          <p className="mt-2 text-ink-2">Sign in and turn off the daily email from your progress page instead.</p>
        </>
      ) : (
        <>
          <h1 className="font-serif text-3xl font-semibold">Stop the daily email?</h1>
          <p className="mt-2 text-ink-2">You&apos;ll still be able to read the briefing on the site anytime.</p>
          <form action={confirm} className="mt-5">
            <button className="btn btn-primary w-full">Yes, unsubscribe me</button>
          </form>
        </>
      )}
      <Link href="/" className="mt-4 inline-block text-sm text-muted hover:underline">
        Back to the briefing
      </Link>
    </div>
  );
}
