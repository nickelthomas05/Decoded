import { describe, expect, it } from "vitest";
import { duration, fiftyThirtyTwenty, fourPercentMonthly, growSavings, inflate, inTodaysDollars, monthlyPayment, payoff } from "../lib/playground";

describe("growSavings", () => {
  it("with no interest, balance equals what you put in", () => {
    const last = growSavings(100, 50, 0, 2).at(-1)!;
    expect(last).toEqual({ year: 2, contributed: 1300, balance: 1300 });
  });
  it("compounds monthly", () => {
    // $1,000 at 12% compounded monthly for one year = 1000 * 1.01^12
    expect(growSavings(1000, 0, 12, 1).at(-1)!.balance).toBeCloseTo(1126.83, 2);
  });
  it("returns one point per year plus the start", () => expect(growSavings(0, 10, 5, 10)).toHaveLength(11));
});

describe("monthlyPayment", () => {
  it("matches the standard loan formula", () => expect(monthlyPayment(30000, 6, 120)).toBeCloseTo(333.06, 2));
  it("handles zero interest", () => expect(monthlyPayment(1200, 0, 12)).toBe(100));
});

describe("payoff", () => {
  it("pays the loan off in the planned time", () => {
    const p = payoff(30000, 6, monthlyPayment(30000, 6, 120))!;
    expect(p.months).toBe(120);
    expect(p.interest).toBeCloseTo(9967.38, 0);
  });
  it("paying extra finishes sooner", () => {
    const base = monthlyPayment(30000, 6, 120);
    expect(payoff(30000, 6, base + 100)!.months).toBeLessThan(120);
  });
  it("returns null when the payment never beats the interest", () => expect(payoff(5000, 24, 100)).toBeNull());
});

describe("small helpers", () => {
  it("inflate", () => expect(inflate(100, 3, 10)).toBeCloseTo(134.39, 2));
  it("50/30/20", () => expect(fiftyThirtyTwenty(2000)).toEqual({ needs: 1000, wants: 600, savings: 400 }));
  it("duration", () => {
    expect(duration(14)).toBe("1 year, 2 months");
    expect(duration(24)).toBe("2 years");
  });
});

describe("retirement helpers", () => {
  it("4% rule gives monthly income", () => expect(fourPercentMonthly(600_000)).toBe(2000));
  it("today's dollars undoes inflation", () => expect(inTodaysDollars(inflate(100, 3, 10), 3, 10)).toBeCloseTo(100, 6));
});
