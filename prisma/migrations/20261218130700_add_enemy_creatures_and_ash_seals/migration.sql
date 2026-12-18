ALTER TABLE "Character"
RENAME COLUMN "energy" TO "ashSeals";

ALTER TABLE "expedition_offers"
ADD COLUMN "enemyPoolJson" TEXT NOT NULL DEFAULT '[]';

CREATE TABLE "enemy_creatures" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "slug" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT NOT NULL DEFAULT '',
  "locationId" TEXT NOT NULL,
  "minLevel" INTEGER NOT NULL CHECK ("minLevel" >= 1),
  "maxLevel" INTEGER NOT NULL CHECK ("maxLevel" >= "minLevel"),
  "hp" INTEGER NOT NULL CHECK ("hp" > 0),
  "damageMin" INTEGER NOT NULL CHECK ("damageMin" >= 0),
  "damageMax" INTEGER NOT NULL CHECK ("damageMax" >= "damageMin"),
  "armor" INTEGER NOT NULL DEFAULT 0 CHECK ("armor" >= 0),
  "critChance" REAL NOT NULL DEFAULT 0 CHECK ("critChance" BETWEEN 0 AND 100),
  "evadeChance" REAL NOT NULL DEFAULT 0 CHECK ("evadeChance" BETWEEN 0 AND 100),
  "imagePath" TEXT NOT NULL,
  "isActive" BOOLEAN NOT NULL DEFAULT 1 CHECK ("isActive" IN (0, 1)),
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL
);

CREATE UNIQUE INDEX "enemy_creatures_slug_key"
ON "enemy_creatures" ("slug");

CREATE INDEX "enemy_creatures_locationId_isActive_minLevel_maxLevel_idx"
ON "enemy_creatures" ("locationId", "isActive", "minLevel", "maxLevel");

INSERT INTO "enemy_creatures"
  ("id", "slug", "name", "description", "locationId", "minLevel", "maxLevel", "hp", "damageMin", "damageMax", "armor", "critChance", "evadeChance", "imagePath", "isActive", "updatedAt")
VALUES
  ('enemy-vesperfall-wolf', 'vesperfall-wolf', 'Ashen Wolf', 'A lean harbor wolf with salt-scored fur and a hunger sharpened by the quiet.', 'vesperfall', 1, 10, 56, 7, 11, 1, 6, 12, '/assets/enemies/wolf.jpeg', 1, CURRENT_TIMESTAMP),
  ('enemy-vesperfall-boar', 'vesperfall-boar', 'Blackroot Boar', 'A broad-shouldered boar that roots through the ash around Vesperfall''s old roads.', 'vesperfall', 1, 10, 80, 9, 14, 4, 4, 5, '/assets/enemies/boar.jpeg', 1, CURRENT_TIMESTAMP);
