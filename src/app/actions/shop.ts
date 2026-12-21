"use server";

import { revalidatePath } from "next/cache";
import { requireCharacter } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { computeInstanceValue } from "@/lib/item_generator";

export type ShopActionResult = { ok: true } | { ok: false; error: string };

/**
 * Refreshes the character's shop offers. 
 * Can be called automatically or manually (spending ashSeals).
 */
export async function refreshShopAction(manualRefresh: boolean): Promise<ShopActionResult> {
  const { character } = await requireCharacter();
  let ashSealsDeducted = 0;

  if (manualRefresh) {
    ashSealsDeducted = 50; // Cost for manual refresh
    if (character.ashSeals < ashSealsDeducted) {
      return { ok: false, error: "Not enough ash seals." };
    }
  }

  try {
    await prisma.$transaction(async (tx) => {
      // Deduct seals if manual
      if (manualRefresh) {
        await tx.character.update({
          where: { id: character.id },
          data: { ashSeals: { decrement: ashSealsDeducted } },
        });
      }

      // Delete old offers
      await tx.shopOffer.deleteMany({
        where: { characterId: character.id },
      });

      // Fetch all active templates
      const templates = await tx.itemTemplate.findMany({
        where: { status: "active" },
      });

      console.log(`[Shop] Found ${templates.length} total templates for character level ${character.level}`);

      // Filter templates strictly by the +/- 2 level rule before weighting
      const visibleTemplates = templates.filter(t => {
        const diff = Math.abs(t.requiredLevel - character.level);
        return diff <= 2;
      });

      console.log(`[Shop] ${visibleTemplates.length} templates passed visibility gate (diff <= 2)`);

      // Generate 5 offers based on weighted selection and level gating
      for (let i = 0; i < 5; i++) {
        const weights = visibleTemplates.map((t) => calculateItemWeight(t, character.level));
        const totalWeight = weights.reduce((a, b) => a + b, 0);
        if (totalWeight === 0) continue;

        const rollIdx = Math.random() * totalWeight;
        let currentWeight = 0;
        let selectedTemplate: any = null;

        for (let j = 0; j < visibleTemplates.length; j++) {
          currentWeight += weights[j];
          if (rollIdx <= currentWeight) {
            selectedTemplate = visibleTemplates[j];
            break;
          }
        }

        if (selectedTemplate) {
          const rolledStats: Record<string, number> = {};
          for (const [stat, range] of Object.entries(selectedTemplate.statRanges)) {
            rolledStats[stat] = rollSkewedStat(range.min, range.max);
          }

          await tx.shopOffer.create({
            data: {
              characterId: character.id,
              slotIndex: i,
              templateId: selectedTemplate.id,
              rolledStats,
              computedValue: computeInstanceValue(selectedTemplate, rolledStats),
              expiresAt: new Date(Date.now() + 60 * 60 * 1000), // 1 hour
            },
          });
        }
      }
    });

    revalidatePath("/game/shop");
    return { ok: true };
  } catch (e) {
    console.error("Shop Refresh Error:", e);
    return { ok: false, error: "Failed to refresh shop." };
  }
}

/**
 * Buys an item from a specific shop offer.
 */
export async function buyItemAction(offerId: string): Promise<ShopActionResult> {
  const { character } = await requireCharacter();

  try {
    await prisma.$transaction(async (tx) => {
      const offer = await tx.shopOffer.findUnique({
        where: { id: offerId },
        include: { template: true },
      });

      if (!offer || offer.characterId !== character.id) {
        throw new Error("Invalid shop offer.");
      }

      // Create the instance
      await tx.itemInstance.create({
        data: {
          templateId: offer.templateId,
          characterId: character.id,
          rolledStats: offer.rolledStats,
          computedValue: offer.computedValue,
        },
      });

      // Remove the offer
      await tx.shopOffer.delete({ where: { id: offerId } });
    });

    revalidatePath("/game/shop");
    return { ok: true };
  } catch (e) {
    console.error("Buy Item Error:", e);
    return { ok: false, error: "Failed to buy item." };
  }
}

/**
 * Sells an item from the inventory and places it in the single buyback slot.
 */
export async function sellItemAction(itemId: string): Promise<ShopActionResult> {
  const { character } = await requireCharacter();

  try {
    await prisma.$transaction(async (tx) => {
      const itemInstance = await tx.inventoryItem.findUnique({
        where: { id: itemId },
        include: { equippedSlot: true },
      });

      if (!itemInstance || itemInstance.characterId !== character.id) {
        throw new Error("Item not found.");
      }

      // Unequip if necessary
      if (itemInstance.equippedSlot) {
        await tx.equipmentSlot.delete({ where: { id: itemInstance.equippedSlot.id } });
      }

      // Handle Buyback Slot (Single slot logic)
      const currentBuyback = await tx.character.findUnique({
        where: { id: character.id },
        select: { buybackItemId: true },
      });

      if (currentBuyback?.buybackItemId) {
        // Delete old buyback item
        await tx.itemInstance.delete({ where: { id: currentBuyback.buybackItemId } });
      }

      // Remove from inventory and set as buyback
      await tx.inventoryItem.delete({ where: { characterId: character.id, instanceId: itemId } });
      
      await tx.character.update({
        where: { id: character.id },
        data: { buybackItemId: itemId },
      });

      // Credit gold (Example logic)
      const sellPrice = itemInstance.computedValue * 0.5; // 50% sell value
      await tx.character.update({
        where: { id: character.id },
        data: { gold: { increment: Math.floor(sellPrice) } },
      });
    });

    revalidatePath("/game/inventory");
    return { ok: true };
  } catch (e) {
    console.error("Sell Item Error:", e);
    return { ok: false, error: "Failed to sell item." };
  }
}

/**
 * Buys back the single buyback item.
 */
export async function buybackItemAction(): Promise<ShopActionResult> {
  const { character } = await requireCharacter();

  try {
    await prisma.$transaction(async (tx) => {
      const buybackId = await tx.character.findUnique({
        where: { id: character.id },
        select: { buybackItemId: true },
      });

      if (!buybackId?.buybackItemId) {
        throw new Error("No item in buyback slot.");
      }

      const instance = await tx.itemInstance.findUnique({
        where: { id: buybackId.buybackItemId },
      });

      // Restore to inventory
      await tx.inventoryItem.create({
        data: {
          characterId: character.id,
          instanceId: instance!.id,
        },
      });

      // Clear buyback slot
      await tx.character.update({
        where: { id: character.id },
        data: { buybackItemId: null },
      });

      // Deduct price (Example logic)
      const buyPrice = instance!.computedValue * 1.2; // 120% buyback cost
      await tx.character.update({
        where: { id: character.id },
        data: { gold: { decrement: Math.floor(buyPrice) } },
      });
    });

    revalidatePath("/game/inventory");
    return { ok: true };
  } catch (e) {
    console.error("Buyback Item Error:", e);
    return { ok: false, error: "Failed to buy back item." };
  }
}
