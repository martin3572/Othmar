-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_WeaponStats" (
    "itemId" TEXT NOT NULL PRIMARY KEY,
    "damageMin" INTEGER NOT NULL,
    "damageMax" INTEGER NOT NULL,
    "damageType" TEXT NOT NULL,
    "attackSpeed" REAL NOT NULL DEFAULT 1,
    "critChance" REAL NOT NULL DEFAULT 0,
    CONSTRAINT "WeaponStats_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "Item" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_WeaponStats" ("attackSpeed", "critChance", "damageMax", "damageMin", "damageType", "itemId") SELECT "attackSpeed", "critChance", "damageMax", "damageMin", "damageType", "itemId" FROM "WeaponStats";
DROP TABLE "WeaponStats";
ALTER TABLE "new_WeaponStats" RENAME TO "WeaponStats";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
