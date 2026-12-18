import type { ItemTooltipDTO, ItemTooltipStat } from "@/lib/items";
import { RARITY_TIERS } from "@/lib/item-schema";

export type TooltipSource = {
  rarity: string;
  category: string;
  type?: string | null;
  subcategory?: string | null;
  flavorText?: string | null;
  requiredLevel: number;
  inventorySlots: number;
  durability?: number;
  currencyCode?: string;
  buyPriceMinor?: number;
  sellPriceMinor?: number;
  weaponStats?: {
    damageMin: number;
    damageMax: number;
    damageType: string;
    attackSpeed: number;
    critChance: number;
  } | null;
  armorStats?: {
    armor: number;
    movementSpeedMultiplier: number;
    evasionChance: number;
  } | null;
  offHandStats?: {
    armor: number;
    blockChance: number;
    blockValue: number;
    ward: number;
  } | null;
  special?: {
    durationSec: number | null;
    isConsumable: boolean;
    targetScope: string;
  } | null;
  modifiers?: {
    valueType: string;
    value: number;
    statKey: string;
    scope: string;
    perkName?: string | null;
    perkDescription?: string | null;
  }[];
};

const EMPTY_STAT: ItemTooltipStat = { label: "—", value: "—" };

function titleCase(value: string): string {
  return value
    .replaceAll("_", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function text(value?: string | null): string | null {
  return value?.trim() ? titleCase(value) : null;
}

function durationLabel(seconds: number | null): string {
  if (seconds === null) return "—";
  if (seconds === 0) return "Run";
  if (seconds < 60) return `${seconds}s`;
  if (seconds % 60 === 0) return `${seconds / 60}m`;
  return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
}

function itemTypeLabel(item: TooltipSource): string {
  const type = text(item.type);
  const subcategory = text(item.subcategory);
  if (item.category === "weapon") return [subcategory, type].filter(Boolean).join(" ") || "Weapon";
  if (item.category === "off_hand") return type ?? subcategory ?? "Off Hand";
  if (item.category === "special_item") return "Special Item";
  const category = text(item.category) ?? "Item";
  return type ? `${type} ${category}` : category;
}

function statWindows(item: TooltipSource): [ItemTooltipStat, ItemTooltipStat, ItemTooltipStat] {
  if (item.weaponStats) {
    const s = item.weaponStats;
    return [
      { label: "Damage", value: `${s.damageMin} - ${s.damageMax} ${titleCase(s.damageType)}` },
      { label: "Speed", value: `${Number(s.attackSpeed).toFixed(2)}/s` },
      { label: "Crit", value: `${s.critChance}%` },
    ];
  }

  if (item.armorStats) {
    const s = item.armorStats;
    return [
      { label: "Armor", value: `${s.armor}` },
      { label: "Movement", value: `${Math.round(Number(s.movementSpeedMultiplier) * 100)}%` },
      { label: "Evasion", value: `${s.evasionChance}%` },
    ];
  }

  if (item.offHandStats) {
    const s = item.offHandStats;
    return [
      { label: "Armor", value: `${s.armor}` },
      { label: "Block", value: `${s.blockChance}%` },
      { label: "Ward", value: `${s.ward}` },
    ];
  }

  if (item.special) {
    const s = item.special;
    return [
      { label: "Kind", value: s.isConsumable ? "Consumable" : "Persistent" },
      { label: "Scope", value: text(s.targetScope) ?? "Self" },
      { label: "Duration", value: durationLabel(s.durationSec) },
    ];
  }

  return [{ ...EMPTY_STAT }, { ...EMPTY_STAT }, { ...EMPTY_STAT }];
}

/** Pure tooltip mapper shared by the in-game hover card and the admin live preview. */
export function previewTooltip(item: TooltipSource): ItemTooltipDTO {
  const [primaryStat, secondaryStat, tertiaryStat] = statWindows(item);
  const lines: string[] = [];
  const perks: { name: string; description: string }[] = [];

  if (item.offHandStats?.blockValue) {
    lines.push(`${item.offHandStats.blockValue} block value`);
  }

  if (item.special) {
    const s = item.special;
    lines.push(s.isConsumable ? "Consumable on use" : "Persistent expedition item");
    lines.push(`Target: ${text(s.targetScope) ?? "Self"}`);
    if (s.durationSec !== null) {
      lines.push(s.durationSec === 0 ? "Lasts the whole expedition" : `${durationLabel(s.durationSec)} duration`);
    }
  }

  for (const mod of item.modifiers ?? []) {
    const sign = mod.value >= 0 ? "+" : "";
    const suffix = mod.valueType === "percent_add" ? "%" : mod.valueType === "percent_mult" ? "x" : "";
    const scope = text(mod.scope) ?? "Equipped";
    lines.push(`${sign}${mod.value}${suffix} ${titleCase(mod.statKey)} (${scope})`);
    if (mod.perkName?.trim()) {
      perks.push({
        name: mod.perkName.trim(),
        description: mod.perkDescription?.trim() || titleCase(mod.statKey),
      });
    }
  }

  const tier = RARITY_TIERS[item.rarity as keyof typeof RARITY_TIERS] ?? RARITY_TIERS.basic;

  return {
    rarity: item.rarity,
    tier: tier.label,
    tierColor: tier.color,
    requiredLevel: item.requiredLevel,
    inventorySlots: item.inventorySlots,
    itemType: itemTypeLabel(item),
    durability: item.durability ?? 100,
    currencyCode: item.currencyCode ?? "COP",
    buyPriceMinor: item.buyPriceMinor ?? 0,
    sellPriceMinor: item.sellPriceMinor ?? 0,
    flavorText: item.flavorText ?? null,
    requirement: `Required level ${item.requiredLevel} · ${item.inventorySlots} slot${item.inventorySlots === 1 ? "" : "s"}`,
    primaryStat,
    secondaryStat,
    tertiaryStat,
    lines,
    perks,
  };
}
