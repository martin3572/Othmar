-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "username" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'player',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Character" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "race" TEXT NOT NULL,
    "headShape" TEXT NOT NULL DEFAULT 'balanced',
    "eyeColor" TEXT NOT NULL DEFAULT 'ice-blue',
    "hairStyle" TEXT NOT NULL DEFAULT 'close-cropped',
    "facialHair" TEXT NOT NULL DEFAULT 'none',
    "skinTone" TEXT NOT NULL DEFAULT 'ash-grey',
    "runePattern" TEXT NOT NULL DEFAULT 'sealed-band',
    "runeColor" TEXT NOT NULL DEFAULT 'ice-blue',
    "boneGrowths" TEXT NOT NULL DEFAULT 'none',
    "scars" TEXT NOT NULL DEFAULT 'none',
    "level" INTEGER NOT NULL DEFAULT 1,
    "xp" INTEGER NOT NULL DEFAULT 0,
    "gold" INTEGER NOT NULL DEFAULT 100,
    "energy" INTEGER NOT NULL DEFAULT 100,
    "strength" INTEGER NOT NULL DEFAULT 10,
    "agility" INTEGER NOT NULL DEFAULT 10,
    "intelligence" INTEGER NOT NULL DEFAULT 10,
    "endurance" INTEGER NOT NULL DEFAULT 10,
    "luck" INTEGER NOT NULL DEFAULT 10,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Character_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "StoryChapter" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "number" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "isUnlockedByDefault" BOOLEAN NOT NULL DEFAULT false
);

