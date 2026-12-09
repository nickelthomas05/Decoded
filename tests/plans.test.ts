import { describe, expect, it } from "vitest";
import { formatPrice, FREE_FEATURES, isBilling, PLUS, PLUS_FEATURES, PLUS_PRICES, yearlySavings } from "@/lib/plans";

describe("plans", () => {
  it("formats prices in dollars", () => {
    expect(formatPrice(PLUS.priceCents)).toBe("$4.99");
    expect(formatPrice(500)).toBe("$5.00");
  });
  it("lists the four Plus perks on top of Free", () => {
    expect(PLUS_FEATURES[0]).toBe("Everything in Free");
    expect(PLUS_FEATURES.slice(1)).toHaveLength(4);
    expect(FREE_FEATURES.length).toBeGreaterThan(0);
  });
  it("the yearly plan is cheaper than 12 months", () => {
    expect(PLUS_PRICES.monthly.priceCents).toBe(PLUS.priceCents);
    expect(yearlySavings()).toEqual({ cents: 989, percent: 17, perMonthCents: 417 });
  });
  it("only accepts known billing choices", () => {
    expect(isBilling("yearly")).toBe(true);
    expect(isBilling("weekly")).toBe(false);
    expect(isBilling(null)).toBe(false);
  });
});
