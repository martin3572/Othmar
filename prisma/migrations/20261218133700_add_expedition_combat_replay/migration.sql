ALTER TABLE "enemy_creatures"
ADD COLUMN "kind" TEXT NOT NULL DEFAULT 'beast'
CHECK ("kind" IN ('beast', 'humanoid'));

ALTER TABLE "enemy_creatures"
ADD COLUMN "weaponImagePath" TEXT;

ALTER TABLE "active_expeditions"
ADD COLUMN "resultAcknowledgedAt" DATETIME;

UPDATE "active_expeditions"
SET "resultAcknowledgedAt" = "updatedAt"
WHERE "status" = 'claimed' AND "resultJson" IS NOT NULL;

CREATE INDEX "active_expeditions_characterId_status_resultAcknowledgedAt_idx"
ON "active_expeditions" ("characterId", "status", "resultAcknowledgedAt");
