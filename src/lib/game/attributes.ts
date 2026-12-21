import { BALANCE } from "./balance";

export const CHARACTER_ATTRIBUTES = [
  { key: "strength", label: "Strength", effect: "Melee/ranged physical power and armor penetration" },
  { key: "agility", label: "Agility", effect: "Ranged/melee finesse, defense contribution, and evasion" },
  { key: "intelligence", label: "Intelligence", effect: "Magic power" },
  { key: "endurance", label: "Endurance", effect: "Health and damage reduction" },
  { key: "luck", label: "Luck", effect: "Small crit/evasion/ranged bonus and crit multiplier scaling" },
] as const;

export type CharacterStatKey = (typeof CHARACTER_ATTRIBUTES)[number]["key"];

export type AttributeTotals = Record<CharacterStatKey, number>;
export type AttributeAllocations = Record<CharacterStatKey, number>;

export function isCharacterStatKey(value: unknown): value is CharacterStatKey {
  return CHARACTER_ATTRIBUTES.some((a) => a.key === value);
}

export function emptyAllocations(): AttributeAllocations {
  return { strength: 0, agility: 0, intelligence: 0, endurance: 0, luck: 0 };
}

export function allocationFromTotals(totals: AttributeTotals): AttributeAllocations {
  return {
    strength: safeAlloc(totals.strength - BALANCE.PROGRESSION.statBase),
    agility: safeAlloc(totals.agility - BALANCE.PROGRESSION.statBase),
    intelligence: safeAlloc(totals.intelligence - BALANCE.PROGRESSION.statBase),
    endurance: safeAlloc(totals.endurance - BALANCE.PROGRESSION.statBase),
    luck: safeAlloc(totals.luck - BALANCE.PROGRESSION.statBase),
  };
}

export function totalsFromAllocations(alloc: AttributeAllocations): AttributeTotals {
  return {
    strength: BALANCE.PROGRESSION.statBase + alloc.strength,
    agility: BALANCE.PROGRESSION.statBase + alloc.agility,
    intelligence: BALANCE.PROGRESSION.statBase + alloc.intelligence,
    endurance: BALANCE.PROGRESSION.statBase + alloc.endurance,
    luck: BALANCE.PROGRESSION.statBase + alloc.luck,
  };
}

export function normalizeAllocation(alloc: Partial<AttributeAllocations> | null | undefined): AttributeAllocations {
  return {
    strength: safeAlloc(alloc?.strength),
    agility: safeAlloc(alloc?.agility),
    intelligence: safeAlloc(alloc?.intelligence),
    endurance: safeAlloc(alloc?.endurance),
    luck: safeAlloc(alloc?.luck),
  };
}

function safeAlloc(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return 0;
  return Math.max(0, Math.floor(value));
}

export function totalAllocatedPoints(alloc: AttributeAllocations): number {
  return alloc.strength + alloc.agility + alloc.intelligence + alloc.endurance + alloc.luck;
}

export function maxAllocPointsForLevel(level: number): number {
  return Math.max(0, Math.min(BALANCE.PROGRESSION.maxLevel, level) - 1) * BALANCE.PROGRESSION.statPointsPerLevel;
}

export function validateAllocation(alloc: AttributeAllocations, level: number): string[] {
  const errors: string[] = [];
  for (const attr of CHARACTER_ATTRIBUTES) {
    const v = alloc[attr.key];
    if (!Number.isInteger(v) || v < 0) {
      errors.push(`${attr.label} allocation must be 0 or greater.`);
    }
  }
  const spent = totalAllocatedPoints(alloc);
  const allowed = maxAllocPointsForLevel(level);
  if (spent > allowed) errors.push(`Allocated points (${spent}) exceed points earned for level ${level} (${allowed}).`);
  return errors;
}

export function canAllocatePoint(alloc: AttributeAllocations, level: number, _key: CharacterStatKey): { ok: true } | { ok: false; error: string } {
  const spent = totalAllocatedPoints(alloc);
  const allowed = maxAllocPointsForLevel(level);
  if (spent >= allowed) return { ok: false, error: "No unspent stat points available." };
  return { ok: true };
}

export function applyAllocationPoint(alloc: AttributeAllocations, key: CharacterStatKey): AttributeAllocations {
  return { ...alloc, [key]: alloc[key] + 1 };
}

export function respecAllocations(_alloc: AttributeAllocations): AttributeAllocations {
  return emptyAllocations();
}

export function unspentPoints(level: number, alloc: AttributeAllocations): number {
  return Math.max(0, maxAllocPointsForLevel(level) - totalAllocatedPoints(alloc));
}