-- CreateTable
CREATE TABLE "CharacterLore" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "characterId" TEXT NOT NULL,
    "chapterId" TEXT NOT NULL,
    "unlockedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CharacterLore_characterId_fkey" FOREIGN KEY ("characterId") REFERENCES "Character" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "CharacterLore_chapterId_fkey" FOREIGN KEY ("chapterId") REFERENCES "StoryChapter" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Item" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "flavorText" TEXT,
    "category" TEXT NOT NULL,
    "type" TEXT,
    "subcategory" TEXT,
    "rarity" TEXT NOT NULL DEFAULT 'basic',
    "requiredLevel" INTEGER NOT NULL DEFAULT 1,
    "inventorySlots" INTEGER NOT NULL DEFAULT 1,
    "maxStackSize" INTEGER NOT NULL DEFAULT 1,
    "durability" INTEGER NOT NULL DEFAULT 100,
    "currencyCode" TEXT NOT NULL DEFAULT 'COP',
    "buyPriceMinor" INTEGER NOT NULL DEFAULT 0,
    "sellPriceMinor" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "iconUrl" TEXT,
    "cardArtUrl" TEXT,
    "createdById" TEXT,
    "updatedById" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Item_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Item_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ItemTranslation" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "itemId" TEXT NOT NULL,
    "locale" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "flavorText" TEXT,
    CONSTRAINT "ItemTranslation_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "Item" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "WeaponStats" (
    "itemId" TEXT NOT NULL PRIMARY KEY,
    "damageMin" INTEGER NOT NULL,
    "damageMax" INTEGER NOT NULL,
    "damageType" TEXT NOT NULL,
    "attackSpeed" REAL NOT NULL,
    "critChance" REAL NOT NULL DEFAULT 0,
    CONSTRAINT "WeaponStats_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "Item" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ArmorStats" (
    "itemId" TEXT NOT NULL PRIMARY KEY,
    "armor" INTEGER NOT NULL DEFAULT 0,
    "movementSpeedMultiplier" REAL NOT NULL DEFAULT 1,
    "evasionChance" REAL NOT NULL DEFAULT 0,
    CONSTRAINT "ArmorStats_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "Item" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "OffHandStats" (
    "itemId" TEXT NOT NULL PRIMARY KEY,
    "armor" INTEGER NOT NULL DEFAULT 0,
    "blockChance" REAL NOT NULL DEFAULT 0,
    "blockValue" INTEGER NOT NULL DEFAULT 0,
    "ward" REAL NOT NULL DEFAULT 0,
    CONSTRAINT "OffHandStats_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "Item" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SpecialItemProperties" (
    "itemId" TEXT NOT NULL PRIMARY KEY,
    "durationSec" INTEGER,
    "isConsumable" BOOLEAN NOT NULL DEFAULT false,
    "targetScope" TEXT NOT NULL DEFAULT 'self',
    CONSTRAINT "SpecialItemProperties_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "Item" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ItemModifier" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "itemId" TEXT NOT NULL,
    "statKey" TEXT NOT NULL,
    "valueType" TEXT NOT NULL,
    "value" REAL NOT NULL,
    "scope" TEXT NOT NULL DEFAULT 'equipped',
    "perkName" TEXT,
    "perkDescription" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "ItemModifier_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "Item" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Vendor" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "locationId" TEXT,
    "currencyCode" TEXT NOT NULL DEFAULT 'COP'
);

-- CreateTable
CREATE TABLE "VendorItem" (
    "vendorId" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "stockChance" REAL NOT NULL DEFAULT 1,
    "minQty" INTEGER NOT NULL DEFAULT 1,
    "maxQty" INTEGER NOT NULL,
    "priceOverrideMinor" INTEGER,
    "restockRule" TEXT NOT NULL DEFAULT 'daily',

    PRIMARY KEY ("vendorId", "itemId"),
    CONSTRAINT "VendorItem_vendorId_fkey" FOREIGN KEY ("vendorId") REFERENCES "Vendor" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "VendorItem_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "Item" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "LootSource" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "itemId" TEXT NOT NULL,
    "sourceType" TEXT NOT NULL,
    "sourceId" TEXT NOT NULL,
    "dropChance" REAL NOT NULL,
    "minQty" INTEGER NOT NULL DEFAULT 1,
    "maxQty" INTEGER NOT NULL,
    "biomeOrLocationId" TEXT,
    "conditionsJson" TEXT NOT NULL DEFAULT '{}',
    CONSTRAINT "LootSource_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "Item" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "tableName" TEXT NOT NULL,
    "recordId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "actorId" TEXT,
    "beforeJson" TEXT,
    "afterJson" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AuditLog_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "InventoryItem" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "characterId" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "InventoryItem_characterId_fkey" FOREIGN KEY ("characterId") REFERENCES "Character" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "InventoryItem_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "Item" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "EquipmentSlot" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "characterId" TEXT NOT NULL,
    "slot" TEXT NOT NULL,
    "inventoryItemId" TEXT NOT NULL,
    CONSTRAINT "EquipmentSlot_characterId_fkey" FOREIGN KEY ("characterId") REFERENCES "Character" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "EquipmentSlot_inventoryItemId_fkey" FOREIGN KEY ("inventoryItemId") REFERENCES "InventoryItem" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");

-- CreateIndex
CREATE UNIQUE INDEX "Character_userId_key" ON "Character"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Character_name_key" ON "Character"("name");

-- CreateIndex
CREATE UNIQUE INDEX "StoryChapter_number_key" ON "StoryChapter"("number");

-- CreateIndex
CREATE UNIQUE INDEX "CharacterLore_characterId_chapterId_key" ON "CharacterLore"("characterId", "chapterId");

-- CreateIndex
CREATE UNIQUE INDEX "Item_slug_key" ON "Item"("slug");

-- CreateIndex
CREATE INDEX "Item_category_status_idx" ON "Item"("category", "status");

-- CreateIndex
CREATE INDEX "Item_rarity_status_idx" ON "Item"("rarity", "status");

-- CreateIndex
CREATE UNIQUE INDEX "ItemTranslation_itemId_locale_key" ON "ItemTranslation"("itemId", "locale");

-- CreateIndex
CREATE INDEX "ItemModifier_itemId_sortOrder_idx" ON "ItemModifier"("itemId", "sortOrder");

-- CreateIndex
CREATE INDEX "LootSource_sourceType_sourceId_idx" ON "LootSource"("sourceType", "sourceId");

-- CreateIndex
CREATE INDEX "AuditLog_recordId_createdAt_idx" ON "AuditLog"("recordId", "createdAt");

-- CreateIndex
CREATE INDEX "InventoryItem_characterId_idx" ON "InventoryItem"("characterId");

-- CreateIndex
CREATE UNIQUE INDEX "EquipmentSlot_inventoryItemId_key" ON "EquipmentSlot"("inventoryItemId");

-- CreateIndex
CREATE INDEX "EquipmentSlot_characterId_idx" ON "EquipmentSlot"("characterId");

-- CreateIndex
CREATE UNIQUE INDEX "EquipmentSlot_characterId_slot_key" ON "EquipmentSlot"("characterId", "slot");

