"use server";

import { revalidatePath } from "next/cache";
import { requireCharacter } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isEquipSlotId, slotAccepts } from "@/lib/items";
import { slotTypeForItem } from "@/lib/item-schema";

export type InventoryActionResult = { ok: true } | { ok: false; error: string };

export async function equipItemAction(input: { itemId: string; slot: string }): Promise<InventoryActionResult> {
  const { character } = await requireCharacter();
  const { itemId, slot } = input;

  if (!isEquipSlotId(slot)) return { ok: false, error: "Invalid slot." };

  const item = await prisma.inventoryItem.findUnique({
    where: { id: itemId },
    include: { item: true, equippedSlot: true },
  });
  if (!item || item.characterId !== character.id) return { ok: false, error: "Item not found." };
  if (item.item.requiredLevel > character.level) {
    return { ok: false, error: `Requires level ${item.item.requiredLevel}.` };
  }
  const itemSlotType = slotTypeForItem(item.item);
  if (!slotAccepts(slot, itemSlotType)) return { ok: false, error: "Item cannot go in this slot." };

  const occupant = await prisma.equipmentSlot.findUnique({
    where: { characterId_slot: { characterId: character.id, slot } },
  });

  await prisma.$transaction(async (tx) => {
    // Remove the item's current equipment record (if any)
    await tx.equipmentSlot.deleteMany({ where: { inventoryItemId: item.id } });

    if (occupant && occupant.inventoryItemId !== item.id) {
      // Swap: move occupant to the item's previous slot (if compatible), otherwise unequip it.
      const previousSlot = item.equippedSlot?.slot ?? null;
      await tx.equipmentSlot.delete({ where: { id: occupant.id } });
      if (previousSlot && previousSlot !== slot && isEquipSlotId(previousSlot)) {
        const occupantRow = await tx.inventoryItem.findUniqueOrThrow({
          where: { id: occupant.inventoryItemId },
          include: { item: true },
        });
        if (slotAccepts(previousSlot, slotTypeForItem(occupantRow.item))) {
          await tx.equipmentSlot.create({
            data: { characterId: character.id, slot: previousSlot, inventoryItemId: occupant.inventoryItemId },
          });
        }
      }
    }

    // Equip target item into requested slot (delete any lingering record for that slot defensively)
    await tx.equipmentSlot.deleteMany({ where: { characterId: character.id, slot } });
    await tx.equipmentSlot.create({
      data: { characterId: character.id, slot, inventoryItemId: item.id },
    });
  });

  revalidatePath("/game/inventory");
  return { ok: true };
}

export async function unequipItemAction(input: { itemId: string }): Promise<InventoryActionResult> {
  const { character } = await requireCharacter();
  const item = await prisma.inventoryItem.findUnique({ where: { id: input.itemId } });
  if (!item || item.characterId !== character.id) return { ok: false, error: "Item not found." };

  await prisma.equipmentSlot.deleteMany({ where: { inventoryItemId: item.id, characterId: character.id } });
  revalidatePath("/game/inventory");
  return { ok: true };
}
