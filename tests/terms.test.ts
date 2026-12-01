import { describe, expect, it } from "vitest";
import { segmentText, slugify, type Term } from "@/lib/terms";

const t = (term: string): Term => ({ slug: slugify(term), term, definition: `${term} def` });

describe("slugify", () => {
  it("makes URL-safe slugs", () => {
    expect(slugify("Interest Rate")).toBe("interest-rate");
    expect(slugify("S&P 500")).toBe("sp-500");
    expect(slugify("  Price-to-earnings  ratio ")).toBe("price-to-earnings-ratio");
  });
});

describe("segmentText", () => {
  it("returns the text untouched with no terms", () => {
    expect(segmentText("hello", [])).toEqual([{ text: "hello" }]);
  });
  it("prefers the longest match and highlights only the first appearance", () => {
    const segs = segmentText("The interest rate rose. Rates and the interest rate matter.", [t("rate"), t("interest rate")]);
    const hits = segs.filter((s) => s.term).map((s) => s.text);
    expect(hits).toEqual(["interest rate"]);
    expect(segs.map((s) => s.text).join("")).toBe("The interest rate rose. Rates and the interest rate matter.");
  });
  it("matches case-insensitively on whole words only", () => {
    const segs = segmentText("Inflation hit. Deflationary fears faded.", [t("inflation")]);
    expect(segs.filter((s) => s.term).map((s) => s.text)).toEqual(["Inflation"]);
  });
  it("escapes special characters in terms", () => {
    const segs = segmentText("The S&P 500 fell.", [t("S&P 500")]);
    expect(segs.filter((s) => s.term).map((s) => s.text)).toEqual(["S&P 500"]);
  });
});
