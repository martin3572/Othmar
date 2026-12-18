export const MAX_CHARACTER_LEVEL = 100;
export const STAT_POINTS_PER_LEVEL = 3;

const XP_BASE = 50;
const XP_LINEAR = 10;
const XP_QUADRATIC = 0.05;

export const CHARACTER_ATTRIBUTES = [
  { key: "strength", label: "Strength", effect: "+2 attack per point" },
  { key: "agility", label: "Agility", effect: "Defense, critical chance, and evasion" },
  { key: "intelligence", label: "Intelligence", effect: "+10 mana per point" },
  { key: "endurance", label: "Endurance", effect: "Health and defense" },
  { key: "luck", label: "Luck", effect: "+0.5% critical chance per point" },
] as const;

export type CharacterStatKey = (typeof CHARACTER_ATTRIBUTES)[number]["key"];

export function isCharacterStatKey(value: unknown): value is CharacterStatKey {
  return CHARACTER_ATTRIBUTES.some((attribute) => attribute.key === value);
}

export function xpRequiredForLevel(level: number): number {
  if (!Number.isInteger(level) || level < 1 || level > MAX_CHARACTER_LEVEL) {
    throw new RangeError("Character level is outside the supported range.");
  }
  if (level === MAX_CHARACTER_LEVEL) return 0;

  const levelOffset = level - 1;
  return Math.round(XP_BASE + XP_LINEAR * levelOffset + XP_QUADRATIC * levelOffset ** 2);
}

export function addCharacterExperience(level: number, xp: number, awardedXp: number) {
  if (
    !Number.isInteger(level) ||
    level < 1 ||
    level > MAX_CHARACTER_LEVEL ||
    !Number.isInteger(xp) ||
    xp < 0 ||
    !Number.isInteger(awardedXp) ||
    awardedXp < 0
  ) {
    throw new RangeError("Character progression values must be valid non-negative integers.");
  }

  if (level === MAX_CHARACTER_LEVEL) {
    return { level, xp: 0, statPointsAwarded: 0 };
  }

  let nextLevel = level;
  let nextXp = xp + awardedXp;
  while (nextLevel < MAX_CHARACTER_LEVEL && nextXp >= xpRequiredForLevel(nextLevel)) {
    nextXp -= xpRequiredForLevel(nextLevel);
    nextLevel += 1;
  }

  return {
    level: nextLevel,
    xp: nextXp,
    statPointsAwarded: (nextLevel - level) * STAT_POINTS_PER_LEVEL,
  };
}
