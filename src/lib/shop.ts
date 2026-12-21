import { randomInt } from "node:crypto";
import { Prisma } from "@prisma/client";
import type { InventoryItemDTO } from "@/lib/items";
import { getInventory } from "@/lib/inventory";
import {
  bonusesFromItem,
  itemRelationsInclude,
  tooltipFromItem,
} from "@/lib/item-bonuses";
import {
  INVENTORY_SLOT_CAPACITY,
  RUSTY_ANVIL_RESTOCK_COST,
  RUSTY_ANVIL_STOCK_SLOTS,
  SHOP_RESTOCK_INTERVAL_SECONDS,
  priceForShopItem,
} from "@/lib/shop-contracts";
import { prisma } from "@/lib/prisma";

export const RUSTY_ANVIL_VENDOR_ID = "vendor-vesperfall-smith";

const shopCatalogInclude = {
  ...itemRelationsInclude,
  vendorItems: {
    where: { vendorId: RUSTY_ANVIL_VENDOR_ID },
    select: {
      stockChance: true,
      minQty: true,
      maxQty: true,
      priceOverrideMinor: true,
    },
  },
} as const;

const shopStockInclude = {
  item: { include: itemRelationsInclude },
} as const;

type CatalogItem = Prisma.ItemGetPayload<{ include: typeof shopCatalogInclude }>;
type StockRow = Prisma.VendorStockGetPayload<{ include: typeof shopStockInclude }>;

export type RustyAnvilShopOffer = {
  slot: number;
  quantity: number;
  priceMinor: number;
  item: InventoryItemDTO;
};

export type RustyAnvilShopData = {
  serverTime: string;
  nextRestockAt: string;
  restockCost: number;
  characterLevel: number;
  gold: number;
  ashSeals: number;
  inventory: InventoryItemDTO[];
  inventorySlotsUsed: number;
  inventorySlotCapacity: number;
  stock: RustyAnvilShopOffer[];
};

export class ShopError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "ShopError";
  }
}

async function assertShopAccess(tx: Prisma.TransactionClient, characterId: string) {
  const character = await tx.character.findUnique({
    where: { id: characterId },
    select: {
      id: true,
      level: true,
      gold: true,
      ashSeals: true,
      currentLocationId: true,
    },
  });
  if (!character) throw new ShopError("CHARACTER_NOT_FOUND", "Character not found.", 404);
  if (character.currentLocationId !== "vesperfall") {
    throw new ShopError("SHOP_LOCATION_REQUIRED", "Travel to Vesperfall to visit the Rusty Anvil.", 409);
  }

  const active = await tx.activeExpedition.findUnique({
    where: { openCharacterId: characterId },
    select: { id: true },
  });
  if (active) {
    throw new ShopError("EXPEDITION_ACTIVE", "The Rusty Anvil is unavailable during an expedition.", 409);
  }

  return character;
}

function isWithinShopLevelWindow(itemLevel: number, characterLevel: number): boolean {
  return Math.abs(itemLevel - characterLevel) <= 2;
}

async function getCatalog(tx: Prisma.TransactionClient, characterLevel: number): Promise<CatalogItem[]> {
  const items = await tx.item.findMany({
    where: { category: "weapon", status: "published" },
    include: shopCatalogInclude,
    orderBy: [{ requiredLevel: "asc" }, { slug: "asc" }],
  });
  return items.filter(
    (item) => item.weaponStats !== null && isWithinShopLevelWindow(item.requiredLevel, characterLevel),
  );
}

function stockRowsForCatalog(catalog: CatalogItem[], characterLevel: number) {
  if (catalog.length === 0) {
    throw new ShopError(
      "SHOP_CATALOG_EMPTY",
      `The Rusty Anvil has no weapons near level ${characterLevel} right now.`,
      409,
    );
  }

  const shuffled = [...catalog];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = randomInt(index + 1);
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }

  return Array.from({ length: RUSTY_ANVIL_STOCK_SLOTS }, (_, slot) => {
    const item = shuffled[slot % shuffled.length];
    const vendorEntry = item.vendorItems[0];
    const chance = vendorEntry?.stockChance ?? 1;
    const available = randomInt(1_000_000) / 1_000_000 < chance;
    const minQuantity = Math.max(1, vendorEntry?.minQty ?? 1);
    const maxQuantity = Math.max(minQuantity, vendorEntry?.maxQty ?? 1);
    const quantity = available
      ? minQuantity + randomInt(maxQuantity - minQuantity + 1)
      : 0;
    const priceMinor = priceForShopItem({
      requiredLevel: item.requiredLevel,
      rarity: item.rarity,
      buyPriceMinor: item.buyPriceMinor,
      priceOverrideMinor: vendorEntry?.priceOverrideMinor,
    });

    return {
      vendorId: RUSTY_ANVIL_VENDOR_ID,
      slot,
      itemId: item.id,
      quantity,
      priceMinor,
    };
  });
}

