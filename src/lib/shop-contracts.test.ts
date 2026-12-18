import assert from "node:assert/strict";
import test from "node:test";
import { priceForShopItem } from "@/lib/shop-contracts";

test("shop pricing prefers a vendor override and then the item's buy price", () => {
  assert.equal(
    priceForShopItem({ requiredLevel: 1, rarity: "common", buyPriceMinor: 480, priceOverrideMinor: 600 }),
    600,
  );
  assert.equal(
    priceForShopItem({ requiredLevel: 1, rarity: "common", buyPriceMinor: 480 }),
    480,
  );
});

test("shop pricing fills missing prices using rarity and required level", () => {
  const basePrice = priceForShopItem({ requiredLevel: 1, rarity: "common", buyPriceMinor: 0 });
  const higherLevelPrice = priceForShopItem({ requiredLevel: 5, rarity: "common", buyPriceMinor: 0 });
  const rarePrice = priceForShopItem({ requiredLevel: 1, rarity: "rare", buyPriceMinor: 0 });

  assert.equal(basePrice, 80);
  assert.ok(higherLevelPrice > basePrice);
  assert.ok(rarePrice > basePrice);
});
