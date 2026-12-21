import { describe, expect, it } from "vitest";
import {
  buildEnemyRanges,
  buildRarityWeights,
  buildRewardPreview,
  enemyPowerRating,
  makeRange,
  parseEnemyStatRanges,
  pickLootSource,
  powerRating,
  rollBattle,
  rollByWeight,
  rollRange,
  rollRarity,
  sourceMatchesConditions,
} from "../expeditions";

const playerInventory = {
  character: {
    name: "Hero",
    race: "Valkor",
    level: 1,
    strength: 30,
    agility: 20,
    intelligence: 10,
    endurance: 25,
    luck: 15,
    appearance: {} as never,
  },
  equipment: {
    weapon: {
      id: "w1",
      name: "Yew Bow",
      slotType: "weapon",
      iconPath: "/assets/weapons/bow1.png",
      cardArtPath: null,
      rarity: "common",
      bonuses: { flatDamageMin: 8, flatDamageMax: 12, critBonus: 3 },
      tooltip: { itemType: "Bow" } as never,
    },
  },
} as never;

const pool = [
  {
    id: "e1",
    slug: "wolf",
    name: "Wolf",
    kind: "beast" as const,
    minLevel: 1,
    maxLevel: 3,
    minRollLevel: 1,
    maxRollLevel: 2,
    hp: 40,
    damageMin: 4,
    damageMax: 7,
    armor: 1,
    critChance: 2,
    evadeChance: 5,
    imagePath: "/assets/enemies/wolf.jpeg",
    weaponImagePath: null,
  },
];

describe("expedition helpers", () => {
  it("builds ranges and rarity weights within sane bounds", () => {
    expect(makeRange(100, 0.85, 1.15, 1)).toEqual({ min: 85, max: 115 });
    const weights = buildRarityWeights("hard", 20);
    const total = Object.values(weights).reduce((sum, value) => sum + (value ?? 0), 0);
    expect(total).toBeCloseTo(100, 0);
    expect(weights.rare ?? 0).toBeGreaterThan(weights.legendary ?? 0);
    const preview = buildRewardPreview(20, 2, "hard", weights);
    expect(preview.xp.min).toBeLessThanOrEqual(preview.xp.max);
    expect(preview.gold.min).toBeLessThanOrEqual(preview.gold.max);
    expect(preview.itemDropChance).toBeGreaterThan(0);
  });

  it("builds and parses enemy ranges", () => {
    const ranges = buildEnemyRanges(pool, 2, "normal");
    expect(ranges.hp.max).toBeGreaterThanOrEqual(ranges.hp.min);
    expect(ranges.damage.max).toBeGreaterThanOrEqual(ranges.damage.min);
    const roundTrip = parseEnemyStatRanges(JSON.stringify(ranges));
    expect(roundTrip).toEqual(ranges);
    expect(() => parseEnemyStatRanges("{}")).toThrow(/incomplete/);
  });

  it("rolls deterministic ranges and weighted choices", () => {
    expect(rollRange({ min: 10, max: 10 }, "seed")).toBe(10);
    expect(rollRange({ min: 5, max: 9 }, "seed")).toBe(rollRange({ min: 5, max: 9 }, "seed"));
    expect(rollByWeight([{ key: "a", weight: 0 }, { key: "b", weight: 1 }], "x")).toBe("b");
    const rarity = rollRarity({ basic: 0, common: 0, uncommon: 0, rare: 1, epic: 0, legendary: 0 }, "r");
    expect(rarity).toBe("rare");
  });

  it("matches loot conditions and picks deterministic sources", () => {
    expect(sourceMatchesConditions({ conditionsJson: JSON.stringify({ minLevel: 2, difficulties: ["hard"] }) }, 2, "hard")).toBe(true);
    expect(sourceMatchesConditions({ conditionsJson: JSON.stringify({ minLevel: 3 }) }, 2, "hard")).toBe(false);
    expect(sourceMatchesConditions({ conditionsJson: JSON.stringify({ difficulties: ["easy"] }) }, 2, "hard")).toBe(false);

    const candidates = [
      { id: "basic", dropChance: 10, item: { rarity: "basic" } },
      { id: "rare", dropChance: 1, item: { rarity: "rare" } },
    ] as never;
    const pick = pickLootSource(candidates, { basic: 0, common: 0, uncommon: 0, rare: 100, epic: 0, legendary: 0 }, "seed");
    expect(pick?.id).toBe("rare");
  });

  it("rollBattle is deterministic and level-agnostic for the player", () => {
    const a = rollBattle({ pool, inventory: playerInventory, tier: 2, difficulty: "normal", seed: "battle-seed" });
    const b = rollBattle({ pool, inventory: playerInventory, tier: 2, difficulty: "normal", seed: "battle-seed" });
    expect(a).toEqual(b);
    expect(a.combatEvents.length).toBeGreaterThan(0);
    expect(a.combatLog).toEqual(a.combatEvents.map((event) => event.message));

    const baseInventory = playerInventory as unknown as { character: Record<string, unknown>; equipment: unknown };
    const highLevel = {
      ...baseInventory,
      character: { ...baseInventory.character, level: 100 },
    } as never;
    const c = rollBattle({ pool, inventory: highLevel, tier: 2, difficulty: "normal", seed: "battle-seed" });
    expect(c).toEqual(a);
  });

  it("computes power ratings as positive numbers", () => {
    const player = powerRating({ maxHp: 100, attack: 10, defense: 5, maxMana: 0, critChance: 0, evasionChance: 0, attackMin: 1, attackMax: 2, armorPenetration: 0, combatClass: "melee", enduranceDr: 0 });
    const enemy = enemyPowerRating({ level: 1, name: "Wolf", imagePath: "", damageMin: 4, damageMax: 8, hp: 40, armor: 2, crit: 1, evade: 1, kind: "beast", weaponImagePath: null });
    expect(player).toBeGreaterThan(0);
    expect(enemy).toBeGreaterThan(0);
  });
});
