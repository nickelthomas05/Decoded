/** Money math for the Playground. Rates are yearly percentages (5 means 5%). Everything compounds monthly. */

export type GrowthYear = { year: number; contributed: number; balance: number };

/** Savings that start at `start`, get `monthly` added each month and earn `rate`% a year. */
export function growSavings(start: number, monthly: number, rate: number, years: number): GrowthYear[] {
  const i = rate / 100 / 12;
  let balance = start;
  let contributed = start;
  const out: GrowthYear[] = [{ year: 0, contributed, balance }];
  for (let m = 1; m <= Math.round(years * 12); m++) {
    balance = balance * (1 + i) + monthly;
    contributed += monthly;
    if (m % 12 === 0) out.push({ year: m / 12, contributed, balance });
  }
  return out;
}

/** Fixed monthly payment that pays off `principal` in `months` at `rate`%. */
export function monthlyPayment(principal: number, rate: number, months: number): number {
  if (principal <= 0 || months <= 0) return 0;
  const i = rate / 100 / 12;
  return i === 0 ? principal / months : (principal * i) / (1 - (1 + i) ** -months);
}

export type Payoff = { months: number; interest: number; totalPaid: number } | null;

/** How long a balance takes to pay off with a fixed monthly payment. null if the payment never covers the interest. */
export function payoff(balance: number, rate: number, payment: number, maxMonths = 1200): Payoff {
  const i = rate / 100 / 12;
  let left = balance;
  let interest = 0;
  let months = 0;
  while (left > 0.005) {
    const charge = left * i;
    if (payment <= charge || months >= maxMonths) return null;
    interest += charge;
    left = left + charge - Math.min(payment, left + charge);
    months++;
  }
  return { months, interest, totalPaid: balance + interest };
}

/** What something that costs `amount` today will cost after `years` of `rate`% inflation. */
export function inflate(amount: number, rate: number, years: number): number {
  return amount * (1 + rate / 100) ** years;
}

/** The 50/30/20 guideline: needs, wants, savings. */
export function fiftyThirtyTwenty(income: number) {
  return { needs: income * 0.5, wants: income * 0.3, savings: income * 0.2 };
}

export const money = (n: number, cents = false) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: cents ? 2 : 0, minimumFractionDigits: cents ? 2 : 0 });

export function duration(months: number): string {
  const y = Math.floor(months / 12);
  const m = months % 12;
  const parts = [y && `${y} year${y === 1 ? "" : "s"}`, m && `${m} month${m === 1 ? "" : "s"}`].filter(Boolean);
  return parts.join(", ") || "0 months";
}

/**
 * Monthly income a retirement balance can roughly support under the common "4% rule":
 * withdraw 4% of the starting balance in year one, which has historically lasted about 30 years.
 */
export const fourPercentMonthly = (balance: number) => (balance * 0.04) / 12;

/** What a future amount is worth in today's dollars after `years` of `rate`% inflation. */
export const inTodaysDollars = (amount: number, rate: number, years: number) => amount / (1 + rate / 100) ** years;
