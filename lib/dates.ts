// The feed is published on US Central time, so "today" means today in Chicago.
export const FEED_TZ = "America/Chicago";

/** YYYY-MM-DD for `date` in the feed's time zone. */
export function feedDate(date: Date = new Date(), tz = FEED_TZ): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

/** Shift a YYYY-MM-DD date by whole days. */
export function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** "Monday, November 30" */
export function prettyDate(iso: string): string {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });
}

/** "3h ago", "just now", "2d ago" */
export function timeAgo(when: string | Date, now: Date = new Date()): string {
  const mins = Math.round((now.getTime() - new Date(when).getTime()) / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.round(hrs / 24)}d ago`;
}
