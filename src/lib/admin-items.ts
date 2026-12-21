import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  DAMAGE_TYPES,
  ITEM_STATUSES,
  LOOT_SOURCE_TYPES,
  MODIFIER_SCOPES,
  RARITIES,
  TARGET_SCOPES,
  VALUE_TYPES,
  parseJsonObject,
  validateCategoryCombo,
} from "@/lib/item-schema";

import {
  deriveItemIdentity,
  type ItemInput,
  type ItemDefinitionDTO,
} from "@/lib/item-contracts";

export type {
  ItemTranslationInput,
  ItemModifierInput,
  VendorItemInput,
  LootSourceInput,
  WeaponStatsInput,
  ArmorStatsInput,
  OffHandStatsInput,
  SpecialPropertiesInput,
  ItemInput,
  ItemDefinitionDTO,
} from "@/lib/item-contracts";

export { emptyItemInput, inputFromDTO } from "@/lib/item-contracts";

export const itemInclude = {
  translations: true,
  weaponStats: true,
  armorStats: true,
  offHandStats: true,
  specialProperties: true,
  modifiers: { orderBy: { sortOrder: "asc" as const } },
  vendorItems: true,
  lootSources: true,
} as const;

type ItemRow = Prisma.ItemGetPayload<{ include: typeof itemInclude }>;

export function toDTO(item: ItemRow): ItemDefinitionDTO {
  return {
    id: item.id,
    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString(),
    slug: item.slug,
    name: item.name,
    flavorText: item.flavorText,
    category: item.category,
    type: item.type,
    subcategory: item.subcategory,
    rarity: item.rarity,
    requiredLevel: item.requiredLevel,
    inventorySlots: item.inventorySlots,
    maxStackSize: item.maxStackSize,
    durability: item.durability,
    currencyCode: item.currencyCode,
    buyPriceMinor: item.buyPriceMinor,
    sellPriceMinor: item.sellPriceMinor,
    status: item.status,
    idKey: item.idKey,
    variantKey: item.variantKey,
    iconUrl: item.iconUrl,
    cardArtUrl: item.cardArtUrl,
    translations: item.translations.map((t) => ({
      locale: t.locale,
      name: t.name,
      flavorText: t.flavorText,
    })),
    weaponStats: item.weaponStats
      ? {
          damageMin: item.weaponStats.damageMin,
          damageMax: item.weaponStats.damageMax,
          damageType: item.weaponStats.damageType,
          attackSpeed: item.weaponStats.attackSpeed,
          critChance: item.weaponStats.critChance,
        }
      : null,
    armorStats: item.armorStats
      ? {
          armor: item.armorStats.armor,
          movementSpeedMultiplier: item.armorStats.movementSpeedMultiplier,
          evasionChance: item.armorStats.evasionChance,
        }
      : null,
    offHandStats: item.offHandStats
      ? {
          armor: item.offHandStats.armor,
          blockChance: item.offHandStats.blockChance,
          blockValue: item.offHandStats.blockValue,
          ward: item.offHandStats.ward,
        }
      : null,
    special: item.specialProperties
      ? {
          durationSec: item.specialProperties.durationSec,
          isConsumable: item.specialProperties.isConsumable,
          targetScope: item.specialProperties.targetScope,
        }
      : null,
    modifiers: item.modifiers.map((m) => ({
      statKey: m.statKey,
      valueType: m.valueType,
      value: m.value,
      scope: m.scope,
      perkName: m.perkName,
      perkDescription: m.perkDescription,
      sortOrder: m.sortOrder,
    })),
    vendorItems: item.vendorItems.map((v) => ({
      vendorId: v.vendorId,
      stockChance: v.stockChance,
      minQty: v.minQty,
      maxQty: v.maxQty,
      priceOverrideMinor: v.priceOverrideMinor,
      restockRule: v.restockRule,
    })),
    lootSources: item.lootSources.map((l) => ({
      sourceType: l.sourceType,
      sourceId: l.sourceId,
      dropChance: l.dropChance,
      minQty: l.minQty,
      maxQty: l.maxQty,
      biomeOrLocationId: l.biomeOrLocationId,
      conditionsJson: parseJsonObject(l.conditionsJson ?? undefined),
    })),
  };
}

export async function getAdminItems(): Promise<ItemDefinitionDTO[]> {
  const rows = await prisma.item.findMany({ include: itemInclude, orderBy: { updatedAt: "desc" } });
  return rows.map(toDTO);
}

export async function getItemDefinition(id: string): Promise<ItemDefinitionDTO | null> {
  const row = await prisma.item.findUnique({ where: { id }, include: itemInclude });
  return row ? toDTO(row) : null;
}

export async function getVendors() {
  return prisma.vendor.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } });
}

export async function getAuditLogs(recordId: string) {
  const logs = await prisma.auditLog.findMany({
    where: { recordId },
    orderBy: { createdAt: "desc" },
    take: 20,
  });
  return logs.map((log) => ({
    id: log.id,
    action: log.action,
    tableName: log.tableName,
    createdAt: log.createdAt.toISOString(),
    actorId: log.actorId,
    before: parseJsonObject(log.beforeJson ?? undefined),
    after: parseJsonObject(log.afterJson ?? undefined),
  }));
}

