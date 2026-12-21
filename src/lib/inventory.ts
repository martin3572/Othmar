import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { CharacterStatsDTO, EquipSlotId, EquipmentDTO, InventoryItemDTO, ItemSlotType } from "@/lib/items";
import { compatibleSlots, isEquipSlotId } from "@/lib/items";
import { slotTypeForItem } from "@/lib/item-schema";
import { bonusesFromItem, itemRelationsInclude, tooltipFromItem } from "@/lib/item-bonuses";
import type { AppearanceValues } from "@/lib/appearance";
import { xpToNextLevel, normalizeAllocation, unspentPoints } from "@/lib/game";

const inventoryInclude = {
  item: { include: itemRelationsInclude },
  equippedSlot: true,
} as const;

type InventoryRow = Prisma.InventoryItemGetPayload<{ include: typeof inventoryInclude }>;

function toDTO(row: InventoryRow): InventoryItemDTO {
  return {
    id: row.id,
    name: row.item.name,
    slotType: slotTypeForItem(row.item) as ItemSlotType,
    iconPath: row.item.iconUrl ?? "",
    cardArtPath: row.item.cardArtUrl,
    rarity: row.item.rarity,
    bonuses: bonusesFromItem(row.item),
    tooltip: tooltipFromItem(row.item),
  };
}

export type InventoryPayload = {
  character: CharacterStatsDTO;
  equipment: EquipmentDTO;
  inventory: InventoryItemDTO[];
};

export async function getInventory(characterId: string): Promise<InventoryPayload> {
  const character = await prisma.character.findUniqueOrThrow({
    where: { id: characterId },
    include: { inventoryItems: { include: inventoryInclude } },
  });

  if (character.inventoryItems.length === 0) {
    const axe = await prisma.item.findUnique({ where: { slug: "basic-battle-axe" } });
    if (axe) {
      await prisma.inventoryItem.create({ data: { characterId, itemId: axe.id } });
      return getInventory(characterId);
    }
  }

  const equipment: EquipmentDTO = {};
  const inventory: InventoryItemDTO[] = [];
  for (const row of character.inventoryItems) {
    const dto = toDTO(row);
    const slot = row.equippedSlot?.slot;
    if (slot && isEquipSlotId(slot)) equipment[slot] = dto;
    else inventory.push(dto);
  }

  const alloc = normalizeAllocation({
    strength: character.strengthAlloc,
    agility: character.agilityAlloc,
    intelligence: character.intelligenceAlloc,
    endurance: character.enduranceAlloc,
    luck: character.luckAlloc,
  });

  return {
    character: {
      name: character.name,
      race: character.race,
      level: character.level,
      xp: character.xp,
      xpToNext: xpToNextLevel(character.level, character.xp),
      strength: character.strength,
      agility: character.agility,
      intelligence: character.intelligence,
      endurance: character.endurance,
      luck: character.luck,
      strengthAlloc: alloc.strength,
      agilityAlloc: alloc.agility,
      intelligenceAlloc: alloc.intelligence,
      enduranceAlloc: alloc.endurance,
      luckAlloc: alloc.luck,
      unspentStatPoints: unspentPoints(character.level, alloc),
      appearance: {
        headShape: character.headShape,
        eyeColor: character.eyeColor,
        hairStyle: character.hairStyle,
        facialHair: character.facialHair,
        skinTone: character.skinTone,
        runePattern: character.runePattern,
        runeColor: character.runeColor,
        boneGrowths: character.boneGrowths,
        scars: character.scars,
      } as AppearanceValues,
    },
    equipment,
    inventory,
  };
}

export function firstFreeCompatibleSlot(equipment: EquipmentDTO, itemSlotType: string): EquipSlotId | null {
  const slots = compatibleSlots(itemSlotType);
  for (const slot of slots) if (!equipment[slot]) return slot;
  return slots[0] ?? null;
}
