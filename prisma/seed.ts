import { hash } from "bcryptjs";
import fs from "fs";
import path from "path";
import { PrismaClient } from "@prisma/client";
import { deriveItemIdentity } from "../src/lib/item-contracts";

const prisma = new PrismaClient();

const chapters = [
  {
    number: 1,
    title: "The Silent Warning",
    summary:
      "At the edge of the conflict, ordinary contracts turn into traces. Someone has been systematically stealing ancient magical anchors and seals from the ruins.",
    isUnlockedByDefault: true,
  },
  {
    number: 2,
    title: "Foreign Traces",
    summary:
      "The rivalry no longer looks like a simple clash between two races. Signs of a third, hidden force - or a manipulator behind them - begin to surface.",
    isUnlockedByDefault: false,
  },
  {
    number: 3,
    title: "Echoes of the Past",
    summary:
      "Old fragments and contradictory records emerge. The ancient rupture and the roots of the conflict have been obscured or deliberately distorted.",
    isUnlockedByDefault: false,
  },
  {
    number: 4,
    title: "Awakening the Depths",
    summary:
      "The threat escalates, the depths grow harder, and the fight turns to key relics. A power capable of breaching the world's borders - or reviving an old danger - takes shape.",
    isUnlockedByDefault: false,
  },
  {
    number: 5,
    title: "The Price of Power",
    summary:
      "The central mystery reaches its climax. The consequences of earlier choices collide, revealing why the past was erased and what its return demands.",
    isUnlockedByDefault: false,
  },
];

type SeedItem = {
  slug: string;
  idKey?: string;
  variantKey?: string;
  name: string;
  flavorText?: string;
  category: string;
  type?: string | null;
  subcategory?: string | null;
  rarity: string;
  requiredLevel?: number;
  inventorySlots?: number;
  maxStackSize?: number;
  durability?: number;
  buyPriceMinor?: number;
  sellPriceMinor?: number;
  iconPath?: string;
  weapon?: { damageMin: number; damageMax: number; damageType: string; critChance: number };
  armor?: { armor: number; movementSpeedMultiplier: number; evasionChance: number };
  offHand?: { armor: number; blockChance: number; blockValue: number; ward: number };
  special?: { durationSec: number | null; isConsumable: boolean; targetScope: string };
  modifiers?: {
    statKey: string;
    valueType: string;
    value: number;
    scope: string;
    perkName?: string;
    perkDescription?: string;
  }[];
  loot?: {
    sourceType: string;
    sourceId: string;
    dropChance: number;
    minQty: number;
    maxQty: number;
    biomeOrLocationId?: string;
    conditionsJson?: Record<string, unknown>;
  }[];
  vendor?: { vendorId: string; stockChance: number; minQty: number; maxQty: number; restockRule: string };
};

const VESPERFALL_SMITH = "vendor-vesperfall-smith";
const QUEST_LOCATION_CONFIGS = [
  {
    locationId: "vesperfall",
    minLevel: 1,
    maxLevel: 10,
    isQuestHub: true,
    unlockedByDefault: true,
  },
] as const;

const ENEMY_CREATURES = [
  {
    slug: "vesperfall-wolf",
    name: "Ashen Wolf",
    description: "A lean harbor wolf with salt-scored fur and a hunger sharpened by the quiet.",
    locationId: "vesperfall",
    kind: "beast",
    minLevel: 1,
    maxLevel: 10,
    hp: 56,
    damageMin: 7,
    damageMax: 11,
    armor: 1,
    critChance: 6,
    evadeChance: 12,
    imagePath: "/assets/enemies/wolf.jpeg",
    weaponImagePath: null,
    isActive: true,
  },
  {
    slug: "vesperfall-boar",
    name: "Blackroot Boar",
    description: "A broad-shouldered boar that roots through the ash around Vesperfall's old roads.",
    locationId: "vesperfall",
    kind: "beast",
    minLevel: 1,
    maxLevel: 10,
    hp: 80,
    damageMin: 9,
    damageMax: 14,
    armor: 4,
    critChance: 4,
    evadeChance: 5,
    imagePath: "/assets/enemies/boar.jpeg",
    weaponImagePath: null,
    isActive: true,
  },
] as const;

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

