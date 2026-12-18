ALTER TABLE "expedition_offers"
RENAME COLUMN "playerLevel" TO "effectiveLevel";

DROP INDEX IF EXISTS "expedition_offers_generation_key";
DROP INDEX IF EXISTS "expedition_offers_characterId_locationId_playerLevel_cycleKey_difficulty_key";

CREATE UNIQUE INDEX "expedition_offers_characterId_locationId_effectiveLevel_cycleKey_difficulty_key"
ON "expedition_offers" ("characterId", "locationId", "effectiveLevel", "cycleKey", "difficulty");

CREATE TABLE "location_quest_configs" (
  "location_id" TEXT NOT NULL PRIMARY KEY,
  "min_level" INTEGER NOT NULL CHECK ("min_level" >= 1),
  "max_level" INTEGER NOT NULL CHECK ("max_level" >= "min_level"),
  "is_quest_hub" BOOLEAN NOT NULL DEFAULT 0 CHECK ("is_quest_hub" IN (0, 1)),
  "unlocked_by_default" BOOLEAN NOT NULL DEFAULT 0 CHECK ("unlocked_by_default" IN (0, 1)),
  "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" DATETIME NOT NULL
);

INSERT INTO "location_quest_configs"
  ("location_id", "min_level", "max_level", "is_quest_hub", "unlocked_by_default", "updated_at")
VALUES
  ('vesperfall', 1, 10, 1, 1, CURRENT_TIMESTAMP);

CREATE TABLE "expedition_queue_entries" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "characterId" TEXT NOT NULL,
  "offerId" TEXT NOT NULL,
  "locationId" TEXT NOT NULL,
  "difficulty" TEXT NOT NULL CHECK ("difficulty" IN ('easy', 'normal', 'hard', 'dangerous')),
  "title" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "queuePosition" INTEGER NOT NULL CHECK ("queuePosition" IN (1, 2)),
  "startsAt" DATETIME NOT NULL,
  "endsAt" DATETIME NOT NULL,
  "durationSec" INTEGER NOT NULL CHECK ("durationSec" > 0),
  "enemyStatRangesJson" TEXT NOT NULL,
  "rewardPreviewJson" TEXT NOT NULL,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "expedition_queue_entries_characterId_fkey"
    FOREIGN KEY ("characterId") REFERENCES "Character" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "expedition_queue_entries_offerId_fkey"
    FOREIGN KEY ("offerId") REFERENCES "expedition_offers" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "expedition_queue_entries_schedule_check" CHECK ("endsAt" > "startsAt")
);

CREATE UNIQUE INDEX "expedition_queue_entries_characterId_queuePosition_key"
ON "expedition_queue_entries" ("characterId", "queuePosition");
