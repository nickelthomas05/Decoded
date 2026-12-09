import { describe, expect, it } from "vitest";
import { cleanHeadline, readableSourceUrl } from "@/lib/source-link";

const google = "https://news.google.com/rss/articles/CBMiywFBVV95cUxQ?oc=5";

describe("source links", () => {
  it("leaves normal publisher links alone", () => {
    const url = "https://www.cnbc.com/2026/12/08/amazon-delivery-robot-test-austin.html";
    expect(readableSourceUrl({ source_url: url, source: "CNBC", original_headline: "x" })).toBe(url);
  });
  it("sends Google News redirects for Reuters to Reuters' own search for the headline", () => {
    expect(readableSourceUrl({ source_url: google, source: "Reuters", original_headline: "Oil edges lower as US crude rises - Reuters" })).toBe(
      "https://www.reuters.com/site-search/?query=Oil%20edges%20lower%20as%20US%20crude%20rises",
    );
  });
  it("falls back to a web search for publishers without a known search page", () => {
    const url = readableSourceUrl({ source_url: google, source: "Barron's", original_headline: "Stocks slip - Barron's" });
    expect(url.startsWith("https://duckduckgo.com/?q=")).toBe(true);
    expect(decodeURIComponent(url)).toContain('"Stocks slip" Barron\'s');
  });
  it("strips the publisher name from the end of a headline", () => {
    expect(cleanHeadline("Saudi tower damaged - Reuters", "Reuters")).toBe("Saudi tower damaged");
    expect(cleanHeadline("No suffix here", "Reuters")).toBe("No suffix here");
  });
});