const weaponsCatalogPath = path.resolve(__dirname, "../docs/weapon-catalog.json");
let weaponsData: CatalogWeapon[] = [];
try {
  const rawData = fs.readFileSync(weaponsCatalogPath, "utf8");
  weaponsData = JSON.parse(rawData) as CatalogWeapon[];
} catch (e) {
  console.error("Could not read docs/weapon-catalog.json:", e);
}

function catalogModifiers(weapon: CatalogWeapon): CatalogModifier[] {
  return [weapon.prefix_bonus, weapon.primary_bonus, ...(weapon.secondary_bonuses ?? [])]
    .filter((modifier): modifier is CatalogModifier =>
      modifier !== null &&
      typeof modifier.statKey === "string" &&
      typeof modifier.valueType === "string" &&
      Number.isFinite(modifier.value) &&
      typeof modifier.scope === "string",
    );
}

const weaponItems: SeedItem[] = weaponsData.map((weapon) => {
  const damageType = weapon.weapon_type === "bow" ? "pierce" : weapon.weapon_type === "staff" ? "magic" : "slash";
  const baseDamage = Math.max(1, Math.round(Number(weapon.base_damage) || 1));
  return {
    slug: weapon.id_key.toLowerCase().replace(/_/g, "-"),
    idKey: weapon.id_key,
    variantKey: weapon.variant_key,
    name: weapon.name,
    category: "weapon",
    type: weapon.weapon_type,
    subcategory: weapon.weapon_type === "bow" ? "one_hand" : (weapon.weapon_type === "axe" || weapon.weapon_type === "sword" ? "two_hand" : "one_hand"),
    rarity: weapon.rarity,
    requiredLevel: weapon.required_level,
    inventorySlots: 1,
    maxStackSize: 1,
    durability: 100,
    buyPriceMinor: 0,
    sellPriceMinor: 0,
    iconPath: weapon.asset_path,
    weapon: {
      damageMin: Math.max(1, Math.floor(baseDamage * 0.85)),
      damageMax: Math.max(baseDamage, Math.ceil(baseDamage * 1.15)),
      damageType,
      critChance: 0,
    },
    modifiers: catalogModifiers(weapon),
  };
});

