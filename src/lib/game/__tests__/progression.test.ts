import { describe, expect, it } from "vitest";
import { addCharacterExperience, normalizeLevel, xpRequiredForLevel, xpToNextLevel } from "../progression";
import { BALANCE } from "../balance";

describe("progression", () => {
  it("uses the configured XP curve", () => {
    const expected = (level: number) =>
      Math.round(BALANCE.PROGRESSION.xpBase * level ** BALANCE.PROGRESSION.xpExponent + BALANCE.PROGRESSION.xpLinear * (level - 1));
    expect(xpRequiredForLevel(1)).toBe(expected(1));
    expect(xpRequiredForLevel(2)).toBe(expected(2));
    expect(xpRequiredForLevel(99)).toBe(expected(99));
    expect(xpRequiredForLevel(100)).toBe(0);
    expect(() => xpRequiredForLevel(0)).toThrow(RangeError);
  });

  it("carries overflow XP across multiple levels", () => {
    const first = xpRequiredForLevel(1);
    const second = xpRequiredForLevel(2);
    const result = addCharacterExperience(1, 0, first + second + 7);
    expect(result.level).toBe(3);
    expect(result.xp).toBe(7);
    expect(result.levelsGained).toBe(2);
    expect(result.statPointsAwarded).toBe(10);
    expect(result.xpToNext).toBe(xpRequiredForLevel(3) - 7);
  });

  it("caps at level 100 with no next XP target", () => {
    const result = addCharacterExperience(100, 0, 1_000_000);
    expect(result.level).toBe(100);
    expect(result.xp).toBe(0);
    expect(result.xpToNext).toBeNull();
    expect(result.statPointsAwarded).toBe(0);
    expect(xpToNextLevel(100, 0)).toBeNull();
  });

  it("rejects invalid inputs", () => {
    expect(() => addCharacterExperience(0, 0, 1)).toThrow(RangeError);
    expect(() => addCharacterExperience(1, -1, 1)).toThrow(RangeError);
    expect(() => addCharacterExperience(1, 0, -1)).toThrow(RangeError);
    expect(normalizeLevel(500)).toBe(100);
    expect(normalizeLevel("5")).toBe(1);
  });
});
