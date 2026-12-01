"use client";

import Link from "next/link";
import { useTransition } from "react";
import { Lock } from "lucide-react";
import { setLevel } from "@/app/actions";
import type { Level } from "@/lib/data";

const OPTIONS: { value: Level; label: string; hint: string }[] = [
  { value: "simple", label: "Simple", hint: "The short version" },
  { value: "detailed", label: "Detailed", hint: "More context (Decoded Plus)" },
];

export function LevelSwitch({ level, plus }: { level: Level; plus: boolean }) {
  const [pending, start] = useTransition();
  return (
    <div role="radiogroup" aria-label="Reading level" className={`inline-flex rounded-full border border-line bg-card p-1 ${pending ? "opacity-60" : ""}`}>
      {OPTIONS.map((o) => {
        const active = level === o.value;
        const cls = `inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold transition ${active ? "bg-ink text-paper" : "text-ink-2 hover:bg-chip"}`;
        if (o.value === "detailed" && !plus) {
          return (
            <Link key={o.value} href="/pricing" title={o.hint} className={cls}>
              <Lock className="size-3.5" /> {o.label}
            </Link>
          );
        }
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            title={o.hint}
            onClick={() => !active && start(() => setLevel(o.value))}
            className={cls}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