const items: SeedItem[] = [
  {
    slug: "basic-battle-axe",
    name: "Basic Battle Axe",
    flavorText: "A companion for the first uncertain steps into the ruin.",
    category: "weapon",
    type: "axe",
    subcategory: "two_hand",
    rarity: "common",
    inventorySlots: 1,
    iconPath: "/assets/weapons/axe1.png",
    weapon: { damageMin: 10, damageMax: 14, damageType: "slash", critChance: 1 },
  },
  {
    slug: "worn-wooden-shield",
    name: "Worn Wooden Shield",
    category: "off_hand",
    type: "shield",
    subcategory: "shield",
    rarity: "common",
    offHand: { armor: 4, blockChance: 5, blockValue: 3, ward: 0 },
    modifiers: [{ statKey: "hpBonus", valueType: "flat", value: 10, scope: "equipped" }],
  },
  {
    slug: "leather-hood",
    name: "Leather Hood",
    category: "helmet",
    type: "light",
    subcategory: null,
    rarity: "common",
    armor: { armor: 2, movementSpeedMultiplier: 1.05, evasionChance: 1 },
    modifiers: [{ statKey: "hpBonus", valueType: "flat", value: 4, scope: "equipped" }],
  },
  {
    slug: "ashweave-tunic",
    name: "Ashweave Tunic",
    category: "chest",
    type: "light",
    subcategory: null,
    rarity: "common",
    armor: { armor: 5, movementSpeedMultiplier: 1, evasionChance: 1 },
    modifiers: [{ statKey: "hpBonus", valueType: "flat", value: 14, scope: "equipped" }],
  },
  {
    slug: "wanderer-boots",
    name: "Wanderer Boots",
    category: "boots",
    type: "light",
    subcategory: null,
    rarity: "common",
    armor: { armor: 1, movementSpeedMultiplier: 1.05, evasionChance: 1 },
    modifiers: [{ statKey: "hpBonus", valueType: "flat", value: 2, scope: "equipped" }],
  },
  {
    slug: "sealed-rune-charm",
    name: "Sealed Rune Charm",
    category: "special_item",
    type: null,
    subcategory: null,
    rarity: "uncommon",
    special: { durationSec: 0, isConsumable: false, targetScope: "expedition_run" },
    modifiers: [
      { statKey: "attackBonus", valueType: "flat", value: 1, scope: "equipped" },
      { statKey: "defenseBonus", valueType: "flat", value: 1, scope: "equipped" },
      { statKey: "manaBonus", valueType: "flat", value: 8, scope: "equipped" },
      { statKey: "critBonus", valueType: "flat", value: 1, scope: "equipped" },
    ],
  },
  {
    slug: "worn-double-bitted-axe",
    name: "Worn Double-Bitted Axe",
    flavorText: "Two edges, both older than the hands that swing it.",
    category: "weapon",
    type: "axe",
    subcategory: "two_hand",
    rarity: "common",
    requiredLevel: 1,
    inventorySlots: 2,
    durability: 150,
    buyPriceMinor: 480,
    sellPriceMinor: 120,
    iconPath: "/assets/weapons/axe2.png",
    weapon: { damageMin: 12, damageMax: 19, damageType: "slash", critChance: 3 },
    modifiers: [
      { statKey: "strength", valueType: "flat", value: 2, scope: "equipped" },
      {
        statKey: "beast_damage_pct",
        valueType: "percent_add",
        value: 5,
        scope: "equipped",
        perkName: "Cleave",
        perkDescription: "+5% damage to beasts.",
      },
    ],
    loot: [
      { sourceType: "enemy", sourceId: "wolf", dropChance: 0.08, minQty: 1, maxQty: 1, conditionsJson: { minLevel: 1 } },
      { sourceType: "chest", sourceId: "ruin_cache", dropChance: 0.03, minQty: 1, maxQty: 1 },
    ],
    vendor: { vendorId: VESPERFALL_SMITH, stockChance: 1, minQty: 1, maxQty: 1, restockRule: "daily" },
  },
  {
    slug: "rusted-bulwark-cuirass",
    name: "Rusted Bulwark Cuirass",
    flavorText: "Protection that remembers every blow it failed to stop.",
    category: "chest",
    type: "heavy",
    subcategory: null,
    rarity: "uncommon",
    requiredLevel: 5,
    durability: 220,
    buyPriceMinor: 1600,
    sellPriceMinor: 400,
    armor: { armor: 18, movementSpeedMultiplier: 0.88, evasionChance: 1.5 },
    modifiers: [
      { statKey: "constitution", valueType: "flat", value: 3, scope: "equipped" },
      { statKey: "additional_evasion_chance", valueType: "percent_add", value: 2, scope: "equipped" },
    ],
    loot: [
      {
        sourceType: "enemy",
        sourceId: "blue_marked_boar",
        dropChance: 0.05,
        minQty: 1,
        maxQty: 1,
        biomeOrLocationId: "mirewatch",
      },
    ],
  },
  {
    slug: "grave-luck-relic",
    name: "Grave-Luck Relic",
    flavorText: "The dead are generous to those who do not ask twice.",
    category: "special_item",
    type: null,
    subcategory: null,
    rarity: "rare",
    durability: 0,
    sellPriceMinor: 250,
    special: { durationSec: 0, isConsumable: false, targetScope: "expedition_run" },
    modifiers: [
      {
        statKey: "loot_find_pct",
        valueType: "percent_add",
        value: 15,
        scope: "expedition",
        perkName: "Grave Luck",
        perkDescription: "Loot chance +15% for the whole expedition.",
      },
      { statKey: "gold_gain_pct", valueType: "percent_add", value: 10, scope: "expedition" },
    ],
    loot: [
      {
        sourceType: "event",
        sourceId: "sunken_vaults_cache",
        dropChance: 0.02,
        minQty: 1,
        maxQty: 1,
        conditionsJson: { minLevel: 45 },
      },
    ],
  },
  {
    slug: "strength-elixir",
    name: "Elixir of Hollow Strength",
    flavorText: "A borrowed strength, returned with interest when the glow fades.",
    category: "special_item",
    type: null,
    subcategory: null,
    rarity: "uncommon",
    maxStackSize: 5,
    durability: 1,
    buyPriceMinor: 320,
    sellPriceMinor: 80,
    special: { durationSec: 1800, isConsumable: true, targetScope: "self" },
    modifiers: [{ statKey: "strength", valueType: "flat", value: 5, scope: "equipped" }],
  },
];

