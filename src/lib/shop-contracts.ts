export const SHOP_RESTOCK_INTERVAL_SECONDS = 4 * 60 * 60;
export const RUSTY_ANVIL_RESTOCK_COST = 1;
export const RUSTY_ANVIL_STOCK_SLOTS = 8;
export const INVENTORY_SLOT_CAPACITY = 24;

const RARITY_BASE_PRICES: Record<string, number> = {
  basic: 60,
  common: 80,
  uncommon: 180,
  rare: 360,
  epic: 720,
  legendary: 1440,
};

export function priceForShopItem(input: {
  requiredLevel: number;
  rarity: string;
  buyPriceMinor: number;
  priceOverrideMinor?: number | null;
}): number {
  if (input.priceOverrideMinor && input.priceOverrideMinor > 0) {
    return input.priceOverrideMinor;
  }
  if (input.buyPriceMinor > 0) return input.buyPriceMinor;

  const rarityBase = RARITY_BASE_PRICES[input.rarity] ?? RARITY_BASE_PRICES.common;
  return rarityBase + Math.max(0, input.requiredLevel - 1) * 75;
}
