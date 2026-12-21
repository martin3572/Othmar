import { PrismaClient } from "@prisma/client";
import { prisma } from "../src/lib/prisma";

async function migrate() {
  console.log("Starting item migration...");

  // 1. Fetch all existing items (the old hybrid model)
  const oldItems = await prisma.item.findMany();
  if (oldItems.length === 0) {
    console.log("No items found to migrate.");
    return;
  }

  const templatesMap = new Map<string, string>(); // slug -> templateId

  // 2. Create ItemTemplates from existing Items
  for (const oldItem of oldItems) {
    if (!templatesMap.has(oldItem.slug)) {
      const newTemplate = await prisma.itemTemplate.create({
        data: {
          slug: oldItem.slug,
          name: oldItem.name,
          flavorText: oldItem.flavorText,
          category: oldItem.category,
          type: oldItem.type,
          subcategory: oldItem.subcategory,
          rarity: oldItem.rarity,
          requiredLevel: oldItem.requiredLevel,
          baseValue: oldItem.buyPriceMinor, // Using buy price as base for now
          currencyCode: "COP",
          status: "active",
          iconUrl: oldItem.iconUrl,
          cardArtUrl: oldItem.cardArtUrl,
          isUniqueArtifact: false,
          allowedLocations: [],
          minDifficulty: null,
        },
      });
      templatesMap.set(oldItem.slug, newTemplate.id);
    }
  }

  console.log(`Created ${templatesMap.size} templates.`);

  // 3. Convert Items to ItemInstances and update InventoryItems
  for (const oldItem of oldItems) {
    const templateId = templatesMap.get(oldItem.slug)!;

    // Create the instance
    const newInstance = await prisma.itemInstance.create({
      data: {
        templateId,
        characterId: null, // Will be set via inventory link or handled by logic
        rolledStats: {}, // Default to empty for now, could be populated from old relations
        computedValue: oldItem.buyPriceMinor,
        durability: oldItem.durity || 100,
      },
    });

    // Update InventoryItems to point to the new instanceId
    await prisma.inventoryItem.updateMany({
      where: { itemId: oldItem.id },
      data: { instanceId: newInstance.id },
    });
  }

  console.log("Migration complete.");
}

migrate().catch(console.error);
