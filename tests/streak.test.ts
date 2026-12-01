import { describe, expect, it } from "vitest";
import { liveStreak, nextStreak } from "@/lib/streak";

describe("nextStreak", () => {
  it("starts at 1 for a first quiz", () => {
    expect(nextStreak({ current: 0, longest: 0, last: null }, "2026-11-30")).toEqual({ current: 1, longest: 1, last: "2026-11-30" });
  });
  it("grows on consecutive days, including across months", () => {
    expect(nextStreak({ current: 4, longest: 4, last: "2026-11-30" }, "2026-12-01")).toEqual({ current: 5, longest: 5, last: "2026-12-01" });
  });
  it("resets to 1 after a missed day but keeps the longest", () => {
    expect(nextStreak({ current: 9, longest: 9, last: "2026-11-27" }, "2026-11-30")).toEqual({ current: 1, longest: 9, last: "2026-11-30" });
  });
  it("doesn't count the same day twice", () => {
    const s = { current: 3, longest: 5, last: "2026-11-30" };
    expect(nextStreak(s, "2026-11-30")).toBe(s);
  });
});

describe("liveStreak", () => {
  it("shows the streak through the next day, then zero", () => {
    const s = { current: 3, longest: 3, last: "2026-11-29" };
    expect(liveStreak(s, "2026-11-29")).toBe(3);
    expect(liveStreak(s, "2026-11-30")).toBe(3);
    expect(liveStreak(s, "2026-12-01")).toBe(0);
    expect(liveStreak({ current: 0, longest: 0, last: null }, "2026-12-01")).toBe(0);
  });
});
