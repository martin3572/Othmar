/** Client-safe contracts shared by the admin builder, API routes and DB layer. No weight field by design. */
export interface ItemTranslationInput { locale: string; name: string; flavorText?: string | null; }
export interface ItemModifierInput { statKey: string; valueType: string; value: number; scope: string; perkName?: string | null; perkDescription?: string | null; sortOrder?: number; }
export interface VendorItemInput { vendorId: string; stockChance: number; minQty: number; maxQty: number; priceOverrideMinor?: number | null; restockRule: string; }
export interface LootSourceInput { sourceType: string; sourceId: string; dropChance: number; minQty: number; maxQty: number; biomeOrLocationId?: string | null; conditionsJson: Record<string, unknown>; }
export interface WeaponStatsInput { damageMin: number; damageMax: number; damageType: string; critChance: number; attackSpeed?: number; }
export interface ArmorStatsInput { armor: number; movementSpeedMultiplier: number; evasionChance: number; }
export interface OffHandStatsInput { armor: number; blockChance: number; blockValue: number; ward: number; }
export interface SpecialPropertiesInput { durationSec: number | null; isConsumable: boolean; targetScope: string; }
export interface ItemInput {
  slug: string; name: string; flavorText?: string | null; category: string; type?: string | null; subcategory?: string | null;
  rarity: string; requiredLevel: number; inventorySlots: number; maxStackSize: number; durability: number;
  currencyCode: string; buyPriceMinor: number; sellPriceMinor: number; status: string; iconUrl?: string | null; cardArtUrl?: string | null;
  idKey?: string | null; variantKey?: string | null;
  translations: ItemTranslationInput[]; weaponStats?: WeaponStatsInput | null; armorStats?: ArmorStatsInput | null; offHandStats?: OffHandStatsInput | null;
  special?: SpecialPropertiesInput | null; modifiers: ItemModifierInput[]; vendorItems: VendorItemInput[]; lootSources: LootSourceInput[];
}
export interface ItemDefinitionDTO extends Omit<ItemInput, "weaponStats"> {
  id: string; createdAt: string; updatedAt: string;
  weaponStats: WeaponStatsInput | null;
}
export function emptyItemInput(): ItemInput {
  return {
    slug: "", name: "", flavorText: "", category: "weapon", type: "axe", subcategory: "two_hand", rarity: "common",
    requiredLevel: 1, inventorySlots: 1, maxStackSize: 1, durability: 100, currencyCode: "COP", buyPriceMinor: 0, sellPriceMinor: 0,
    status: "draft", iconUrl: "", cardArtUrl: "", idKey: "", variantKey: "", translations: [],
    weaponStats: { damageMin: 1, damageMax: 2, damageType: "slash", critChance: 0 },
    armorStats: null, offHandStats: null, special: null, modifiers: [], vendorItems: [], lootSources: [],
  };
}
export function inputFromDTO(item: ItemDefinitionDTO): ItemInput {
  return {
    ...emptyItemInput(), ...item,
    weaponStats: item.weaponStats ? { damageMin: item.weaponStats.damageMin, damageMax: item.weaponStats.damageMax, damageType: item.weaponStats.damageType, critChance: item.weaponStats.critChance } : null,
  };
}

function stableHash(value: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < value.length; i += 1) {
    hash = Math.imul(hash ^ value.charCodeAt(i), 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

/** Identity derived from the asset filename plus the bonus signature, never from display name. */
export function deriveItemIdentity(input: Pick<ItemInput, "iconUrl" | "weaponStats" | "armorStats" | "offHandStats" | "modifiers">): { idKey: string; variantKey: string } {
  const file = (input.iconUrl ?? "").split(/[\\/]/).pop()?.replace(/\.[^.]+$/, "") || "item";
  const idKey = file.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "item";
  const parts = [
    input.weaponStats ? `w:${input.weaponStats.damageMin}:${input.weaponStats.damageMax}:${input.weaponStats.damageType}:${input.weaponStats.critChance}` : "",
    input.armorStats ? `a:${input.armorStats.armor}:${input.armorStats.movementSpeedMultiplier}:${input.armorStats.evasionChance}` : "",
    input.offHandStats ? `o:${input.offHandStats.armor}:${input.offHandStats.blockChance}:${input.offHandStats.blockValue}:${input.offHandStats.ward}` : "",
    ...input.modifiers
      .slice()
      .sort((a, b) => `${a.statKey}:${a.valueType}:${a.scope}`.localeCompare(`${b.statKey}:${b.valueType}:${b.scope}`))
      .map((mod) => `m:${mod.statKey}:${mod.valueType}:${mod.value}:${mod.scope}`),
  ].filter(Boolean);
  return { idKey, variantKey: stableHash(parts.join("|")) };
}
