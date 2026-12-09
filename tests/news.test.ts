import { describe, expect, it } from "vitest";
import { filterNews, isClickbait, isFreeSource, type RawNews } from "@/lib/news";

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

describe("isClickbait", () => {
  it("drops stock-tip and listicle headlines", () => {
    for (const h of [
      "Prediction: 2 Stocks That Will Be Worth More Than Apple by the End of 2027",
      "The Best 3 Subscription Stocks to Buy and Hold Through 2030",
      "Could Netflix Stock Lose Half Its Value Again?",
      "Is Fiserv (FISV) A Bargain On Walmart Pay By Bank Launch?",
      "Netflix’s Forward P/E Is 16x, 48% Below Its 5-Year Average",
      "Top 3 AI Stocks With Revenue Growth Up To 21%",
      "Morningstar (MORN) Could Be 4% Undervalued Following Its AI Push",
      "22% of Berkshire Hathaway's Portfolio Is in 1 Unstoppable Stock",
      "MSCI Just Removed Strategy Stock From Its Indexes. Here's the Contrarian Case for Buying",
    ])
      expect(isClickbait(h), h).toBe(true);
  });
  it("keeps real news", () => {
    for (const h of ["Netflix is coming to the Las Vegas Strip", "Amazon joins a $10 billion bet on Elon Musk's biggest rival", "Starbucks raises prices on lattes"])
      expect(isClickbait(h), h).toBe(false);
  });
});
