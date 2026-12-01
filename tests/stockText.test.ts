import { describe, expect, it } from "vitest";
import { bigMoney, cleanSearchResults, exchangeName, mentionNames, moveSentence, normalizeSymbol, shortName } from "@/lib/stockText";

describe("normalizeSymbol", () => {
  it("accepts tickers and rejects junk", () => {
    expect(normalizeSymbol("aapl")).toBe("AAPL");
    expect(normalizeSymbol("BRK.B")).toBe("BRK.B");
    expect(normalizeSymbol("")).toBeNull();
    expect(normalizeSymbol("AAPL; drop")).toBeNull();
    expect(normalizeSymbol("TOOLONGSYMBOL")).toBeNull();
  });
});

describe("cleanSearchResults", () => {
  it("keeps US shares and ETFs, drops foreign listings and duplicates", () => {
    const hits = cleanSearchResults([
      { symbol: "AAPL", description: "Apple Inc.", type: "Common Stock" },
      { symbol: "AAPL", description: "Apple Inc.", type: "Common Stock" },
      { symbol: "APC.DE", description: "Apple Inc.", type: "Common Stock" },
      { symbol: "SPY", description: "SPDR S&P 500 ETF", type: "ETP" },
      { symbol: "AAPL240119C", description: "Option", type: "Option" },
    ]);
    expect(hits.map((h) => h.symbol)).toEqual(["AAPL", "SPY"]);
    expect(hits[1].type).toBe("Fund (ETF)");
  });
});

describe("plain-English formatting", () => {
  it("formats market cap from millions", () => {
    expect(bigMoney(5144392.42)).toBe("$5.14 trillion");
    expect(bigMoney(45_300)).toBe("$45.3 billion");
    expect(bigMoney(250)).toBe("$250 million");
  });
  it("shortens company names", () => {
    expect(shortName("Apple Inc.")).toBe("Apple");
    expect(shortName("Ford Motor Co")).toBe("Ford Motor");
    expect(shortName("NVIDIA Corp")).toBe("NVIDIA");
  });
  it("picks names to look for in stories", () => {
    expect(mentionNames("Ford Motor Co")).toEqual(["Ford Motor", "Ford"]);
    expect(mentionNames("General Motors Co")).toEqual(["General Motors"]);
    expect(mentionNames("Apple Inc.")).toEqual(["Apple"]);
  });
  it("names exchanges plainly", () => {
    expect(exchangeName("NASDAQ NMS - GLOBAL MARKET")).toBe("Nasdaq");
    expect(exchangeName("NEW YORK STOCK EXCHANGE, INC.")).toBe("New York Stock Exchange");
    expect(exchangeName("BATS GLOBAL MARKETS, INC.")).toBe("Bats Global Markets");
  });
  it("describes today's move", () => {
    expect(moveSentence("Apple", 351.21, -2.79, -0.7881, 354)).toBe(
      "One share of Apple costs about $351.21. That's down $2.79, or 0.79%, from the last closing price of $354.00.",
    );
  });
});
