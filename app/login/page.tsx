import { supabaseConfigured } from "@/lib/supabase/server";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "Sign in · Decoded" };

export default async function Login({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { next } = await searchParams;
  return (
    <div className="grid min-h-[60vh] place-items-center">
      <div className="card w-full max-w-sm p-7">
        <p className="font-serif text-3xl font-semibold tracking-tight">
          Decoded<span className="text-signal">.</span>
        </p>
        <p className="mb-6 mt-2 text-sm text-ink-2">Sign in to take the daily quiz and keep your streak going. Reading stories is always free, no account needed.</p>
        {supabaseConfigured() ? (
          <LoginForm next={next ?? "/"} />
        ) : (
          <p className="text-sm text-down">Sign-in isn&apos;t set up yet. Add the Supabase keys to .env.local (see README).</p>
        )}
      </div>
    </div>
  );
}
