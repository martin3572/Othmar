import { BALANCE, type CombatClass } from "./balance";
import { diminishingReturns, clamp } from "./math";
import type { AttributeTotals } from "./attributes";

export type WeaponCombatProfile = {
  damageMin: number;
  damageMax: number;
  damageType: "slash" | "pierce" | "blunt" | "magic" | string;
  critChance: number; // 0..1 or 0..100 supported
};

export type GearBonuses = {
  hpBonus: number;
  defenseBonus: number;
  attackBonus: number;
  critBonus: number; // percent points or fraction handled
  evasionBonus: number; // percent points or fraction handled
};

export type DerivedCombatStats = {
  maxHp: number;
  attackMin: number;
  attackMax: number;
  defense: number;
  critChance: number;
  evasionChance: number;
  armorPenetration: number;
  combatClass: CombatClass;
  enduranceDr: number;
};

export function combatClassForWeapon(weapon: WeaponCombatProfile | null): CombatClass {
  if (!weapon) return "melee";
  if (weapon.damageType === "magic") return "magic";
  // bows are represented as pierce in this codebase
  if (weapon.damageType === "pierce") return "ranged";
  return "melee";
}

export function normalizeChance(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  // support legacy percent format (e.g. 5 means 5%)
  const fraction = value > 1 ? value / 100 : value;
  return clamp(fraction, 0, 1);
}

export function deriveCombatStats(args: {
  totals: AttributeTotals;
  gear: GearBonuses;
  weapon: WeaponCombatProfile | null;
}): DerivedCombatStats {
  const { totals, gear, weapon } = args;
  const cls = combatClassForWeapon(weapon);
  const c = BALANCE.COMBAT;
  const weights = c.offenseWeights[cls];

  const endDr = clamp((c.endDrBeta * totals.endurance) / (totals.endurance + c.endDrH), 0, 0.6);
  const hpFromEnd = diminishingReturns(totals.endurance, c.cap.hpFromEnd, c.k.hp);
  const maxHp = Math.max(1, Math.round(c.baseHp + c.endHpBonus * totals.endurance + hpFromEnd + gear.hpBonus));

  const defFromEnd = diminishingReturns(totals.endurance, c.cap.defFromEnd, c.k.def);
  const defFromAgi = diminishingReturns(totals.agility, c.cap.defFromAgi, c.k.def);
  const defense = Math.max(0, Math.round(defFromEnd + defFromAgi + gear.defenseBonus));

  const primary = weights.str * totals.strength + weights.agi * totals.agility + weights.int * totals.intelligence;
  const secondary = weights.str > 0 && weights.agi > 0
    ? 0 // already blended
    : (cls === "ranged" ? (weights.str * totals.strength) : 0);
  const luckOff = weights.luck * totals.luck;
  const offPrimary = diminishingReturns(primary, c.cap.offPrimary, c.k.off);
  const offSecondary = diminishingReturns(secondary, c.cap.offSecondary, c.k.off);
  const offLuck = diminishingReturns(luckOff, c.cap.offLuck, c.k.luck);
  const attackRating = 1 + (offPrimary + offSecondary + offLuck + gear.attackBonus) / 25;

  const baseMin = weapon?.damageMin ?? 2;
  const baseMax = weapon?.damageMax ?? 4;
  const attackMin = Math.max(1, Math.round(baseMin * attackRating));
  const attackMax = Math.max(attackMin, Math.round(baseMax * attackRating));

  const evadeAgi = diminishingReturns(totals.agility, c.cap.evadeFromAgi, c.k.evade);
  const evadeLuck = diminishingReturns(totals.luck, c.cap.evadeFromLuck, c.k.luck);
  const evasionChance = clamp(evadeAgi + evadeLuck + normalizeChance(gear.evasionBonus), 0, c.evadeCap);

  const weaponCrit = clamp(normalizeChance(weapon?.critChance ?? 0), 0, c.weaponCritCap);
  const luckCrit = diminishingReturns(totals.luck, c.cap.critFromLuck, c.k.crit);
  const totalCrit = clamp(c.critBase + weaponCrit + luckCrit + normalizeChance(gear.critBonus), 0, c.critCap);

  const penRaw = diminishingReturns(totals.strength, 100, c.k.off) * c.penFromStr;
  const armorPenetration = clamp(penRaw, 0, c.penCap);

  return {
    maxHp,
    attackMin,
    attackMax,
    defense,
    critChance: totalCrit,
    evasionChance,
    armorPenetration,
    combatClass: cls,
    enduranceDr: endDr,
  };
}

export function critMultiplier(totals: AttributeTotals): number {
  const c = BALANCE.COMBAT;
  const luckPart = 1 + c.critLuckFactor * totals.luck;
  return clamp(1.5 * luckPart, 1.5, c.critMultCap);
}
