import { PrismaClient } from "@prisma/client";
import fs from "node:fs";
import path from "node:path";

const prisma = new PrismaClient();

type CatalogModifier = {
  statKey: string;
  valueType: string;
  value: number;
  scope: string;
  perkName?: string;
  perkDescription?: string;
};

type CatalogWeapon = {
  id_key: string;
  name: string;
  weapon_type: string;
  asset_path: string;
  required_level: number;
  tier: number;
  base_damage: number;
  prefix_bonus: CatalogModifier | null;
  primary_bonus: CatalogModifier | null;
  secondary_bonuses: CatalogModifier[];
  rarity: string;
  variant_key: string;
};

function catalogModifiers(weapon: CatalogWeapon): CatalogModifier[] {
  return [weapon.prefix_bonus, weapon.primary_bonus, ...(weapon.secondary_bonuses ?? [])].filter(
    (modifier): modifier is CatalogModifier =>
      modifier !== null &&
      typeof modifier.statKey === "string" &&
      typeof modifier.valueType === "string" &&
      Number.isFinite(modifier.value) &&
      typeof modifier.scope === "string",
  );
}

async function seedWeapons() {
  const catalogPath = path.resolve(__dirname, "../docs/weapon-catalog.json");
  if (!fs.existsSync(catalogPath)) {
    throw new Error(`Weapon catalog not found at ${catalogPath}`);
  }
  const weapons = JSON.parse(fs.readFileSync(catalogPath, "utf8")) as CatalogWeapon[];

  for (const weapon of weapons) {
    const slug = weapon.id_key.toLowerCase().replace(/_/g, "-");
    const damageType = weapon.weapon_type === "bow" ? "pierce" : weapon.weapon_type === "staff" ? "magic" : "slash";
    const baseDamage = Math.max(1, Math.round(Number(weapon.base_damage) || 1));
    const modifiers = catalogModifiers(weapon);

    const item = await prisma.item.upsert({
      where: { slug },
      update: {
        name: weapon.name,
        idKey: weapon.id_key,
        variantKey: weapon.variant_key,
        category: "weapon",
        type: weapon.weapon_type,
        subcategory: weapon.weapon_type === "bow" ? "one_hand" : weapon.weapon_type === "axe" || weapon.weapon_type === "sword" ? "two_hand" : "one_hand",
        rarity: weapon.rarity,
        requiredLevel: weapon.required_level,
        inventorySlots: 1,
        maxStackSize: 1,
        durability: 100,
        buyPriceMinor: 0,
        sellPriceMinor: 0,
        status: "published",
        iconUrl: weapon.asset_path,
      },
      create: {
        slug,
        name: weapon.name,
        idKey: weapon.id_key,
        variantKey: weapon.variant_key,
        category: "weapon",
        type: weapon.weapon_type,
        subcategory: weapon.weapon_type === "bow" ? "one_hand" : weapon.weapon_type === "axe" || weapon.weapon_type === "sword" ? "two_hand" : "one_hand",
        rarity: weapon.rarity,
        requiredLevel: weapon.required_level,
        inventorySlots: 1,
        maxStackSize: 1,
        durability: 100,
        buyPriceMinor: 0,
        sellPriceMinor: 0,
        status: "published",
        iconUrl: weapon.asset_path,
      },
    });

    await Promise.all([
      prisma.weaponStats.deleteMany({ where: { itemId: item.id } }),
      prisma.itemModifier.deleteMany({ where: { itemId: item.id } }),
    ]);

    // attack_speed is deprecated DB-only data; the default is written by the schema.
    await prisma.weaponStats.create({
      data: {
        itemId: item.id,
        damageMin: Math.max(1, Math.floor(baseDamage * 0.85)),
        damageMax: Math.max(baseDamage, Math.ceil(baseDamage * 1.15)),
        damageType,
        critChance: 0,
      },
    });
    if (modifiers.length > 0) {
      await prisma.itemModifier.createMany({
        data: modifiers.map((modifier, index) => ({
          itemId: item.id,
          statKey: modifier.statKey,
          valueType: modifier.valueType,
          value: modifier.value,
          scope: modifier.scope,
          sortOrder: index,
          perkName: modifier.perkName ?? null,
          perkDescription: modifier.perkDescription ?? null,
        })),
      });
    }
  }

  console.log(`Seeded ${weapons.length} weapons from docs/weapon-catalog.json.`);
}

seedWeapons()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
