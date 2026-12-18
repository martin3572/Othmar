ALTER TABLE "Character"
ADD COLUMN "unspentStatPoints" INTEGER NOT NULL DEFAULT 0;

UPDATE "Character"
SET "level" = 100
WHERE "level" > 100;

UPDATE "Character"
SET "xp" = 0
WHERE "level" = 100;

UPDATE "Character"
SET "unspentStatPoints" = MAX(0, "level" - 1) * 3;

UPDATE "Character"
SET
  "level" = "level" + 1,
  "xp" = "xp" - ROUND(50 + 10 * ("level" - 1) + 0.05 * ("level" - 1) * ("level" - 1)),
  "unspentStatPoints" = "unspentStatPoints" + 3
WHERE "level" < 100
  AND "xp" >= ROUND(50 + 10 * ("level" - 1) + 0.05 * ("level" - 1) * ("level" - 1));
