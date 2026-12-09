import { describe, expect, it } from "vitest";
import { EMAIL_STORIES, briefingSubject, pickEmailStories, renderBriefingEmail } from "@/lib/email";

const story = (id: string, importance: number, headline = `Headline ${id}`) => ({
  id,
  category: "Markets",
  importance,
  headline_plain: headline,
  tldr: `Summary ${id}`,
  why_it_matters: [`Matters ${id}`],
  source: "Reuters",
  published_at: "2026-12-08T12:00:00Z",
});

const base = { dateLabel: "Tuesday, December 8", siteUrl: "https://decoded.example", unsubscribeUrl: "https://decoded.example/api/email/unsubscribe?token=abc", streak: 0, postalAddress: null };

describe("daily email", () => {
  it("picks the biggest stories, capped", () => {
    const imps = [1, 5, 3, 4, 2, 5, 1, 3, 2, 4, 1, 3, 2, 1];
    const picked = pickEmailStories(imps.map((imp, i) => story(`s${i}`, imp)));
    expect(picked).toHaveLength(EMAIL_STORIES);
    expect(picked.map((s) => s.importance)).toEqual([...imps].sort((a, b) => b - a).slice(0, EMAIL_STORIES));
  });
  it("leads the subject with the top headline and counts the rest", () => {
    expect(briefingSubject([story("a", 5, "The Fed held rates steady"), story("b", 3)])).toBe("The Fed held rates steady (+1 more)");
    expect(briefingSubject([story("a", 5, "x ".repeat(60))]).length).toBeLessThanOrEqual(71);
  });
  it("escapes story text so it can't break the email", () => {
    const { html } = renderBriefingEmail({ ...base, stories: [story("a", 5, `Stocks <script>alert(1)</script> & "bonds"`)] });
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
  });
  it("always includes an unsubscribe link, in HTML and plain text", () => {
    const { html, text } = renderBriefingEmail({ ...base, stories: [story("a", 5)] });
    expect(html).toContain(base.unsubscribeUrl);
    expect(text).toContain(base.unsubscribeUrl);
  });
  it("is a quick scan: headline and a short summary, no long sections", () => {
    const { html, text } = renderBriefingEmail({ ...base, stories: [story("a", 5)] });
    expect(html).toContain("Headline a");
    expect(html).toContain("Summary a");
    expect(html).not.toContain("Matters a");
    expect(text).not.toContain("Why it matters");
  });
  it("links to the rest of the day's stories when the email doesn't show them all", () => {
    expect(renderBriefingEmail({ ...base, totalToday: 25, stories: [story("a", 5)] }).html).toContain("See all 25 of today");
    expect(renderBriefingEmail({ ...base, totalToday: 1, stories: [story("a", 5)] }).html).not.toContain("See all");
  });
  it("mentions the streak when there is one, and the postal address when set", () => {
    const { html, text } = renderBriefingEmail({ ...base, streak: 6, postalAddress: "PO Box 1, Fargo, ND", stories: [story("a", 5)] });
    expect(html).toContain("6-day streak");
    expect(text).toContain("PO Box 1, Fargo, ND");
  });
});
