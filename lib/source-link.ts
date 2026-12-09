/**
 * Where "Read the original" should go. Some feeds deliver articles (Reuters especially) as Google News
 * redirects, which Google often blocks with a "We're sorry" page. For those, send readers to the
 * publisher's own search for the exact headline instead, which reliably lists the article first.
 */

const SITE_SEARCH: Record<string, (q: string) => string> = {
  reuters: (q) => `https://www.reuters.com/site-search/?query=${q}`,
  "associated press": (q) => `https://apnews.com/search?q=${q}`,
  ap: (q) => `https://apnews.com/search?q=${q}`,
  cnbc: (q) => `https://www.cnbc.com/search/?query=${q}`,
  marketwatch: (q) => `https://www.marketwatch.com/search?q=${q}`,
};

/** "Oil edges lower - Reuters" -> "Oil edges lower" */
export function cleanHeadline(headline: string, source: string): string {
  const name = source.trim().toLowerCase();
  const parts = headline.split(/\s+[-–—|]\s+/);
  if (parts.length > 1 && parts[parts.length - 1].trim().toLowerCase() === name) parts.pop();
  return parts.join(" - ").trim();
}

export function isGoogleRedirect(url: string): boolean {
  try {
    const host = new URL(url).hostname;
    return host === "news.google.com" || host.endsWith(".news.google.com");
  } catch {
    return false;
  }
}

export function readableSourceUrl(s: { source_url: string; source: string; original_headline: string }): string {
  if (!isGoogleRedirect(s.source_url)) return s.source_url;
  const q = encodeURIComponent(cleanHeadline(s.original_headline, s.source));
  const site = SITE_SEARCH[s.source.trim().toLowerCase()];
  return site ? site(q) : `https://duckduckgo.com/?q=${encodeURIComponent(`"${cleanHeadline(s.original_headline, s.source)}" ${s.source}`)}`;
}
