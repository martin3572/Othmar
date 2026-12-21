import { describe, expect, it } from "vitest";
import { BALANCE } from "../balance";
import { emptyAllocations, totalsFromAllocations } from "../attributes";
import { combatClassForWeapon, deriveCombatStats, normalizeChance } from "../derived-stats";

const NO_GEAR = { hpBonus: 0, defenseBonus: 0, attackBonus: 0, critBonus: 0, evasionBonus: 0 };

function totals(overrides: Partial<ReturnType<typeof totalsFromAllocations>> = {}) {
  return { ...totalsFromAllocations(emptyAllocations()), ...overrides };
}

describe("derived combat stats", () => {
  it("normalizes percent and fraction chances", () => {
    expect(normalizeChance(0.05)).toBeCloseTo(0.05);
    expect(normalizeChance(5)).toBeCloseTo(0.05);
    expect(normalizeChance(-1)).toBe(0);
    expect(normalizeChance(Number.NaN)).toBe(0);
  });

  it("derives the combat class from weapon damage type", () => {
    expect(combatClassForWeapon(null)).toBe("melee");
    expect(combatClassForWeapon({ damageMin: 1, damageMax: 2, damageType: "pierce", critChance: 0 })).toBe("ranged");
    expect(combatClassForWeapon({ damageMin: 1, damageMax: 2, damageType: "magic", critChance: 0 })).toBe("magic");
  });

  it("caps evasion at 30% even with extreme gear", () => {
    const stats = deriveCombatStats({
      totals: totals({ agility: 100, luck: 100 }),
      gear: { ...NO_GEAR, evasionBonus: 10 },
      weapon: null,
    });
    expect(stats.evasionChance).toBeLessThanOrEqual(BALANCE.COMBAT.evadeCap);
  });

  it("caps total crit at 75% and weapon contribution at 25%", () => {
    const stats = deriveCombatStats({
      totals: totals({ luck: 100 }),
      gear: { ...NO_GEAR, critBonus: 10 },
      weapon: { damageMin: 10, damageMax: 12, damageType: "slash", critChance: 5 },
    });
    expect(stats.critChance).toBeLessThanOrEqual(BALANCE.COMBAT.critCap);
    const baseAndLuck = deriveCombatStats({
      totals: totals({ luck: 100 }),
      gear: NO_GEAR,
      weapon: null,
    });
    expect(stats.critChance - baseAndLuck.critChance).toBeLessThanOrEqual(BALANCE.COMBAT.weaponCritCap + 0.0001);
  });

  it("uses hybrid weights so magic scales off INT and melee off STR", () => {
    const magic = deriveCombatStats({
      totals: totals({ intelligence: 80, strength: 10 }),
      gear: NO_GEAR,
      weapon: { damageMin: 10, damageMax: 10, damageType: "magic", critChance: 0 },
    });
    const weakMagic = deriveCombatStats({
      totals: totals({ intelligence: 10, strength: 80 }),
      gear: NO_GEAR,
      weapon: { damageMin: 10, damageMax: 10, damageType: "magic", critChance: 0 },
    });
    expect(magic.attackMax).toBeGreaterThan(weakMagic.attackMax);

    const melee = deriveCombatStats({
      totals: totals({ strength: 80, intelligence: 10 }),
      gear: NO_GEAR,
      weapon: { damageMin: 10, damageMax: 10, damageType: "slash", critChance: 0 },
    });
    const weakMelee = deriveCombatStats({
      totals: totals({ strength: 10, intelligence: 80 }),
      gear: NO_GEAR,
      weapon: { damageMin: 10, damageMax: 10, damageType: "slash", critChance: 0 },
    });
    expect(melee.attackMax).toBeGreaterThan(weakMelee.attackMax);
  });

  it("increases endurance DR and caps armor penetration", () => {
    const low = deriveCombatStats({ totals: totals({ endurance: 10, strength: 10 }), gear: NO_GEAR, weapon: null });
    const high = deriveCombatStats({ totals: totals({ endurance: 100, strength: 100 }), gear: NO_GEAR, weapon: null });
    expect(high.enduranceDr).toBeGreaterThan(low.enduranceDr);
    expect(high.maxHp).toBeGreaterThan(low.maxHp);
    expect(high.armorPenetration).toBeLessThanOrEqual(BALANCE.COMBAT.penCap);
  });
});
