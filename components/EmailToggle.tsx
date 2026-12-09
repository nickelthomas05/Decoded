"use client";

import { useState, useTransition } from "react";
import { Mail } from "lucide-react";
import { setEmailBriefing } from "@/app/actions";

/** On/off switch for the daily briefing email. */
export function EmailToggle({ initial, email }: { initial: boolean; email: string }) {
  const [on, setOn] = useState(initial);
  const [error, setError] = useState(false);
  const [pending, start] = useTransition();

  const flip = () =>
    start(async () => {
      const next = !on;
      setOn(next);
      setError(false);
      if (!(await setEmailBriefing(next))) {
        setOn(!next);
        setError(true);
      }
    });

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <Mail className="mt-0.5 size-5 shrink-0 text-signal" />
          <div>
            <p className="font-semibold">Daily briefing email</p>
            <p className="text-sm text-ink-2">
              The 5 biggest stories each morning, in plain English, sent to <span className="font-medium">{email}</span>. Unsubscribe anytime.
            </p>
          </div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-label="Daily briefing email"
          disabled={pending}
          onClick={flip}
          className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${on ? "bg-signal" : "bg-line"} disabled:opacity-60`}
        >
          <span className={`absolute top-1 size-5 rounded-full bg-white shadow transition-all ${on ? "left-6" : "left-1"}`} />
        </button>
      </div>
      {error && <p className="mt-2 text-sm text-down">That didn&apos;t save. Try again.</p>}
    </div>
  );
}