async function replaceStock(
  tx: Prisma.TransactionClient,
  now: Date,
  onlyIfDue: boolean,
  characterLevel: number,
): Promise<void> {
  const vendor = await tx.vendor.findUnique({
    where: { id: RUSTY_ANVIL_VENDOR_ID },
    select: { nextRestockAt: true },
  });
  if (!vendor) {
    throw new ShopError("SHOP_NOT_CONFIGURED", "The Rusty Anvil vendor is not configured.", 503);
  }
  if (onlyIfDue && vendor.nextRestockAt && vendor.nextRestockAt > now) return;

  const catalog = await getCatalog(tx, characterLevel);
  const rows = stockRowsForCatalog(catalog, characterLevel);
  const nextRestockAt = new Date(now.getTime() + SHOP_RESTOCK_INTERVAL_SECONDS * 1000);

  if (onlyIfDue) {
    const claimed = await tx.vendor.updateMany({
      where: { id: RUSTY_ANVIL_VENDOR_ID, nextRestockAt: vendor.nextRestockAt },
      data: { nextRestockAt },
    });
    if (claimed.count === 0) return;
  } else {
    await tx.vendor.update({
      where: { id: RUSTY_ANVIL_VENDOR_ID },
      data: { nextRestockAt },
    });
  }

  await tx.vendorStock.deleteMany({ where: { vendorId: RUSTY_ANVIL_VENDOR_ID } });
  await tx.vendorStock.createMany({ data: rows });
}

function toOffer(row: StockRow): RustyAnvilShopOffer {
  const tooltip = tooltipFromItem(row.item);
  return {
    slot: row.slot,
    quantity: row.quantity,
    priceMinor: row.priceMinor,
    item: {
      id: `shop-${row.slot}-${row.itemId}`,
      name: row.item.name,
      slotType: "weapon",
      iconPath: row.item.iconUrl ?? "",
      cardArtPath: row.item.cardArtUrl,
      rarity: row.item.rarity,
      bonuses: bonusesFromItem(row.item),
      tooltip: {
        ...tooltip,
        currencyCode: "Coins",
        buyPriceMinor: row.priceMinor,
        sellPriceMinor: 0,
      },
    },
  };
}

export async function getRustyAnvilShopData(characterId: string): Promise<RustyAnvilShopData> {
  const now = new Date();
  const { character, vendor, nextRestockAt } = await prisma.$transaction(async (tx) => {
    const character = await assertShopAccess(tx, characterId);
    let vendor = await tx.vendor.findUnique({
      where: { id: RUSTY_ANVIL_VENDOR_ID },
      include: {
        stockEntries: {
          include: shopStockInclude,
          orderBy: { slot: "asc" },
        },
      },
    });

    const hasInWindowStock =
      vendor?.stockEntries.some((entry) => isWithinShopLevelWindow(entry.item.requiredLevel, character.level)) ??
      false;

    if (!vendor || !vendor.nextRestockAt || vendor.nextRestockAt <= now || !hasInWindowStock) {
      await replaceStock(tx, now, vendor?.nextRestockAt ? vendor.nextRestockAt <= now : false, character.level);
      vendor = await tx.vendor.findUnique({
        where: { id: RUSTY_ANVIL_VENDOR_ID },
        include: {
          stockEntries: {
            include: shopStockInclude,
            orderBy: { slot: "asc" },
          },
        },
      });
    }

    const nextRestockAt = vendor?.nextRestockAt;
    if (!vendor || !nextRestockAt) {
      throw new ShopError("SHOP_RESTOCK_UNAVAILABLE", "The Rusty Anvil restock time is unavailable.", 503);
    }

    return { character, vendor, nextRestockAt };
  });

  const inventory = await getInventory(characterId);
  const inventorySlotsUsed = inventory.inventory.reduce(
    (total, item) => total + item.tooltip.inventorySlots,
    0,
  );

  return {
    serverTime: new Date().toISOString(),
    nextRestockAt: nextRestockAt.toISOString(),
    restockCost: RUSTY_ANVIL_RESTOCK_COST,
    characterLevel: character.level,
    gold: character.gold,
    ashSeals: character.ashSeals,
    inventory: inventory.inventory,
    inventorySlotsUsed,
    inventorySlotCapacity: INVENTORY_SLOT_CAPACITY,
    stock: vendor.stockEntries.map(toOffer),
  };
}

