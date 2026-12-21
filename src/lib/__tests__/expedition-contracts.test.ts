import { describe, expect, it } from "vitest";
import { ashSealCostForRemainingSeconds, calculateExpeditionGold } from "../expedition-contracts";

describe("expedition contracts", () => {
  it("charges ash seals per started five-minute segment", () => {
    expect(ashSealCostForRemainingSeconds(0)).toBe(0);
    expect(ashSealCostForRemainingSeconds(1)).toBe(1);
    expect(ashSealCostForRemainingSeconds(300)).toBe(1);
    expect(ashSealCostForRemainingSeconds(301)).toBe(2);
    expect(ashSealCostForRemainingSeconds(2700)).toBe(9);
  });

  it("applies gold bonus percentages deterministically", () => {
    expect(calculateExpeditionGold(100, 50)).toEqual({ base: 100, gold: 150, bonus: 50, goldGainPct: 50 });
    expect(calculateExpeditionGold(0, 0)).toEqual({ base: 1, gold: 1, bonus: 0, goldGainPct: 0 });
    expect(() => calculateExpeditionGold(Number.POSITIVE_INFINITY, 10)).toThrow();
    expect(() => calculateExpeditionGold(100, Number.NaN)).toThrow();
  });
});
