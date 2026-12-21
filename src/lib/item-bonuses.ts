import type { Prisma } from "@prisma/client";
import type { ItemBonus, ItemTooltipDTO } from "@/lib/items";
import { previewTooltip } from "@/lib/item-preview";

export const itemRelationsInclude = {
  weaponStats: true,
  armorStats: true,
  offHandStats: true,
  specialProperties: true,
  modifiers: { orderBy: { sortOrder: "asc" as const } },
} as const;

export type ItemWithRelations = Prisma.ItemGetPayload<{ include: typeof itemRelationsInclude }>;

export function flatEquippedModifierValue(
  modifiers: ItemWithRelations["modifiers"],
  keys: readonly string[],
): number {
  return modifiers
    .filter((modifier) =>
      modifier.scope === "equipped" &&
      modifier.valueType === "flat" &&
      keys.includes(modifier.statKey),
    )
    .reduce((sum, modifier) => sum + modifier.value, 0);
}

function normalizedWeaponCrit(critChance: number): number {
  if (!Number.isFinite(critChance) || critChance <= 0) return 0;
  // legacy values in DB may be 0-100; engine expects 0..0.25 contribution from weapon
  return critChance > 1 ? critChance / 100 : critChance;
}

export function bonusesFromItem(item: ItemWithRelations): ItemBonus {
  const weaponDamageMin = item.weaponStats?.damageMin ?? 0;
  const weaponDamageMax = item.weaponStats?.damageMax ?? 0;
  const armor = item.armorStats?.armor ?? 0;
  const offHandArmor = item.offHandStats?.armor ?? 0;
  const armorEvasion = item.armorStats?.evasionChance ?? 0;
  const weaponCrit = normalizedWeaponCrit(item.weaponStats?.critChance ?? 0);

  return {
    attackBonus: Math.round(flatEquippedModifierValue(item.modifiers, ["attack", "attackBonus", "strength"])),
    defenseBonus: Math.round(flatEquippedModifierValue(item.modifiers, ["defense", "defenseBonus"]) + armor + offHandArmor),
    hpBonus: Math.round(flatEquippedModifierValue(item.modifiers, ["hp", "hpBonus", "health"])),
    manaBonus: Math.round(flatEquippedModifierValue(item.modifiers, ["mana", "manaBonus"])),
    critBonus: Math.round((flatEquippedModifierValue(item.modifiers, ["crit", "critBonus", "luck"]) + weaponCrit * 100) * 10) / 10,
    evasionBonus: Math.round((flatEquippedModifierValue(item.modifiers, ["evasion", "evasionBonus", "agility"]) + armorEvasion) * 10) / 10,
    flatDamageMin: weaponDamageMin || undefined,
    flatDamageMax: weaponDamageMax || undefined,
  };
}

export function tooltipFromItem(item: ItemWithRelations): ItemTooltipDTO {
  return previewTooltip({
    rarity: item.rarity,
    category: item.category,
    type: item.type,
    subcategory: item.subcategory,
    flavorText: item.flavorText,
    requiredLevel: item.requiredLevel,
    inventorySlots: item.inventorySlots,
    durability: item.durability,
    currencyCode: item.currencyCode,
    buyPriceMinor: item.buyPriceMinor,
    sellPriceMinor: item.sellPriceMinor,
    weaponStats: item.weaponStats,
    armorStats: item.armorStats,
    offHandStats: item.offHandStats,
    special: item.specialProperties,
    modifiers: item.modifiers,
  });
}
