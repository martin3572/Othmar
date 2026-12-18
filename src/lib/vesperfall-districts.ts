import type { WorldLocationId } from "@/lib/world-locations";

export type VesperfallDistrictType =
  | "quest_hub"
  | "vendor_smithy"
  | "vendor_apothecary"
  | "vendor_relics"
  | "storage";

export const VESPERFALL_DISTRICTS = [
  {
    id: "watchpost",
    name: "Watchpost Board / Memorial Gate",
    shortName: "Watchpost Board",
    type: "quest_hub",
    locationId: "vesperfall",
    minLevel: 1,
    maxLevel: 10,
    sceneX: 57,
    sceneY: 43,
    icon: "⚑",
    loreNote: "Weatherworn notices and names of the lost mark the gate where Vesperfall's expeditions begin.",
  },
  {
    id: "smithy",
    name: "Rusty Anvil Smithy",
    shortName: "Rusty Anvil",
    type: "vendor_smithy",
    locationId: "vesperfall",
    minLevel: 1,
    maxLevel: 10,
    sceneX: 67,
    sceneY: 32,
    icon: "⚒",
    currency: "Coins",
    loreNote: "A soot-stained forge keeps broken blades and buckles from becoming entirely useless.",
  },
  {
    id: "apothecary",
    name: "Tide-Stained Apothecary",
    shortName: "Apothecary",
    type: "vendor_apothecary",
    locationId: "vesperfall",
    minLevel: 1,
    maxLevel: 10,
    sceneX: 46,
    sceneY: 33,
    icon: "✚",
    currency: "Coins",
    loreNote: "Salt-dried herbs and cloudy glass vials fill the shelves, though no remedy is offered yet.",
  },
  {
    id: "relic-broker",
    name: "Relic Broker / Fog Peddler",
    shortName: "Fog Peddler",
    type: "vendor_relics",
    locationId: "vesperfall",
    minLevel: 1,
    maxLevel: 10,
    sceneX: 38,
    sceneY: 53,
    icon: "◇",
    currency: "Echo Shards",
    loreNote: "A hooded broker trades in rumors of relics that surface when the harbor fog turns black.",
  },
  {
    id: "quartermaster",
    name: "Quartermaster’s Locker",
    shortName: "Quartermaster",
    type: "storage",
    locationId: "vesperfall",
    minLevel: 1,
    maxLevel: 10,
    sceneX: 65,
    sceneY: 52,
    icon: "▣",
    loreNote: "A locked storehouse awaits a proper slot-based system for keeping spare equipment.",
  },
] as const satisfies readonly {
  id: string;
  name: string;
  shortName: string;
  type: VesperfallDistrictType;
  locationId: WorldLocationId;
  minLevel: number;
  maxLevel: number;
  sceneX: number;
  sceneY: number;
  icon: string;
  currency?: string;
  loreNote: string;
}[];

export type VesperfallDistrict = (typeof VESPERFALL_DISTRICTS)[number];

export function getVesperfallDistrict(id: string): VesperfallDistrict | null {
  return VESPERFALL_DISTRICTS.find((district) => district.id === id) ?? null;
}
