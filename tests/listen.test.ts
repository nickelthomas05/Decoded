import { describe, expect, it } from "vitest";
import { toSentences } from "@/lib/speech";

describe("toSentences", () => {
  it("splits text into sentences and drops empty parts", () => {
    expect(toSentences(["Stocks rose.  Bonds fell!", "", "Why it matters."])).toEqual(["Stocks rose.", "Bonds fell!", "Why it matters."]);
  });
  it("keeps a last sentence with no period", () => {
    expect(toSentences(["Rates are up. Loans cost more"])).toEqual(["Rates are up.", "Loans cost more"]);
  });
  it("keeps decimals and dollar amounts together", () => {
    expect(toSentences(["The Fed held rates at 4.5%. Mortgages near $2,000 a month."])).toEqual([
      "The Fed held rates at 4.5%.",
      "Mortgages near $2,000 a month.",
    ]);
  });
});