const finalItems = [...items, ...weaponItems];

for (const chapter of chapters) {
  await prisma.storyChapter.upsert({
    where: { number: chapter.number },
    update: chapter,
    create: chapter,
  });
}

await prisma.vendor.upsert({
  where: { id: VESPERFALL_SMITH },
  update: { name: "Vesperfall Smith", locationId: "vesperfall", currencyCode: "COP" },
  create: { id: VESPERFALL_SMITH, name: "Vesperfall Smith", locationId: "vesperfall", currencyCode: "COP" },
});

for (const config of QUEST_LOCATION_CONFIGS) {
  await prisma.locationQuestConfig.upsert({
    where: { locationId: config.locationId },
    update: config,
    create: config,
  });
}

for (const enemy of ENEMY_CREATURES) {
  await prisma.enemyCreature.upsert({
    where: { slug: enemy.slug },
    update: enemy,
    create: enemy,
  });
}

for (const seed of finalItems) {
  const identity = seed.idKey && seed.variantKey
    ? { idKey: seed.idKey, variantKey: seed.variantKey }
    : deriveItemIdentity({
        iconUrl: seed.iconPath,
        weaponStats: seed.weapon,
        armorStats: seed.armor,
        offHandStats: seed.offHand,
        modifiers: seed.modifiers ?? [],
      });
  const record = await prisma.item.upsert({
    where: { slug: seed.slug },
    update: {
      name: seed.name,
      flavorText: seed.flavorText ?? null,
      category: seed.category,
      type: seed.type ?? null,
      subcategory: seed.subcategory ?? null,
      rarity: seed.rarity,
      requiredLevel: seed.requiredLevel ?? 1,
      inventorySlots: seed.inventorySlots ?? 1,
      maxStackSize: seed.maxStackSize ?? 1,
      durability: seed.durability ?? 100,
      buyPriceMinor: seed.buyPriceMinor ?? 0,
      sellPriceMinor: seed.sellPriceMinor ?? 0,
      status: "published",
      iconUrl: seed.iconPath?.trim() ? seed.iconPath : null,
      ...identity,
    },
    create: {
      slug: seed.slug,
      name: seed.name,
      flavorText: seed.flavorText ?? null,
      category: seed.category,
      type: seed.type ?? null,
      subcategory: seed.subcategory ?? null,
      rarity: seed.rarity,
      requiredLevel: seed.requiredLevel ?? 1,
      inventorySlots: seed.inventorySlots ?? 1,
      maxStackSize: seed.maxStackSize ?? 1,
      durability: seed.durability ?? 100,
      buyPriceMinor: seed.buyPriceMinor ?? 0,
      sellPriceMinor: seed.sellPriceMinor ?? 0,
      status: "published",
      iconUrl: seed.iconPath?.trim() ? seed.iconPath : null,
      ...identity,
    },
  });

  await Promise.all([
    prisma.itemTranslation.deleteMany({ where: { itemId: record.id } }),
    prisma.weaponStats.deleteMany({ where: { itemId: record.id } }),
    prisma.armorStats.deleteMany({ where: { itemId: record.id } }),
    prisma.offHandStats.deleteMany({ where: { itemId: record.id } }),
    prisma.specialItemProperties.deleteMany({ where: { itemId: record.id } }),
    prisma.itemModifier.deleteMany({ where: { itemId: record.id } }),
    prisma.lootSource.deleteMany({ where: { itemId: record.id } }),
    prisma.vendorItem.deleteMany({ where: { itemId: record.id } }),
  ]);

  await prisma.itemTranslation.create({
    data: { itemId: record.id, locale: "en", name: seed.name, flavorText: seed.flavorText ?? null },
  });
  if (seed.weapon) await prisma.weaponStats.create({ data: { itemId: record.id, ...seed.weapon } });
  if (seed.armor) await prisma.armorStats.create({ data: { itemId: record.id, ...seed.armor } });
  if (seed.offHand) await prisma.offHandStats.create({ data: { itemId: record.id, ...seed.offHand } });
  if (seed.special) await prisma.specialItemProperties.create({ data: { itemId: record.id, ...seed.special } });
  if (seed.modifiers?.length) {
    await prisma.itemModifier.createMany({
      data: seed.modifiers.map((modifier, index) => ({ itemId: record.id, sortOrder: index, ...modifier })),
    });
  }
  if (seed.loot?.length) {
    await prisma.lootSource.createMany({
      data: seed.loot.map((source) => ({
        itemId: record.id,
        biomeOrLocationId: source.biomeOrLocationId ?? null,
        conditionsJson: JSON.stringify(source.conditionsJson ?? {}),
        sourceType: source.sourceType,
        sourceId: source.sourceId,
        dropChance: source.dropChance,
        minQty: source.minQty,
        maxQty: source.maxQty,
      })),
    });
  }
  if (seed.vendor) {
    await prisma.vendorItem.create({ data: { itemId: record.id, ...seed.vendor } });
  }
}

