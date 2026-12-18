import type { Prisma } from "@prisma/client";
import type { ItemBonus, ItemTooltipDTO } from "@/lib/items";
import { previewTooltip } from "@/lib/item-preview";

/** Relations needed by both the inventory and the tooltip mapper. */
export const itemRelationsInclude = {
  weaponStats: true,
  armorStats: true,
  offHandStats: true,
  specialProperties: true,
  modifiers: { orderBy: { sortOrder: "asc" as const } },
} as const;

export type ItemWithRelations = Prisma.ItemGetPayload<{ include: typeof itemRelationsInclude }>;

function flatValue(item: ItemWithRelations, keys: string[]): number {
  return item.modifiers
    .filter((m) => m.valueType === "flat" && keys.includes(m.statKey))
    .reduce((sum, m) => sum + m.value, 0);
}

/** Maps the normalized item definition onto the legacy derived-stat bonus shape. */
export function bonusesFromItem(item: ItemWithRelations): ItemBonus {
  const weaponAttack = item.weaponStats
    ? Math.round((item.weaponStats.damageMin + item.weaponStats.damageMax) / 4)
    : 0;
  const armorDefense =
    (item.armorStats?.armor ?? 0) + (item.offHandStats?.armor ?? 0) + (item.offHandStats?.blockValue ?? 0) / 4;

  return {
    attackBonus: Math.round(flatValue(item, ["attack", "attackBonus"]) + weaponAttack),
    defenseBonus: Math.round(flatValue(item, ["defense", "defenseBonus"]) + armorDefense),
    hpBonus: Math.round(flatValue(item, ["hp", "hpBonus", "health"])),
    manaBonus: Math.round(flatValue(item, ["mana", "manaBonus"])),
    critBonus:
      flatValue(item, ["crit", "critBonus", "additional_crit_chance"]) + (item.weaponStats?.critChance ?? 0),
    evasionBonus:
      flatValue(item, ["evasion", "evasionChance", "evadeChance"]) + (item.armorStats?.evasionChance ?? 0),
  };
}

/** Single mapper used by the in-game hover tooltip and the admin live preview. */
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
