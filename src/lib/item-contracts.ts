/** Client-safe contracts shared by the admin builder, API routes and DB layer. No weight field by design. */
export interface ItemTranslationInput {
  locale: string;
  name: string;
  flavorText?: string | null;
}

export interface ItemModifierInput {
  statKey: string;
  valueType: string;
  value: number;
  scope: string;
  perkName?: string | null;
  perkDescription?: string | null;
  sortOrder?: number;
}

export interface VendorItemInput {
  vendorId: string;
  stockChance: number;
  minQty: number;
  maxQty: number;
  priceOverrideMinor?: number | null;
  restockRule: string;
}

export interface LootSourceInput {
  sourceType: string;
  sourceId: string;
  dropChance: number;
  minQty: number;
  maxQty: number;
  biomeOrLocationId?: string | null;
  conditionsJson: Record<string, unknown>;
}

export interface WeaponStatsInput {
  damageMin: number;
  damageMax: number;
  damageType: string;
  attackSpeed: number;
  critChance: number;
}

export interface ArmorStatsInput {
  armor: number;
  movementSpeedMultiplier: number;
  evasionChance: number;
}

export interface OffHandStatsInput {
  armor: number;
  blockChance: number;
  blockValue: number;
  ward: number;
}

export interface SpecialPropertiesInput {
  durationSec: number | null;
  isConsumable: boolean;
  targetScope: string;
}

export interface ItemInput {
  slug: string;
  name: string;
  flavorText?: string | null;
  category: string;
  type?: string | null;
  subcategory?: string | null;
  rarity: string;
  requiredLevel: number;
  inventorySlots: number;
  maxStackSize: number;
  durability: number;
  currencyCode: string;
  buyPriceMinor: number;
  sellPriceMinor: number;
  status: string;
  iconUrl?: string | null;
  cardArtUrl?: string | null;
  translations: ItemTranslationInput[];
  weaponStats?: WeaponStatsInput | null;
  armorStats?: ArmorStatsInput | null;
  offHandStats?: OffHandStatsInput | null;
  special?: SpecialPropertiesInput | null;
  modifiers: ItemModifierInput[];
  vendorItems: VendorItemInput[];
  lootSources: LootSourceInput[];
}

export interface ItemDefinitionDTO {
  id: string;
  createdAt: string;
  updatedAt: string;
  slug: string;
  name: string;
  flavorText: string | null;
  category: string;
  type: string | null;
  subcategory: string | null;
  rarity: string;
  requiredLevel: number;
  inventorySlots: number;
  maxStackSize: number;
  durability: number;
  currencyCode: string;
  buyPriceMinor: number;
  sellPriceMinor: number;
  status: string;
  iconUrl: string | null;
  cardArtUrl: string | null;
  translations: ItemTranslationInput[];
  weaponStats: WeaponStatsInput | null;
  armorStats: ArmorStatsInput | null;
  offHandStats: OffHandStatsInput | null;
  special: SpecialPropertiesInput | null;
  modifiers: ItemModifierInput[];
  vendorItems: VendorItemInput[];
  lootSources: LootSourceInput[];
}

export function emptyItemInput(): ItemInput {
  return {
    slug: "",
    name: "",
    flavorText: "",
    category: "weapon",
    type: "axe",
    subcategory: "two_hand",
    rarity: "common",
    requiredLevel: 1,
    inventorySlots: 1,
    maxStackSize: 1,
    durability: 100,
    currencyCode: "COP",
    buyPriceMinor: 0,
    sellPriceMinor: 0,
    status: "draft",
    iconUrl: "",
    cardArtUrl: "",
    translations: [],
    weaponStats: { damageMin: 1, damageMax: 2, damageType: "slash", attackSpeed: 1, critChance: 0 },
    armorStats: null,
    offHandStats: null,
    special: null,
    modifiers: [],
    vendorItems: [],
    lootSources: [],
  };
}

export function inputFromDTO(item: ItemDefinitionDTO): ItemInput {
  return {
    ...emptyItemInput(),
    slug: item.slug,
    name: item.name,
    flavorText: item.flavorText,
    category: item.category,
    type: item.type,
    subcategory: item.subcategory,
    rarity: item.rarity,
    requiredLevel: item.requiredLevel,
    inventorySlots: item.inventorySlots,
    maxStackSize: item.maxStackSize,
    durability: item.durability,
    currencyCode: item.currencyCode,
    buyPriceMinor: item.buyPriceMinor,
    sellPriceMinor: item.sellPriceMinor,
    status: item.status,
    iconUrl: item.iconUrl,
    cardArtUrl: item.cardArtUrl,
    translations: item.translations,
    weaponStats: item.weaponStats,
    armorStats: item.armorStats,
    offHandStats: item.offHandStats,
    special: item.special,
    modifiers: item.modifiers,
    vendorItems: item.vendorItems,
    lootSources: item.lootSources,
  };
}
