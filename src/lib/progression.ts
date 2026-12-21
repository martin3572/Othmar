import { FORMULA_VERSION, PROGRESSION, xpRequiredForLevel as gameXpRequiredForLevel, addCharacterExperience as gameAdd, type CharacterStatKey as GameStatKey, CHARACTER_ATTRIBUTES as GAME_ATTRIBUTES, isCharacterStatKey as gameIsKey } from "@/lib/game";

export const MAX_CHARACTER_LEVEL = PROGRESSION.maxLevel;
export const STAT_POINTS_PER_LEVEL = PROGRESSION.statPointsPerLevel;
export const STAT_BASE = PROGRESSION.statBase;
export const FORMULA_VERSION_ID = FORMULA_VERSION;

export const CHARACTER_ATTRIBUTES = GAME_ATTRIBUTES;
export type CharacterStatKey = GameStatKey;
export function isCharacterStatKey(value: unknown): value is CharacterStatKey { return gameIsKey(value); }

export function xpRequiredForLevel(level: number): number { return gameXpRequiredForLevel(level); }

export function addCharacterExperience(level: number, xp: number, xpToAdd: number) {
  const r = gameAdd(level, xp, xpToAdd);
  return {
    level: r.level,
    xp: r.xp,
    levelsGained: r.levelsGained,
    statPointsAwarded: r.statPointsAwarded,
    xpToNext: r.xpToNext,
  };
}
