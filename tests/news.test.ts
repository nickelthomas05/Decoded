import { describe, expect, it } from "vitest";
import { filterNews, isFreeSource, type RawNews, fromMarketaux } from "@/lib/news";

const now = new Date("2026-11-30T15:00:00Z");
const ts = (hoursAgo: number) => now.getTime() / 1000 - hoursAgo * 3600;
const item = (over: Partial<RawNews>): RawNews => ({ id: 1, headline: "Fed holds rates", summary: "s", source: "Reuters", url: "https://x.com/a", datetime: ts(1), ...over });

describe("isFreeSource", () => {
  it("accepts free publishers and rejects paywalled ones", () => {
    expect(isFreeSource("Yahoo")).toBe(true);
    expect(isFreeSource("CNBC")).toBe(true);
    expect(isFreeSource("MarketWatch")).toBe(true);
    expect(isFreeSource("Bloomberg")).toBe(false);
    expect(isFreeSource("SeekingAlpha")).toBe(false);
  });
});

describe("filterNews", () => {
  it("keeps fresh free-source items and drops stale, paywalled, duplicate, and broken ones", () => {
    const out = filterNews(
      [
        item({ id: 1 }),
        item({ id: 2, url: "https://x.com/old", datetime: ts(30) }),
        item({ id: 3, url: "https://x.com/bb", source: "Bloomberg" }),
        item({ id: 4 }), // duplicate URL
        item({ id: 5, url: "http://insecure.com" }),
        item({ id: 6, url: "https://x.com/empty", headline: "  " }),
      ],
      now,
    );
    expect(out.map((n) => n.id)).toEqual([1]);
  });
});

describe("fromMarketaux", () => {
  const article = {
    uuid: "abc-123",
    title: " Fed holds rates steady ",
    description: "The Federal Reserve kept rates unchanged.",
    snippet: "WASHINGTON (AP) — The Federal...",
    url: "https://apnews.com/article/fed-rates",
    source: "apnews.com",
    published_at: "2026-12-08T14:30:00.000000Z",
  };
  it("maps to the Finnhub shape with a readable publisher name", () => {
    const n = fromMarketaux(article);
    expect(n).toMatchObject({ headline: "Fed holds rates steady", summary: "The Federal Reserve kept rates unchanged.", source: "AP News", url: article.url });
    expect(n.datetime).toBe(Date.parse("2026-12-08T14:30:00Z") / 1000);
    expect(n.id).toBe(fromMarketaux(article).id);
  });
  it("falls back to the snippet and passes the free-source filter", () => {
    const n = fromMarketaux({ ...article, description: null, source: "www.cnbc.com" });
    expect(n.summary).toBe(article.snippet);
    expect(n.source).toBe("CNBC");
    expect(filterNews([n], new Date("2026-12-08T20:00:00Z"))).toHaveLength(1);
  });
});