export function validateItemInput(input: ItemInput): string[] {
  const errors = validateCategoryCombo(input);

  if (!input.slug.trim() || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(input.slug)) {
    errors.push("Slug must be lowercase words separated by dashes.");
  }
  if (!input.name.trim()) errors.push("Name is required.");
  if (!(RARITIES as readonly string[]).includes(input.rarity)) errors.push("Invalid rarity.");
  if (!(ITEM_STATUSES as readonly string[]).includes(input.status)) errors.push("Invalid status.");
  if (input.requiredLevel < 1) errors.push("Required level must be at least 1.");
  if (input.inventorySlots < 1) errors.push("Slot usage must be at least 1.");
  if (input.maxStackSize < 1) errors.push("Max stack size must be at least 1.");
  if (input.durability < 0) errors.push("Durability cannot be negative; use 0 for indestructible.");
  if (input.buyPriceMinor < 0 || input.sellPriceMinor < 0) errors.push("Prices cannot be negative.");
  if (input.currencyCode.length !== 3) errors.push("Currency code must be 3 characters.");

  if (input.category === "weapon") {
    const s = input.weaponStats;
    if (!s) errors.push("Weapon stats are required.");
    else {
      if (s.damageMin < 0 || s.damageMax < s.damageMin) errors.push("Damage range is invalid.");
      if (!(DAMAGE_TYPES as readonly string[]).includes(s.damageType)) errors.push("Invalid damage type.");
      if (s.critChance < 0 || s.critChance > 100) errors.push("Crit chance must be 0-100.");
    }
  }

  if (["helmet", "chest", "legs", "boots", "gloves"].includes(input.category)) {
    const s = input.armorStats;
    if (!s) errors.push("Armor stats are required.");
    else {
      if (s.armor < 0) errors.push("Armor cannot be negative.");
      if (s.movementSpeedMultiplier <= 0) errors.push("Movement multiplier must be greater than 0.");
      if (s.evasionChance < 0 || s.evasionChance > 100) errors.push("Evasion chance must be 0-100.");
    }
  }

  if (input.category === "off_hand") {
    const s = input.offHandStats;
    if (!s) errors.push("Off-hand stats are required.");
    else if (s.armor < 0 || s.blockChance < 0 || s.blockChance > 100 || s.blockValue < 0 || s.ward < 0) {
      errors.push("Off-hand stats are invalid.");
    }
  }

  if (input.category === "special_item") {
    const s = input.special;
    if (!s) errors.push("Special item properties are required.");
    else if (!(TARGET_SCOPES as readonly string[]).includes(s.targetScope)) errors.push("Invalid target scope.");
    else if (s.durationSec !== null && s.durationSec < 0) errors.push("Duration cannot be negative.");
  }

  for (const [index, mod] of input.modifiers.entries()) {
    if (!mod.statKey.trim()) errors.push(`Modifier ${index + 1}: stat key is required.`);
    if (!(VALUE_TYPES as readonly string[]).includes(mod.valueType)) errors.push(`Modifier ${index + 1}: invalid value type.`);
    if (!(MODIFIER_SCOPES as readonly string[]).includes(mod.scope)) errors.push(`Modifier ${index + 1}: invalid scope.`);
    if (!Number.isFinite(mod.value)) errors.push(`Modifier ${index + 1}: invalid value.`);
  }

  for (const [index, v] of input.vendorItems.entries()) {
    if (!v.vendorId) errors.push(`Vendor ${index + 1}: select a vendor.`);
    if (v.stockChance < 0 || v.stockChance > 1) errors.push(`Vendor ${index + 1}: stock chance must be 0-1.`);
    if (v.minQty < 0 || v.maxQty < v.minQty) errors.push(`Vendor ${index + 1}: invalid quantity range.`);
  }

  for (const [index, l] of input.lootSources.entries()) {
    if (!(LOOT_SOURCE_TYPES as readonly string[]).includes(l.sourceType)) errors.push(`Loot source ${index + 1}: invalid source type.`);
    if (!l.sourceId.trim()) errors.push(`Loot source ${index + 1}: source id is required.`);
    if (l.dropChance < 0 || l.dropChance > 1) errors.push(`Loot source ${index + 1}: drop chance must be 0-1.`);
    if (l.minQty < 0 || l.maxQty < l.minQty) errors.push(`Loot source ${index + 1}: invalid quantity range.`);
  }

  return errors;
}

