/** The daily briefing email: plain HTML tables with inline styles, because that's what email apps reliably show. */

export type EmailStory = { id: string; category: string; importance: number; headline_plain: string; tldr: string; why_it_matters: string[]; source: string };

export type BriefingEmailInput = {
  stories: EmailStory[];
  /** How many stories the day has in all, for the "see all" link. */
  totalToday?: number;
  dateLabel: string;
  siteUrl: string;
  unsubscribeUrl: string;
  streak: number;
  postalAddress: string | null;
};

/** A quick scan: the day's biggest headlines, each with a line or two. */
export const EMAIL_STORIES = 10;

const C = { paper: "#f7f4ec", card: "#fffdf8", ink: "#16202e", ink2: "#3c4757", muted: "#6b7482", line: "#e4ded0", signal: "#0d8a5f", soft: "#dcf2e8" };
const SERIF = "Georgia, 'Times New Roman', serif";
const SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
const BIG_DEAL = ["", "Minor", "Worth knowing", "Notable", "Big deal", "Huge deal"];

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function pickEmailStories<S extends { importance: number; published_at?: string }>(stories: S[]): S[] {
  return [...stories].sort((a, b) => b.importance - a.importance || (b.published_at ?? "").localeCompare(a.published_at ?? "")).slice(0, EMAIL_STORIES);
}

export function briefingSubject(stories: EmailStory[]): string {
  const lead = stories[0]?.headline_plain ?? "Today's money news";
  const short = lead.length > 70 ? `${lead.slice(0, 67).replace(/\s+\S*$/, "")}…` : lead;
  return stories.length > 1 ? `${short} (+${stories.length - 1} more)` : short;
}

export function renderBriefingEmail(i: BriefingEmailInput): { subject: string; html: string; text: string } {
  const subject = briefingSubject(i.stories);
  const link = (path: string) => `${i.siteUrl}${path}`;
  const streakLine =
    i.streak > 0 ? `You're on a ${i.streak}-day streak. Today's quiz keeps it going.` : "Take today's quiz: 8 quick questions on the stories below.";

  const more = (i.totalToday ?? i.stories.length) - i.stories.length;
  const storyRows = i.stories
    .map(
      (s, n) => `
      <tr><td style="padding:16px 0;${n ? `border-top:1px solid ${C.line};` : ""}">
        <p style="margin:0 0 4px;font:600 11px ${SANS};letter-spacing:.06em;text-transform:uppercase;color:${C.muted};">${esc(s.category)}${s.importance >= 4 ? ` · <span style="color:${C.signal};">${BIG_DEAL[s.importance]}</span>` : ""}</p>
        <a href="${link(`/story/${s.id}`)}" style="text-decoration:none;color:${C.ink};font:600 19px/1.3 ${SERIF};">${esc(s.headline_plain)}</a>
        <p style="margin:6px 0 0;font:15px/1.5 ${SANS};color:${C.ink2};">${esc(s.tldr)}</p>
      </td></tr>`,
    )
    .join("");

  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:${C.paper};">
<div style="display:none;max-height:0;overflow:hidden;">${esc(i.stories[0]?.tldr ?? "")}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.paper};"><tr><td align="center" style="padding:24px 12px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;">
    <tr><td style="padding:0 4px 16px;">
      <a href="${link("/")}" style="text-decoration:none;font:600 26px ${SERIF};color:${C.ink};">Decoded<span style="color:${C.signal};">.</span></a>
      <p style="margin:2px 0 0;font:14px ${SANS};color:${C.muted};">${esc(i.dateLabel)} · The money news, in plain English</p>
    </td></tr>
    <tr><td style="background:${C.card};border:1px solid ${C.line};border-radius:14px;padding:6px 24px 8px;">
      <p style="margin:14px 0 2px;font:14px ${SANS};color:${C.muted};">Today's biggest stories. Tap a headline to read it in plain English.</p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${storyRows}</table>
      ${more > 0 ? `<p style="margin:4px 0 14px;padding-top:14px;border-top:1px solid ${C.line};font:600 15px ${SANS};"><a href="${link("/")}" style="color:${C.signal};">See all ${i.totalToday} of today's stories →</a></p>` : ""}
    </td></tr>
    <tr><td style="padding:16px 0 0;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.soft};border-radius:14px;"><tr><td style="padding:18px 24px;">
        <p style="margin:0;font:600 18px ${SERIF};color:${C.ink};">${esc(streakLine)}</p>
        <p style="margin:12px 0 0;"><a href="${link("/quiz")}" style="display:inline-block;background:${C.signal};color:#fff;text-decoration:none;font:600 15px ${SANS};padding:10px 18px;border-radius:999px;">Take today's quiz</a></p>
      </td></tr></table>
    </td></tr>
    <tr><td style="padding:20px 4px 0;font:12px/1.6 ${SANS};color:${C.muted};">
      You're getting this because you turned on the daily email at Decoded. Educational content, not financial advice.<br>
      <a href="${esc(i.unsubscribeUrl)}" style="color:${C.muted};">Unsubscribe</a> · <a href="${link("/me")}" style="color:${C.muted};">Email settings</a> · <a href="${link("/privacy")}" style="color:${C.muted};">Privacy</a>
      ${i.postalAddress ? `<br>${esc(i.postalAddress)}` : ""}
    </td></tr>
  </table>
</td></tr></table>
</body></html>`;

  const text = [
    `Decoded · ${i.dateLabel}`,
    "",
    ...i.stories.flatMap((s, n) => [`${n + 1}. ${s.headline_plain}`, s.tldr, link(`/story/${s.id}`), ""]),
    ...(more > 0 ? [`See all ${i.totalToday} of today's stories: ${link("/")}`, ""] : []),
    streakLine,
    link("/quiz"),
    "",
    "Educational content, not financial advice.",
    `Unsubscribe: ${i.unsubscribeUrl}`,
    ...(i.postalAddress ? [i.postalAddress] : []),
  ].join("\n");

  return { subject, html, text };
}