export async function buyRustyAnvilItem(characterId: string, slot: number) {
  if (!Number.isInteger(slot) || slot < 0 || slot >= RUSTY_ANVIL_STOCK_SLOTS) {
    throw new ShopError("INVALID_STOCK_SLOT", "That shop slot is invalid.", 400);
  }

  const purchased = await prisma.$transaction(async (tx) => {
    const character = await assertShopAccess(tx, characterId);
    const now = new Date();
    await replaceStock(tx, now, true, character.level);

    const stock = await tx.vendorStock.findUnique({
      where: { vendorId_slot: { vendorId: RUSTY_ANVIL_VENDOR_ID, slot } },
      include: { item: true },
    });
    if (!stock) throw new ShopError("SHOP_ITEM_NOT_FOUND", "That weapon is no longer in stock.", 404);
    if (stock.quantity < 1) throw new ShopError("OUT_OF_STOCK", "That weapon is sold out.", 409);
    if (stock.item.status !== "published" || stock.item.category !== "weapon") {
      throw new ShopError("SHOP_ITEM_UNAVAILABLE", "That weapon is no longer available.", 409);
    }
    if (stock.item.requiredLevel > character.level) {
      throw new ShopError(
        "LEVEL_REQUIREMENT",
        `This weapon requires level ${stock.item.requiredLevel}.`,
        409,
      );
    }

    const inventoryRows = await tx.inventoryItem.findMany({
      where: { characterId },
      select: {
        item: { select: { inventorySlots: true } },
        equippedSlot: { select: { id: true } },
      },
    });
    const usedSlots = inventoryRows
      .filter((row) => row.equippedSlot === null)
      .reduce((total, row) => total + row.item.inventorySlots, 0);
    if (usedSlots + stock.item.inventorySlots > INVENTORY_SLOT_CAPACITY) {
      throw new ShopError("INVENTORY_FULL", "There is not enough inventory space for this weapon.", 409);
    }
    if (character.gold < stock.priceMinor) {
      throw new ShopError("INSUFFICIENT_GOLD", "You do not have enough Coins.", 409);
    }

    const stockUpdate = await tx.vendorStock.updateMany({
      where: {
        vendorId: RUSTY_ANVIL_VENDOR_ID,
        slot,
        quantity: { gte: 1 },
      },
      data: { quantity: { decrement: 1 } },
    });
    if (stockUpdate.count !== 1) throw new ShopError("OUT_OF_STOCK", "That weapon is sold out.", 409);

    const characterUpdate = await tx.character.updateMany({
      where: { id: characterId, currentLocationId: "vesperfall", gold: { gte: stock.priceMinor } },
      data: { gold: { decrement: stock.priceMinor } },
    });
    if (characterUpdate.count !== 1) {
      throw new ShopError("INSUFFICIENT_GOLD", "You do not have enough Coins.", 409);
    }

    await tx.inventoryItem.create({
      data: { characterId, itemId: stock.itemId },
    });

    return { itemName: stock.item.name, priceMinor: stock.priceMinor };
  });

  return {
    data: await getRustyAnvilShopData(characterId),
    itemName: purchased.itemName,
    priceMinor: purchased.priceMinor,
  };
}

export async function restoreRustyAnvilStock(characterId: string) {
  const restored = await prisma.$transaction(async (tx) => {
    const character = await assertShopAccess(tx, characterId);
    if (character.ashSeals < RUSTY_ANVIL_RESTOCK_COST) {
      throw new ShopError("INSUFFICIENT_ASH_SEALS", "You do not have enough Ash Seals.", 409);
    }

    await replaceStock(tx, new Date(), false, character.level);
    const balanceUpdate = await tx.character.updateMany({
      where: { id: characterId, ashSeals: { gte: RUSTY_ANVIL_RESTOCK_COST } },
      data: { ashSeals: { decrement: RUSTY_ANVIL_RESTOCK_COST } },
    });
    if (balanceUpdate.count !== 1) {
      throw new ShopError("INSUFFICIENT_ASH_SEALS", "You do not have enough Ash Seals.", 409);
    }

    return true;
  });

  return {
    data: await getRustyAnvilShopData(characterId),
    cost: restored ? RUSTY_ANVIL_RESTOCK_COST : 0,
  };
}
