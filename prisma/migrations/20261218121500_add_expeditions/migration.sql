-- SQLite has no row-level security. Application handlers scope every query to the
-- authenticated character; foreign keys and the openCharacterId index enforce ownership
-- relationships and the single-open-expedition invariant at the database layer.
ALTER TABLE "Character"
ADD COLUMN "currentLocationId" TEXT NOT NULL DEFAULT 'vesperfall';

CREATE TABLE "expedition_offers" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "characterId" TEXT NOT NULL,
  "locationId" TEXT NOT NULL,
  "playerLevel" INTEGER NOT NULL,
  "cycleKey" TEXT NOT NULL,
  "difficulty" TEXT NOT NULL CHECK ("difficulty" IN ('easy', 'normal', 'hard', 'dangerous')),
  "title" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "durationSec" INTEGER NOT NULL CHECK ("durationSec" > 0),
  "enemyStatRangesJson" TEXT NOT NULL,
  "rewardPreviewJson" TEXT NOT NULL,
  "rarityWeightsJson" TEXT NOT NULL,
  "itemDropChance" REAL NOT NULL CHECK ("itemDropChance" >= 0 AND "itemDropChance" <= 1),
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "expiresAt" DATETIME NOT NULL,
  CONSTRAINT "expedition_offers_characterId_fkey"
    FOREIGN KEY ("characterId") REFERENCES "Character" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "expedition_offers_generation_key"
ON "expedition_offers" ("characterId", "locationId", "playerLevel", "cycleKey", "difficulty");

CREATE INDEX "expedition_offers_characterId_expiresAt_idx"
ON "expedition_offers" ("characterId", "expiresAt");

CREATE TABLE "active_expeditions" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "characterId" TEXT NOT NULL,
  "offerId" TEXT NOT NULL,
  "locationId" TEXT NOT NULL,
  "difficulty" TEXT NOT NULL CHECK ("difficulty" IN ('easy', 'normal', 'hard', 'dangerous')),
  "title" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'active' CHECK ("status" IN ('active', 'completed', 'claimed', 'cancelled')),
  "startedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "endsAt" DATETIME NOT NULL,
  "durationSec" INTEGER NOT NULL CHECK ("durationSec" > 0),
  "enemyStatRangesJson" TEXT NOT NULL,
  "rewardPreviewJson" TEXT NOT NULL,
  "resultJson" TEXT,
  "openCharacterId" TEXT,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL,
  CONSTRAINT "active_expeditions_open_state_check" CHECK (
    ("status" IN ('active', 'completed') AND "openCharacterId" = "characterId")
    OR ("status" IN ('claimed', 'cancelled') AND "openCharacterId" IS NULL)
  ),
  CONSTRAINT "active_expeditions_characterId_fkey"
    FOREIGN KEY ("characterId") REFERENCES "Character" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "active_expeditions_offerId_fkey"
    FOREIGN KEY ("offerId") REFERENCES "expedition_offers" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "active_expeditions_openCharacterId_key"
ON "active_expeditions" ("openCharacterId");

CREATE INDEX "active_expeditions_characterId_status_idx"
ON "active_expeditions" ("characterId", "status");

CREATE INDEX "active_expeditions_endsAt_status_idx"
ON "active_expeditions" ("endsAt", "status");