// Seed accounts after a fresh database reset. Existing accounts are never overwritten.
const passwordHash = await hash("othmar12345", 12);
const admin = await prisma.user.upsert({
  where: { username: "admin" },
  update: { role: "admin" },
  create: { username: "admin", passwordHash, role: "admin" },
});
const player = await prisma.user.upsert({
  where: { username: "player" },
  update: {},
  create: { username: "player", passwordHash, role: "player" },
});

for (const [user, name] of [
  [admin, "Archivist"],
  [player, "Valkor"],
] as const) {
  if (!(await prisma.character.findUnique({ where: { userId: user.id } }))) {
    await prisma.character.create({
      data: {
        userId: user.id,
        name,
        race: "VALKOR",
        headShape: "balanced",
        eyeColor: "ice-blue",
        hairStyle: "close-cropped",
        facialHair: "none",
        skinTone: "ash-grey",
        runePattern: "sealed-band",
        runeColor: "ice-blue",
        boneGrowths: "none",
        scars: "none",
      },
    });
  }
}

// Backfill: give existing characters a starter axe if they have no items.
const axe = await prisma.item.findUnique({ where: { slug: "basic-battle-axe" } });
if (axe) {
  const characters = await prisma.character.findMany({ select: { id: true } });
  for (const character of characters) {
    const count = await prisma.inventoryItem.count({ where: { characterId: character.id } });
    if (count === 0) {
      await prisma.inventoryItem.create({ data: { characterId: character.id, itemId: axe.id } });
    }
  }
}
