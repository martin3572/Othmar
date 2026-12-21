import { describe, expect, it } from "vitest";
import {
  allocationFromTotals,
  applyAllocationPoint,
  canAllocatePoint,
  emptyAllocations,
  maxAllocPointsForLevel,
  normalizeAllocation,
  respecAllocations,
  totalAllocatedPoints,
  totalsFromAllocations,
  unspentPoints,
  validateAllocation,
} from "../attributes";

describe("attribute allocations", () => {
  it("starts every attribute at the configured base", () => {
    expect(totalsFromAllocations(emptyAllocations())).toEqual({
      strength: 10,
      agility: 10,
      intelligence: 10,
      endurance: 10,
      luck: 10,
    });
  });

  it("derives allocations from legacy totals without a stat cap", () => {
    expect(allocationFromTotals({ strength: 25, agility: 10, intelligence: 5, endurance: 200, luck: 10 })).toEqual({
      strength: 15,
      agility: 0,
      intelligence: 0,
      endurance: 190,
      luck: 0,
    });
  });

  it("normalizes invalid allocation values", () => {
    expect(normalizeAllocation({ strength: 12.5, agility: -2, intelligence: 500.9, endurance: null } as never)).toEqual({
      strength: 12,
      agility: 0,
      intelligence: 500,
      endurance: 0,
      luck: 0,
    });
  });

  it("grants five points per level and stops at max level", () => {
    expect(maxAllocPointsForLevel(1)).toBe(0);
    expect(maxAllocPointsForLevel(2)).toBe(5);
    expect(maxAllocPointsForLevel(100)).toBe(495);
    expect(maxAllocPointsForLevel(1000)).toBe(495);
  });

  it("validates point budget but does not cap individual stats", () => {
    const valid = { ...emptyAllocations(), strength: 5, agility: 5 };
    expect(validateAllocation(valid, 3)).toEqual([]);
    expect(validateAllocation(valid, 2).length).toBeGreaterThan(0);
    const highSingleStat = { ...emptyAllocations(), strength: 91 };
    expect(validateAllocation(highSingleStat, 100)).toEqual([]);
  });

  it("allocates, reports unspent points, and respecs", () => {
    const start = emptyAllocations();
    expect(canAllocatePoint(start, 1, "strength").ok).toBe(false);
    expect(canAllocatePoint(start, 2, "strength").ok).toBe(true);
    const next = applyAllocationPoint(start, "strength");
    expect(next.strength).toBe(1);
    expect(totalAllocatedPoints(next)).toBe(1);
    expect(unspentPoints(2, next)).toBe(4);
    expect(respecAllocations(next)).toEqual(emptyAllocations());
  });
});
