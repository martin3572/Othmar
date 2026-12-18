export const WORLD_LOCATIONS = {
  vesperfall: { name: "Vesperfall", tier: 1 },
  mirewatch: { name: "Mirewatch", tier: 2 },
  nullgard: { name: "Nullgard", tier: 3 },
  pit_of_oaths: { name: "Pit of Oaths", tier: 4 },
  sunken_vaults: { name: "Sunken Vaults", tier: 5 },
  othmars_spire: { name: "Othmar's Spire", tier: 6 },
  cinderwall: { name: "Cinderwall", tier: 7 },
  duskrend: { name: "Duskrend", tier: 8 },
  voidreach: { name: "Voidreach", tier: 9 },
} as const;

export type WorldLocationId = keyof typeof WORLD_LOCATIONS;

export type QuestLevelBracket = {
  minLevel: number;
  maxLevel: number;
};

export function effectiveQuestLevel(playerLevel: number, bracket: QuestLevelBracket): number {
  if (bracket.minLevel < 1 || bracket.maxLevel < bracket.minLevel) {
    throw new Error("Invalid location quest level bracket.");
  }
  return Math.min(bracket.maxLevel, Math.max(bracket.minLevel, playerLevel));
}

export function isWorldLocationId(value: string): value is WorldLocationId {
  return Object.prototype.hasOwnProperty.call(WORLD_LOCATIONS, value);
}

const ROUTE_ID_TO_LOCATION: Record<string, WorldLocationId> = {
  "1": "vesperfall",
  "2": "mirewatch",
  "3": "nullgard",
  "4": "pit_of_oaths",
  "5": "sunken_vaults",
  "6": "othmars_spire",
  "7": "cinderwall",
  "8": "duskrend",
  "9": "voidreach",
};

export function locationFromRouteId(routeId: string): WorldLocationId | null {
  return ROUTE_ID_TO_LOCATION[routeId] ?? null;
}

export function locationTier(locationId: string): number {
  return isWorldLocationId(locationId)
    ? WORLD_LOCATIONS[locationId].tier
    : WORLD_LOCATIONS.vesperfall.tier;
}