export async function saveItem(input: ItemInput, actorId: string, id?: string): Promise<ItemDefinitionDTO> {
  const errors = validateItemInput(input);
  if (errors.length) throw new Error(errors.join(" | "));

  const before = id ? await getItemDefinition(id) : null;
  const beforeJson = before ? JSON.stringify(before) : null;
  const action = before ? "UPDATE" : "INSERT";

  const savedId = await prisma.$transaction(async (tx) => {
    const baseData = {
      slug: input.slug,
      name: input.name.trim(),
      flavorText: input.flavorText?.trim() ? input.flavorText : null,
      category: input.category,
      type: input.type?.trim() ? input.type : null,
      subcategory: input.subcategory?.trim() ? input.subcategory : null,
      rarity: input.rarity,
      requiredLevel: input.requiredLevel,
      inventorySlots: input.inventorySlots,
      maxStackSize: input.maxStackSize,
      durability: input.durability,
      currencyCode: input.currencyCode,
      buyPriceMinor: input.buyPriceMinor,
      sellPriceMinor: input.sellPriceMinor,
      status: input.status,
      iconUrl: input.iconUrl?.trim() ? input.iconUrl : null,
      cardArtUrl: input.cardArtUrl?.trim() ? input.cardArtUrl : null,
      ...deriveItemIdentity(input),
    };

    let recordId: string;

    if (id) {
      await tx.item.update({ where: { id }, data: baseData });
      recordId = id;
      await Promise.all([
        tx.itemTranslation.deleteMany({ where: { itemId: id } }),
        tx.weaponStats.deleteMany({ where: { itemId: id } }),
        tx.armorStats.deleteMany({ where: { itemId: id } }),
        tx.offHandStats.deleteMany({ where: { itemId: id } }),
        tx.specialItemProperties.deleteMany({ where: { itemId: id } }),
        tx.itemModifier.deleteMany({ where: { itemId: id } }),
        tx.vendorItem.deleteMany({ where: { itemId: id } }),
        tx.lootSource.deleteMany({ where: { itemId: id } }),
      ]);
      await tx.item.update({ where: { id }, data: { updatedById: actorId } });
    } else {
      const created = await tx.item.create({
        data: { ...baseData, createdById: actorId, updatedById: actorId },
      });
      recordId = created.id;
    }

    const translations = input.translations.filter((t) => t.name.trim());
    if (translations.length) {
      await tx.itemTranslation.createMany({
        data: translations.map((t) => ({
          itemId: recordId,
          locale: t.locale.trim() || "en",
          name: t.name.trim(),
          flavorText: t.flavorText?.trim() ? t.flavorText : null,
        })),
      });
    }
    if (input.weaponStats) {
      // attack_speed is a deprecated DB-only column; combat never reads it.
      await tx.weaponStats.create({
        data: {
          itemId: recordId,
          damageMin: input.weaponStats.damageMin,
          damageMax: input.weaponStats.damageMax,
          damageType: input.weaponStats.damageType,
          critChance: input.weaponStats.critChance,
          attackSpeed: 1,
        },
      });
    }
    if (input.armorStats) {
      await tx.armorStats.create({ data: { itemId: recordId, ...input.armorStats } });
    }
    if (input.offHandStats) {
      await tx.offHandStats.create({ data: { itemId: recordId, ...input.offHandStats } });
    }
    if (input.special) {
      await tx.specialItemProperties.create({
        data: {
          itemId: recordId,
          durationSec: input.special.durationSec,
          isConsumable: input.special.isConsumable,
          targetScope: input.special.targetScope,
        },
      });
    }
    if (input.modifiers.length) {
      await tx.itemModifier.createMany({
        data: input.modifiers.map((m, index) => ({
          itemId: recordId,
          statKey: m.statKey.trim(),
          valueType: m.valueType,
          value: m.value,
          scope: m.scope,
          perkName: m.perkName?.trim() ? m.perkName : null,
          perkDescription: m.perkDescription?.trim() ? m.perkDescription : null,
          sortOrder: m.sortOrder ?? index,
        })),
      });
    }
    if (input.vendorItems.length) {
      await tx.vendorItem.createMany({
        data: input.vendorItems.map((v) => ({
          itemId: recordId,
          vendorId: v.vendorId,
          stockChance: v.stockChance,
          minQty: v.minQty,
          maxQty: v.maxQty,
          priceOverrideMinor: v.priceOverrideMinor ?? null,
          restockRule: v.restockRule.trim() || "daily",
        })),
      });
    }
    if (input.lootSources.length) {
      await tx.lootSource.createMany({
        data: input.lootSources.map((l) => ({
          itemId: recordId,
          sourceType: l.sourceType,
          sourceId: l.sourceId.trim(),
          dropChance: l.dropChance,
          minQty: l.minQty,
          maxQty: l.maxQty,
          biomeOrLocationId: l.biomeOrLocationId?.trim() ? l.biomeOrLocationId : null,
          conditionsJson: JSON.stringify(l.conditionsJson ?? {}),
        })),
      });
    }

    const afterRow = await tx.item.findUniqueOrThrow({ where: { id: recordId }, include: itemInclude });
    await tx.auditLog.create({
      data: {
        tableName: "items",
        recordId,
        action,
        actorId,
        beforeJson,
        afterJson: JSON.stringify(toDTO(afterRow)),
      },
    });

    return recordId;
  });

  const final = await getItemDefinition(savedId);
  if (!final) throw new Error("Saved item could not be loaded.");
  return final;
}
