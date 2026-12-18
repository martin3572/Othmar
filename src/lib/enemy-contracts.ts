import { isWorldLocationId, WORLD_LOCATIONS, type WorldLocationId } from "@/lib/world-locations";

export const ENEMY_IMAGES = [
  { label: "Wolf", path: "/assets/enemies/wolf.jpeg" },
  { label: "Boar", path: "/assets/enemies/boar.jpeg" },
] as const;

export const ENEMY_WEAPON_IMAGES = [
  { label: "Basic Battle Axe", path: "/assets/weapons/basic_battle_axe.png" },
] as const;

export const ENEMY_KINDS = ["beast", "humanoid"] as const;
export type EnemyKind = (typeof ENEMY_KINDS)[number];

export type EnemyCreatureInput = {
  slug: string;
  name: string;
  description: string;
  locationId: WorldLocationId;
  kind: EnemyKind;
  minLevel: number;
  maxLevel: number;
  hp: number;
  damageMin: number;
  damageMax: number;
  armor: number;
  critChance: number;
  evadeChance: number;
  imagePath: string;
  weaponImagePath: string | null;
  isActive: boolean;
};

export type EnemyCreatureDTO = EnemyCreatureInput & {
  id: string;
  createdAt: string;
  updatedAt: string;
};

export type EnemyPoolEntry = Omit<
  EnemyCreatureInput,
  "locationId" | "description" | "isActive" | "kind" | "weaponImagePath"
> & {
  id: string;
  minRollLevel: number;
  maxRollLevel: number;
  kind?: EnemyKind;
  weaponImagePath?: string | null;
};

export const ENEMY_LOCATIONS = Object.entries(WORLD_LOCATIONS).map(([id, location]) => ({
  id: id as WorldLocationId,
  name: location.name,
}));

export function emptyEnemyInput(): EnemyCreatureInput {
  return {
    slug: "",
    name: "",
    description: "",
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
    imagePath: ENEMY_IMAGES[0].path,
    weaponImagePath: null,
    isActive: true,
  };
}

export function enemyInputFromDTO(enemy: EnemyCreatureDTO): EnemyCreatureInput {
  return {
    slug: enemy.slug,
    name: enemy.name,
    description: enemy.description,
    locationId: enemy.locationId,
    kind: enemy.kind,
    minLevel: enemy.minLevel,
    maxLevel: enemy.maxLevel,
    hp: enemy.hp,
    damageMin: enemy.damageMin,
    damageMax: enemy.damageMax,
    armor: enemy.armor,
    critChance: enemy.critChance,
    evadeChance: enemy.evadeChance,
    imagePath: enemy.imagePath,
    weaponImagePath: enemy.weaponImagePath,
    isActive: enemy.isActive,
  };
}

export function isEnemyCreatureInput(value: unknown): value is EnemyCreatureInput {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return false;
  const input = value as Record<string, unknown>;
  return (
    typeof input.slug === "string" &&
    typeof input.name === "string" &&
    typeof input.description === "string" &&
    typeof input.locationId === "string" &&
    isWorldLocationId(input.locationId) &&
    (ENEMY_KINDS as readonly unknown[]).includes(input.kind) &&
    typeof input.minLevel === "number" &&
    typeof input.maxLevel === "number" &&
    typeof input.hp === "number" &&
    typeof input.damageMin === "number" &&
    typeof input.damageMax === "number" &&
    typeof input.armor === "number" &&
    typeof input.critChance === "number" &&
    typeof input.evadeChance === "number" &&
    typeof input.imagePath === "string" &&
    (input.weaponImagePath === null || typeof input.weaponImagePath === "string") &&
    typeof input.isActive === "boolean"
  );
}

export function isEnemyPoolEntry(value: unknown): value is EnemyPoolEntry {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return false;
  const entry = value as Record<string, unknown>;
  return (
    typeof entry.id === "string" &&
    typeof entry.slug === "string" &&
    typeof entry.name === "string" &&
    typeof entry.minLevel === "number" &&
    typeof entry.maxLevel === "number" &&
    typeof entry.minRollLevel === "number" &&
    typeof entry.maxRollLevel === "number" &&
    typeof entry.hp === "number" &&
    typeof entry.damageMin === "number" &&
    typeof entry.damageMax === "number" &&
    typeof entry.armor === "number" &&
    typeof entry.critChance === "number" &&
    typeof entry.evadeChance === "number" &&
    ENEMY_IMAGES.some((image) => image.path === entry.imagePath) &&
    (entry.kind === undefined || (ENEMY_KINDS as readonly unknown[]).includes(entry.kind)) &&
    (entry.weaponImagePath === undefined ||
      entry.weaponImagePath === null ||
      ENEMY_WEAPON_IMAGES.some((image) => image.path === entry.weaponImagePath))
  );
}

export function validateEnemyInput(value: unknown): string[] {
  if (!isEnemyCreatureInput(value)) return ["Enemy payload is incomplete or invalid."];
  const input = value;
  const errors: string[] = [];

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(input.slug)) errors.push("Slug must contain lowercase letters, numbers, and hyphens only.");
  if (!input.name.trim()) errors.push("Name is required.");
  if (input.description.length > 1000) errors.push("Description cannot exceed 1000 characters.");
  if (!Number.isInteger(input.minLevel) || input.minLevel < 1) errors.push("Minimum level must be a positive whole number.");
  if (!Number.isInteger(input.maxLevel) || input.maxLevel < input.minLevel) errors.push("Maximum level must be a whole number at or above the minimum.");
  if (!Number.isInteger(input.hp) || input.hp < 1) errors.push("HP must be a positive whole number.");
  if (!Number.isInteger(input.damageMin) || input.damageMin < 0) errors.push("Minimum damage must be a non-negative whole number.");
  if (!Number.isInteger(input.damageMax) || input.damageMax < input.damageMin) errors.push("Maximum damage must be a whole number at or above minimum damage.");
  if (!Number.isInteger(input.armor) || input.armor < 0) errors.push("Armor must be a non-negative whole number.");
  if (!Number.isFinite(input.critChance) || input.critChance < 0 || input.critChance > 100) errors.push("Crit chance must be between 0 and 100.");
  if (!Number.isFinite(input.evadeChance) || input.evadeChance < 0 || input.evadeChance > 100) errors.push("Evade chance must be between 0 and 100.");
  if (!ENEMY_IMAGES.some((image) => image.path === input.imagePath)) errors.push("Select a supported enemy image.");
  if (input.weaponImagePath !== null && !ENEMY_WEAPON_IMAGES.some((image) => image.path === input.weaponImagePath)) {
    errors.push("Select a supported enemy weapon image.");
  }
  if (input.kind === "humanoid" && input.weaponImagePath === null) {
    errors.push("Humanoid enemies need an equipped weapon image.");
  }

  return errors;
}
