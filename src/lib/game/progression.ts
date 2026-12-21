import { BALANCE } from "./balance";
import { clamp } from "./math";

export type XpProgress = {
  level: number;
  xp: number;
  xpToNext: number | null;
  statPointsAwarded: number;
  levelsGained: number;
};

export function xpRequiredForLevel(level: number): number {
  if (!Number.isInteger(level) || level < 1 || level > BALANCE.PROGRESSION.maxLevel) {
    throw new RangeError("Character level is outside the supported range.");
  }
  if (level >= BALANCE.PROGRESSION.maxLevel) return 0;
  const raw = BALANCE.PROGRESSION.xpBase * Math.pow(level, BALANCE.PROGRESSION.xpExponent) + BALANCE.PROGRESSION.xpLinear * (level - 1);
  return Math.max(1, Math.round(raw));
}

export function xpToNextLevel(level: number, xp: number): number | null {
  if (level >= BALANCE.PROGRESSION.maxLevel) return null;
  return Math.max(0, xpRequiredForLevel(level) - xp);
}

export function addCharacterExperience(level: number, xp: number, xpToAdd: number): XpProgress {
  if (!Number.isInteger(level) || level < 1 || level > BALANCE.PROGRESSION.maxLevel) {
    throw new RangeError("Character level is outside the supported range.");
  }
  if (!Number.isInteger(xp) || xp < 0) {
    throw new RangeError("Character XP cannot be negative.");
  }
  if (!Number.isInteger(xpToAdd) || xpToAdd < 0) {
    throw new RangeError("XP to add cannot be negative.");
  }

  let nextLevel = level;
  let remainingXp = xp + xpToAdd;
  let levelsGained = 0;

  while (nextLevel < BALANCE.PROGRESSION.maxLevel) {
    const required = xpRequiredForLevel(nextLevel);
    if (remainingXp < required) break;
    remainingXp -= required;
    nextLevel += 1;
    levelsGained += 1;
  }

  if (nextLevel >= BALANCE.PROGRESSION.maxLevel) {
    nextLevel = BALANCE.PROGRESSION.maxLevel;
    remainingXp = 0;
  }

  return {
    level: nextLevel,
    xp: remainingXp,
    xpToNext: xpToNextLevel(nextLevel, remainingXp),
    statPointsAwarded: levelsGained * BALANCE.PROGRESSION.statPointsPerLevel,
    levelsGained,
  };
}

export function normalizeLevel(level: unknown): number {
  if (typeof level !== "number" || !Number.isInteger(level)) return 1;
  return clamp(level, 1, BALANCE.PROGRESSION.maxLevel);
}
