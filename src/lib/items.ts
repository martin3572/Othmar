import type { AppearanceValues } from "@/lib/appearance";

export type ItemTooltipStat = {
  label: string;
  value: string;
};

export type ItemTooltipDTO = {
  rarity: string;
  tier: string;
  tierColor: string;
  requiredLevel: number;
  inventorySlots: number;
  itemType: string;
  durability: number;
  currencyCode: string;
  buyPriceMinor: number;
  sellPriceMinor: number;
  flavorText: string | null;
  requirement: string;
  primaryStat: ItemTooltipStat;
  secondaryStat: ItemTooltipStat;
  tertiaryStat: ItemTooltipStat;
  lines: string[];
  perks: { name: string; description: string }[];
};

export type ItemSlotType =
  | "weapon"
  | "shield"
  | "helmet"
  | "chest"
  | "legs"
  | "boots"
  | "gloves"
  | "special";

export type EquipSlotId =
  | "weapon"
  | "shield"
  | "helmet"
  | "chest"
  | "legs"
  | "boots"
  | "gloves"
  | "special1"
  | "special2"
  | "special3"
  | "special4";

export const EQUIP_SLOTS: { id: EquipSlotId; label: string; accepts: ItemSlotType }[] = [
  { id: "helmet", label: "Helmet", accepts: "helmet" },
  { id: "chest", label: "Chest", accepts: "chest" },
  { id: "legs", label: "Legs", accepts: "legs" },
  { id: "boots", label: "Boots", accepts: "boots" },
  { id: "weapon", label: "Weapon", accepts: "weapon" },
  { id: "shield", label: "Shield / Off Hand", accepts: "shield" },
  { id: "gloves", label: "Gloves", accepts: "gloves" },
  { id: "special1", label: "Special I", accepts: "special" },
  { id: "special2", label: "Special II", accepts: "special" },
  { id: "special3", label: "Special III", accepts: "special" },
  { id: "special4", label: "Special IV", accepts: "special" },
];

export function isEquipSlotId(value: string): value is EquipSlotId {
  return EQUIP_SLOTS.some((s) => s.id === value);
}

export function slotAccepts(slotId: EquipSlotId, itemSlotType: string): boolean {
  const slot = EQUIP_SLOTS.find((s) => s.id === slotId);
  return slot?.accepts === itemSlotType;
}

export function compatibleSlots(itemSlotType: string): EquipSlotId[] {
  return EQUIP_SLOTS.filter((s) => s.accepts === itemSlotType).map((s) => s.id);
}

export type ItemBonus = {
  attackBonus: number;
  defenseBonus: number;
  hpBonus: number;
  manaBonus: number;
  critBonus: number;
  evasionBonus: number;
};

export type InventoryItemDTO = {
  id: string;
  name: string;
  slotType: ItemSlotType;
  iconPath: string;
  cardArtPath?: string | null;
  rarity: string;
  bonuses: ItemBonus;
  tooltip: ItemTooltipDTO;
};

export type EquipmentDTO = Partial<Record<EquipSlotId, InventoryItemDTO>>;

export type CharacterStatsDTO = {
  name: string;
  race: string;
  level: number;
  strength: number;
  agility: number;
  intelligence: number;
  endurance: number;
  luck: number;
  appearance: AppearanceValues;
};

export type DerivedStats = {
  attack: number;
  defense: number;
  maxHp: number;
  maxMana: number;
  critChance: number;
  evasionChance: number;
};

export function deriveStats(character: CharacterStatsDTO, equipment: EquipmentDTO): DerivedStats {
  const equipped = Object.values(equipment).filter(Boolean) as InventoryItemDTO[];
  const bonus = equipped.reduce<ItemBonus>(
    (acc, item) => ({
      attackBonus: acc.attackBonus + item.bonuses.attackBonus,
      defenseBonus: acc.defenseBonus + item.bonuses.defenseBonus,
      hpBonus: acc.hpBonus + item.bonuses.hpBonus,
      manaBonus: acc.manaBonus + item.bonuses.manaBonus,
      critBonus: acc.critBonus + item.bonuses.critBonus,
      evasionBonus: acc.evasionBonus + item.bonuses.evasionBonus,
    }),
    { attackBonus: 0, defenseBonus: 0, hpBonus: 0, manaBonus: 0, critBonus: 0, evasionBonus: 0 },
  );

  const attack = character.strength * 2 + character.level + bonus.attackBonus;
  const defense = Math.floor(character.endurance * 1.2 + character.agility * 0.3) + bonus.defenseBonus;
  const maxHp = 80 + character.endurance * 12 + character.level * 8 + bonus.hpBonus;
  const maxMana = 30 + character.intelligence * 10 + character.level * 4 + bonus.manaBonus;
  const critChance = Math.min(100, Math.round((5 + character.luck * 0.5 + character.agility * 0.1 + bonus.critBonus) * 10) / 10);
  const evasionChance = Math.min(75, Math.round((character.agility * 0.1 + bonus.evasionBonus) * 10) / 10);

  return { attack, defense, maxHp, maxMana, critChance, evasionChance };
}

export function rarityColor(rarity: string): string {
  switch (rarity) {
    case "uncommon":
      return "#7fb069";
    case "rare":
      return "#6aa8d8";
    case "epic":
      return "#b07ad6";
    case "legendary":
      return "#d6a04a";
    default:
      return "#b8ab96";
  }
}
