import Link from "next/link";
import { Sparkles } from "lucide-react";
import { formatPrice, PLUS } from "@/lib/plans";

/** Upgrade card shown wherever a Plus perk is locked. */
export function PlusPrompt({ title, body, signedIn, className = "" }: { title: string; body: string; signedIn: boolean; className?: string }) {
  return (
    <div className={`card border-signal/40 bg-signal-soft p-6 ${className}`}>
      <p className="flex items-center gap-2 text-sm font-semibold text-signal">
        <Sparkles className="size-4" /> {PLUS.name}
      </p>
      <p className="mt-2 font-serif text-2xl font-semibold">{title}</p>
      <p className="mt-2 leading-relaxed text-ink-2">{body}</p>
      <Link href={signedIn ? "/pricing" : "/login?next=/pricing"} className="btn btn-primary mt-4">
        See Plus · {formatPrice(PLUS.priceCents)}/month
      </Link>
    </div>
  );
}
