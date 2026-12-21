-- AlterTable
ALTER TABLE "Item" ADD COLUMN "idKey" TEXT;
ALTER TABLE "Item" ADD COLUMN "variantKey" TEXT;

-- AlterTable
ALTER TABLE "active_expeditions" ADD COLUMN "formulaVersion" TEXT;
ALTER TABLE "active_expeditions" ADD COLUMN "resolvedAt" DATETIME;
ALTER TABLE "active_expeditions" ADD COLUMN "seed" TEXT;

-- CreateTable
CREATE TABLE "XpGrant" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "characterId" TEXT NOT NULL,
    "sourceType" TEXT NOT NULL,
    "sourceId" TEXT NOT NULL,
    "idempotencyKey" TEXT NOT NULL,
    "formulaVersion" TEXT NOT NULL,
    "xpBefore" INTEGER NOT NULL,
    "xpAfter" INTEGER NOT NULL,
    "levelBefore" INTEGER NOT NULL,
    "levelAfter" INTEGER NOT NULL,
    "xpGranted" INTEGER NOT NULL,
    "xpToNextAfter" INTEGER,
    "modifiersJson" TEXT NOT NULL,
    "metadataJson" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "XpGrant_characterId_fkey" FOREIGN KEY ("characterId") REFERENCES "Character" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "CombatLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "characterId" TEXT NOT NULL,
    "xpGrantId" TEXT,
    "sourceType" TEXT NOT NULL,
    "sourceId" TEXT NOT NULL,
    "formulaVersion" TEXT NOT NULL,
    "seed" TEXT NOT NULL,
    "victory" BOOLEAN NOT NULL,
    "playerSnapshotJson" TEXT NOT NULL,
    "enemySnapshotJson" TEXT NOT NULL,
    "combatLogJson" TEXT NOT NULL,
    "resultJson" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CombatLog_characterId_fkey" FOREIGN KEY ("characterId") REFERENCES "Character" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "CombatLog_xpGrantId_fkey" FOREIGN KEY ("xpGrantId") REFERENCES "XpGrant" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Character" (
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
    "xpDailyEarned" INTEGER NOT NULL DEFAULT 0,
    "xpDailyDate" TEXT,
    "winStreak" INTEGER NOT NULL DEFAULT 0,
    "unspentStatPoints" INTEGER NOT NULL DEFAULT 0,
    "gold" INTEGER NOT NULL DEFAULT 100,
    "ashSeals" INTEGER NOT NULL DEFAULT 100,
    "currentLocationId" TEXT NOT NULL DEFAULT 'vesperfall',
    "strength" INTEGER NOT NULL DEFAULT 10,
    "agility" INTEGER NOT NULL DEFAULT 10,
    "intelligence" INTEGER NOT NULL DEFAULT 10,
    "endurance" INTEGER NOT NULL DEFAULT 10,
    "luck" INTEGER NOT NULL DEFAULT 10,
    "strengthAlloc" INTEGER NOT NULL DEFAULT 0,
    "agilityAlloc" INTEGER NOT NULL DEFAULT 0,
    "intelligenceAlloc" INTEGER NOT NULL DEFAULT 0,
    "enduranceAlloc" INTEGER NOT NULL DEFAULT 0,
    "luckAlloc" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Character_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
-- Backfill allocations from existing attribute totals (base 10 per attribute).
-- No per-stat cap: allocations are only bounded by points earned at the character's level.
INSERT INTO "new_Character" ("agility", "agilityAlloc", "ashSeals", "boneGrowths", "createdAt", "currentLocationId", "endurance", "enduranceAlloc", "eyeColor", "facialHair", "gold", "hairStyle", "headShape", "id", "intelligence", "intelligenceAlloc", "level", "luck", "luckAlloc", "name", "race", "runeColor", "runePattern", "scars", "skinTone", "strength", "strengthAlloc", "unspentStatPoints", "userId", "xp")
SELECT
  "agility",
  MAX(0, "agility" - 10),
  "ashSeals",
  "boneGrowths",
  "createdAt",
  "currentLocationId",
  "endurance",
  MAX(0, "endurance" - 10),
  "eyeColor",
  "facialHair",
  "gold",
  "hairStyle",
  "headShape",
  "id",
  "intelligence",
  MAX(0, "intelligence" - 10),
  "level",
  "luck",
  MAX(0, "luck" - 10),
  "name",
  "race",
  "runeColor",
  "runePattern",
  "scars",
  "skinTone",
  "strength",
  MAX(0, "strength" - 10),
  MAX(0,
    ((MIN(MAX("level", 1), 100) - 1) * 5)
    - (
      MAX(0, "strength" - 10)
      + MAX(0, "agility" - 10)
      + MAX(0, "intelligence" - 10)
      + MAX(0, "endurance" - 10)
      + MAX(0, "luck" - 10)
    )
  ),
  "userId",
  "xp"
FROM "Character";
DROP TABLE "Character";
ALTER TABLE "new_Character" RENAME TO "Character";
CREATE UNIQUE INDEX "Character_userId_key" ON "Character"("userId");
CREATE UNIQUE INDEX "Character_name_key" ON "Character"("name");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "XpGrant_idempotencyKey_key" ON "XpGrant"("idempotencyKey");

-- CreateIndex
CREATE INDEX "XpGrant_characterId_sourceType_createdAt_idx" ON "XpGrant"("characterId", "sourceType", "createdAt");

-- CreateIndex
CREATE INDEX "XpGrant_characterId_sourceType_sourceId_idx" ON "XpGrant"("characterId", "sourceType", "sourceId");

-- CreateIndex
CREATE INDEX "CombatLog_characterId_sourceType_createdAt_idx" ON "CombatLog"("characterId", "sourceType", "createdAt");

