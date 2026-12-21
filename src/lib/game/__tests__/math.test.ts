import { describe, expect, it } from "vitest";
import { clamp, diminishingReturns, round2, toUtcDateKey } from "../math";

describe("game math", () => {
  it("clamps values", () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-1, 0, 10)).toBe(0);
    expect(clamp(11, 0, 10)).toBe(10);
  });

  it("approaches the diminishing-returns cap without exceeding it", () => {
    expect(diminishingReturns(0, 100, 50)).toBe(0);
    expect(diminishingReturns(50, 100, 50)).toBeCloseTo(50);
    expect(diminishingReturns(10_000, 100, 50)).toBeLessThan(100);
    expect(diminishingReturns(-10, 100, 50)).toBe(0);
    expect(diminishingReturns(100, 0, 50)).toBe(0);
  });

  it("rounds to two decimals and formats UTC date keys", () => {
    expect(round2(1.005)).toBe(1);
    expect(round2(1.234)).toBe(1.23);
    expect(toUtcDateKey(new Date("2026-12-20T23:59:59Z"))).toBe("2026-12-20");
  });
});
