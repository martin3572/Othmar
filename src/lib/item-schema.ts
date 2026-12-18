export const ITEM_CATEGORIES = [
  "helmet",
  "chest",
  "legs",
  "boots",
  "gloves",
  "weapon",
  "off_hand",
  "special_item",
] as const;

export const ARMOR_CATEGORIES = ["helmet", "chest", "legs", "boots", "gloves"] as const;

export const ITEM_TYPES = [
  "light",
  "heavy",
  "sword",
  "axe",
  "staff",
  "dagger",
  "bow",
  "shield",
  "relic",
] as const;

export const ITEM_SUBCATEGORIES = ["one_hand", "two_hand", "shield", "relic"] as const;

export const RARITIES = ["basic", "common", "uncommon", "rare", "epic", "legendary"] as const;

export const ITEM_STATUSES = ["draft", "published", "archived"] as const;

export const DAMAGE_TYPES = ["slash", "pierce", "blunt", "magic"] as const;

export const VALUE_TYPES = ["flat", "percent_add", "percent_mult"] as const;

export const MODIFIER_SCOPES = ["equipped", "on_hit", "expedition", "passive_perk"] as const;

export const LOOT_SOURCE_TYPES = ["enemy", "chest", "node", "quest", "event"] as const;

export const TARGET_SCOPES = ["self", "party", "expedition_run"] as const;

export const APP_ROLES = ["player", "moderator", "admin"] as const;

export type ItemCategory = (typeof ITEM_CATEGORIES)[number];
export type ArmorCategory = (typeof ARMOR_CATEGORIES)[number];
export type ItemType = (typeof ITEM_TYPES)[number];
export type ItemSubcategory = (typeof ITEM_SUBCATEGORIES)[number];
export type Rarity = (typeof RARITIES)[number];
export type ItemStatus = (typeof ITEM_STATUSES)[number];
export type DamageType = (typeof DAMAGE_TYPES)[number];
export type ValueType = (typeof VALUE_TYPES)[number];
export type ModifierScope = (typeof MODIFIER_SCOPES)[number];
export type LootSourceType = (typeof LOOT_SOURCE_TYPES)[number];
export type TargetScope = (typeof TARGET_SCOPES)[number];
export type AppRole = (typeof APP_ROLES)[number];

export const RARITY_TIERS: Record<Rarity, { label: string; color: string }> = {
  basic: { label: "Basic / Common", color: "#b8ab96" },
  common: { label: "Iron / Slate", color: "#9aa6b2" },
  uncommon: { label: "Copper", color: "#b87346" },
  rare: { label: "Silver", color: "#9db7d4" },
  epic: { label: "Gold", color: "#d6b07a" },
  legendary: { label: "Diamond", color: "#8fd3e8" },
};

export function isArmorCategory(value: string): value is ArmorCategory {
  return (ARMOR_CATEGORIES as readonly string[]).includes(value);
}

export function allowedTypes(category: string): readonly ItemType[] {
  if (isArmorCategory(category)) return ["light", "heavy"];
  if (category === "weapon") return ["sword", "axe", "staff", "dagger", "bow"];
  if (category === "off_hand") return ["shield", "relic"];
  return [];
}

export function allowedSubcategories(category: string, type?: string | null): readonly ItemSubcategory[] {
  if (category === "weapon") return ["one_hand", "two_hand"];
  if (category === "off_hand") return ["shield", "relic"];
  return [];
}

export function validateCategoryCombo(input: {
  category: string;
  type?: string | null;
  subcategory?: string | null;
}): string[] {
  const errors: string[] = [];
  const { category, type, subcategory } = input;

  if (!(ITEM_CATEGORIES as readonly string[]).includes(category)) {
    return ["Invalid category."];
  }

  if (isArmorCategory(category)) {
    if (!type || !["light", "heavy"].includes(type)) errors.push("Armor type must be light or heavy.");
    if (subcategory) errors.push("Armor cannot have a subcategory.");
  } else if (category === "weapon") {
    if (!type || !["sword", "axe", "staff", "dagger", "bow"].includes(type)) {
      errors.push("Invalid weapon type.");
    }
    if (!subcategory || !["one_hand", "two_hand"].includes(subcategory)) {
      errors.push("Weapon subcategory must be one_hand or two_hand.");
    }
  } else if (category === "off_hand") {
    if (!subcategory || !["shield", "relic"].includes(subcategory)) {
      errors.push("Off-hand subcategory must be shield or relic.");
    }
    if (type && type !== subcategory) errors.push("Off-hand type must match its subcategory.");
  } else if (category === "special_item") {
    if (type) errors.push("Special items have no type.");
    if (subcategory) errors.push("Special items have no subcategory.");
  }

  return errors;
}

export function slotTypeForItem(item: { category: string; subcategory?: string | null }):
  | "weapon"
  | "shield"
  | "helmet"
  | "chest"
  | "legs"
  | "boots"
  | "gloves"
  | "special" {
  switch (item.category) {
    case "weapon":
      return "weapon";
    case "off_hand":
      return "shield";
    case "special_item":
      return "special";
    default:
      return item.category as "helmet" | "chest" | "legs" | "boots" | "gloves";
  }
}

export function parseJsonObject(value: string | null | undefined): Record<string, unknown> {
  if (!value) return {};
  try {
    const parsed = JSON.parse(value);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}
