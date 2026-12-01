import { describe, expect, it } from "vitest";
import { formatPrice, FREE_FEATURES, PLUS, PLUS_FEATURES } from "@/lib/plans";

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
});
