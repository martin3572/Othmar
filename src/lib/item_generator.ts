import { randomInt } from "node:crypto";

/**
 * Rolls a value within a [min, max] range using a skewed distribution.
 * A skew factor > 1 makes the result more likely to be near the minimum.
 * @param min - Minimum possible value
 * @param max - Maximum possible value
 * @param skew - Skew factor (e.g., 1.5 means higher density at the bottom)
 */
export function rollSkewedStat(min: number, max: number, skew: number = 1.5): number {
  if (min === max) return min;
  const range = max - min;
  // Simple skewed distribution using power function
  const normalized = Math.pow(Math.random(), skew);
  return Math.round(min + (normalized * range));
}

/**
 * Calculates the weight of an item for a specific context (Shop or Drop).
 * Weights are used to determine selection probability.
 */
export function calculateItemWeight(template: any, characterLevel: number, difficulty?: string): number {
  let weight = 0;

  // Visibility Gating: Only show items within +/- 2 levels of the character's current level.
  const levelDiff = Math.abs(template.requiredLevel - characterLevel);
  if (levelDiff > 2) {
    return 0;
  }

  // Rarity Weights
  const rarityWeights: Record<string, number> = {
    basic: 100,
    common: 80,
    uncommon: 60,
    rare: 40,
    epic: 20,
    legendary: 5,
  };

  weight += rarityWeights[template.rarity] || 10;

  // Difficulty Multipliers (Example logic)
  if (difficulty === "dangerous") {
    weight *= 1.5; // Higher weight for better items in dangerous zones
  } else if (difficulty === "easy") {
    weight *= 0.7;
  }

  return Math.floor(weight);
}

/**
 * Computes the final value of an item instance based on its rolled stats
 * and the template's base value.
 */
export function computeInstanceValue(template: any, rolledStats: Record<string, number>): number {
  let bonus = 0;
  
  // Example logic: Add a percentage of attack/defense to the base value
  if (rolledStats.attack) bonus += Math.floor(rolledStats.attack * 0.5);
  if (rolledStats.defense) bonus += Math.floor(rolledStats.defense * 0.3);

  return template.baseValue + bonus;
}
