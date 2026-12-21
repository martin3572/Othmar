import { describe, expect, it } from "vitest";
import { deriveItemIdentity } from "../item-contracts";
import { bonusesFromItem } from "../item-bonuses";
import { deriveStats, equipmentToGearBonuses, totalsFromCharacter, weaponProfileFromEquipment } from "../items";
import { FORMULA_VERSION_ID, MAX_CHARACTER_LEVEL, STAT_POINTS_PER_LEVEL, xpRequiredForLevel } from "../progression";
import { BALANCE } from "../game/balance";

const character = {
  name: "Hero",
  race: "Valkor",
  level: 1,
  strength: 30,
  agility: 20,
  intelligence: 10,
  endurance: 25,
  luck: 15,
  appearance: {} as never,
};

const weapon = {
  id: "w1",
  name: "Yew Bow",
  slotType: "weapon" as const,
  iconPath: "/assets/weapons/bow1.png",
  cardArtPath: null,
  rarity: "common",
  bonuses: {
    attackBonus: 2,
    defenseBonus: 0,
    hpBonus: 0,
    critBonus: 3,
    evasionBonus: 0,
    flatDamageMin: 8,
    flatDamageMax: 12,
  },
  tooltip: { itemType: "Bow" } as never,
};

describe("legacy adapters", () => {
  it("derives combat stats without using character level", () => {
    const low = deriveStats(character, { weapon });
    const high = deriveStats({ ...character, level: 100 }, { weapon });
    expect(high).toEqual(low);
    expect(low.maxHp).toBeGreaterThan(0);
    expect(low.evasionChance).toBeLessThanOrEqual(BALANCE.COMBAT.evadeCap * 100 + 0.001);
  });

  it("maps equipment into gear bonuses and weapon profiles", () => {
    const equipment = { weapon } as never;
    expect(equipmentToGearBonuses(equipment)).toMatchObject({ attackBonus: 2, critBonus: 3 });
    expect(weaponProfileFromEquipment(equipment)).toMatchObject({ damageMin: 8, damageMax: 12, damageType: "pierce" });
    expect(totalsFromCharacter(character).strength).toBe(30);
  });

  it("exposes progression constants from the authoritative config", () => {
    expect(MAX_CHARACTER_LEVEL).toBe(100);
    expect(STAT_POINTS_PER_LEVEL).toBe(5);
    expect(FORMULA_VERSION_ID).toBe(BALANCE.FORMULA_VERSION);
    expect(xpRequiredForLevel(1)).toBe(BALANCE.PROGRESSION.xpBase);
  });

  it("derives item identity from asset filename and bonus signature", () => {
    const modifiers = [
      { statKey: "crit", valueType: "flat", value: 0.38, scope: "equipped" },
      { statKey: "defense", valueType: "flat", value: 2.15, scope: "equipped" },
    ];
    const base = {
      iconUrl: "/assets/weapons/axe1.png",
      weaponStats: { damageMin: 10, damageMax: 14, damageType: "slash", critChance: 0 },
      armorStats: null,
      offHandStats: null,
      modifiers,
    };
    const first = deriveItemIdentity(base as never);
    expect(first.idKey).toBe("axe1");
    expect(deriveItemIdentity({ ...base, modifiers: [...modifiers].reverse() } as never)).toEqual(first);
    expect(deriveItemIdentity({ ...base, iconUrl: "/assets/weapons/axe2.png" } as never).idKey).toBe("axe2");
    expect(deriveItemIdentity({ ...base, modifiers: [...modifiers, { statKey: "hp", valueType: "flat", value: 5, scope: "equipped" }] } as never).variantKey).not.toBe(first.variantKey);
  });

  it("aggregates equipped flat modifiers and weapon crit without attack speed", () => {
    const item = {
      weaponStats: { damageMin: 10, damageMax: 20, damageType: "slash", critChance: 0.05 },
      armorStats: { armor: 4, movementSpeedMultiplier: 1, evasionChance: 0.02 },
      offHandStats: { armor: 2, blockChance: 0.1, blockValue: 5, ward: 0 },
      specialProperties: null,
      modifiers: [
        { statKey: "attack", valueType: "flat", value: 2, scope: "equipped" },
        { statKey: "hp", valueType: "flat", value: 50, scope: "equipped" },
        { statKey: "attack", valueType: "flat", value: 999, scope: "on_hit" },
      ],
    } as never;
    const bonuses = bonusesFromItem(item);
    expect(bonuses.attackBonus).toBe(2);
    expect(bonuses.hpBonus).toBe(50);
    expect(bonuses.defenseBonus).toBe(6);
    expect(bonuses.flatDamageMin).toBe(10);
    expect("attackSpeed" in bonuses).toBe(false);
  });
});
