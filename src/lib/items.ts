import type { AppearanceValues } from "@/lib/appearance";
import { BALANCE, deriveCombatStats, type AttributeTotals, type GearBonuses, type WeaponCombatProfile } from "@/lib/game";

export type ItemTooltipStat = { label: string; value: string };
export type ItemTooltipDTO = {
  rarity: string; tier: string; tierColor: string; requiredLevel: number; inventorySlots: number; itemType: string;
  durability: number; currencyCode: string; buyPriceMinor: number; sellPriceMinor: number; flavorText: string | null;
  requirement: string; primaryStat: ItemTooltipStat; secondaryStat: ItemTooltipStat; tertiaryStat: ItemTooltipStat;
  lines: string[]; perks: { name: string; description: string }[];
};

export type ItemSlotType = "weapon" | "shield" | "helmet" | "chest" | "legs" | "boots" | "gloves" | "special";
export type EquipSlotId = "weapon" | "shield" | "helmet" | "chest" | "legs" | "boots" | "gloves" | "special1" | "special2" | "special3" | "special4";
export const EQUIP_SLOTS: { id: EquipSlotId; label: string; accepts: ItemSlotType }[] = [
  { id: "weapon", label: "Weapon", accepts: "weapon" },
  { id: "shield", label: "Shield", accepts: "shield" },
  { id: "helmet", label: "Helmet", accepts: "helmet" },
  { id: "chest", label: "Chest", accepts: "chest" },
  { id: "legs", label: "Legs", accepts: "legs" },
  { id: "boots", label: "Boots", accepts: "boots" },
  { id: "gloves", label: "Gloves", accepts: "gloves" },
  { id: "special1", label: "Special 1", accepts: "special" },
  { id: "special2", label: "Special 2", accepts: "special" },
  { id: "special3", label: "Special 3", accepts: "special" },
  { id: "special4", label: "Special 4", accepts: "special" },
];
export function isEquipSlotId(value: unknown): value is EquipSlotId { return EQUIP_SLOTS.some((s) => s.id === value); }
export function slotAccepts(slot: EquipSlotId, item: string) { return EQUIP_SLOTS.find((s) => s.id === slot)?.accepts === item; }
export function compatibleSlots(itemSlotType: string): EquipSlotId[] { return EQUIP_SLOTS.filter((s) => s.accepts === itemSlotType).map((s) => s.id); }

export type ItemBonus = {
  attackBonus?: number; defenseBonus?: number; hpBonus?: number; manaBonus?: number; critBonus?: number; evasionBonus?: number;
  flatDamageMin?: number; flatDamageMax?: number;
};

export type InventoryItemDTO = {
  id: string; name: string; slotType: ItemSlotType; iconPath: string; cardArtPath: string | null; rarity: string;
  bonuses: ItemBonus; tooltip: ItemTooltipDTO;
};
export type EquipmentDTO = Partial<Record<EquipSlotId, InventoryItemDTO>>;
export type CharacterStatsDTO = {
  name: string; race: string; level: number;
  strength: number; agility: number; intelligence: number; endurance: number; luck: number;
  strengthAlloc?: number; agilityAlloc?: number; intelligenceAlloc?: number; enduranceAlloc?: number; luckAlloc?: number;
  unspentStatPoints?: number; xp?: number; xpToNext?: number | null;
  appearance: AppearanceValues;
};

export type DerivedStats = {
  attack: number; defense: number; maxHp: number; maxMana: number; critChance: number; evasionChance: number;
  // new fields (server authoritative combat engine also uses deriveCombatStats directly)
  attackMin: number; attackMax: number; armorPenetration: number; combatClass: "melee" | "ranged" | "magic"; enduranceDr: number;
};

export function getTotalAllocPoints(char: { level: number }) {
  return Math.max(0, char.level - 1) * BALANCE.PROGRESSION.statPointsPerLevel;
}

function sum(equipment: EquipmentDTO, key: keyof ItemBonus): number {
  let t = 0; for (const item of Object.values(equipment)) t += item?.bonuses[key] ?? 0; return t;
}

export function equipmentToGearBonuses(equipment: EquipmentDTO): GearBonuses {
  return {
    hpBonus: sum(equipment, "hpBonus"),
    defenseBonus: sum(equipment, "defenseBonus"),
    attackBonus: sum(equipment, "attackBonus"),
    critBonus: sum(equipment, "critBonus"),
    evasionBonus: sum(equipment, "evasionBonus"),
  };
}

export function weaponProfileFromEquipment(equipment: EquipmentDTO): WeaponCombatProfile | null {
  const w = equipment.weapon;
  if (!w) return null;
  const min = w.bonuses.flatDamageMin ?? 2;
  const max = w.bonuses.flatDamageMax ?? Math.max(min, 4);
  // weapon crit is represented as percent points in bonuses? keep small; engine normalizes.
  const crit = (w.bonuses.critBonus ?? 0) > 1 ? (w.bonuses.critBonus ?? 0) / 100 : (w.bonuses.critBonus ?? 0);
  const dt = inferDamageType(w);
  return { damageMin: min, damageMax: max, damageType: dt, critChance: Math.min(crit, BALANCE.COMBAT.weaponCritCap) };
}

function inferDamageType(item: InventoryItemDTO): string {
  const name = item.name.toLowerCase();
  const type = item.tooltip.itemType.toLowerCase();
  if (type.includes("staff") || name.includes("staff") || name.includes("wand")) return "magic";
  if (type.includes("bow") || name.includes("bow")) return "pierce";
  if (name.includes("dagger")) return "pierce";
  return "slash";
}

export function totalsFromCharacter(char: Pick<CharacterStatsDTO, "strength"|"agility"|"intelligence"|"endurance"|"luck">): AttributeTotals {
  return { strength: char.strength, agility: char.agility, intelligence: char.intelligence, endurance: char.endurance, luck: char.luck };
}

export function deriveStats(char: CharacterStatsDTO, equipment: EquipmentDTO): DerivedStats {
  // Level-agnostic combat stats. Level is intentionally NOT used.
  const totals = totalsFromCharacter(char);
  const gear = equipmentToGearBonuses(equipment);
  const weapon = weaponProfileFromEquipment(equipment);
  const derived = deriveCombatStats({ totals, gear, weapon });

  // mana kept for UI/backward compat (not used by combat formulas in spec)
  const mana = Math.max(0, Math.round(50 + char.intelligence * 10 + sum(equipment, "manaBonus")));

  return {
    attack: derived.attackMax, // legacy field: use max as display value
    defense: derived.defense,
    maxHp: derived.maxHp,
    maxMana: mana,
    critChance: Math.round(derived.critChance * 1000) / 10, // percent with 0.1 precision for display
    evasionChance: Math.round(derived.evasionChance * 1000) / 10,
    attackMin: derived.attackMin,
    attackMax: derived.attackMax,
    armorPenetration: derived.armorPenetration,
    combatClass: derived.combatClass,
    enduranceDr: derived.enduranceDr,
  };
}

export function rarityColor(rarity: string): string {
  switch (rarity) {
    case "uncommon": return "#7fb069";
    case "rare": return "#6fa8dc";
    case "epic": return "#b57edc";
    case "legendary": return "#e0a33e";
    default: return "#a89b88";
  }
}
