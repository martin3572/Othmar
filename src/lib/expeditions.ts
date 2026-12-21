import { Prisma } from "@prisma/client";
import type {
  ActiveExpedition,
  EnemyCreature,
  ExpeditionOffer,
  ExpeditionQueueEntry,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getInventory } from "@/lib/inventory";
import { deriveStats, type DerivedStats, equipmentToGearBonuses, totalsFromCharacter, weaponProfileFromEquipment } from "@/lib/items";
import { itemRelationsInclude, tooltipFromItem } from "@/lib/item-bonuses";
import { ENEMY_KINDS, isEnemyPoolEntry, type EnemyPoolEntry } from "@/lib/enemy-contracts";
import type { Rarity } from "@/lib/item-schema";
import {
  ashSealCostForRemainingSeconds,
  calculateExpeditionGold,
  EXPEDITION_DIFFICULTIES,
  type ActiveExpeditionDTO,
  type ExpeditionCombatEvent,
  type EnemyStatRanges,
  type ExpeditionDifficulty,
  type ExpeditionLootItem,
  type ExpeditionOfferDTO,
  type ExpeditionPageData,
  type ExpeditionPlayerSnapshot,
  type ExpeditionQueueState,
  type ExpeditionResult,
  type ExpeditionRewardPreview,
  type NumericRange,
  type PlannedExpeditionDTO,
  type RarityWeights,
} from "@/lib/expedition-contracts";
import {
  effectiveQuestLevel,
  isWorldLocationId,
  WORLD_LOCATIONS,
  type WorldLocationId,
} from "@/lib/world-locations";
import { addCharacterExperience } from "@/lib/progression";
import {
  BALANCE,
  FORMULA_VERSION,
  buildXpIdempotencyKey,
  computeXpGrant,
  createRng,
  simulateCombat,
  utcDayKey,
  type CombatantSnapshot,
} from "@/lib/game";

const INVENTORY_CAPACITY = 24;
const MAX_EXPEDITION_QUEUE = 3;
const RARITY_ORDER: readonly Rarity[] = ["basic", "common", "uncommon", "rare", "epic", "legendary"];

const DIFFICULTY_CONFIG: Record<
  ExpeditionDifficulty,
  { enemyMultiplier: number; rewardMultiplier: number; durationSec: number }
> = {
  easy: { enemyMultiplier: 0.7, rewardMultiplier: 0.7, durationSec: 5 * 60 },
  normal: { enemyMultiplier: 1, rewardMultiplier: 1, durationSec: 15 * 60 },
  hard: { enemyMultiplier: 1.35, rewardMultiplier: 1.5, durationSec: 30 * 60 },
  dangerous: { enemyMultiplier: 1.75, rewardMultiplier: 2.2, durationSec: 45 * 60 },
};

const BASE_RARITY_WEIGHTS: Record<ExpeditionDifficulty, Record<Rarity, number>> = {
  easy: { basic: 58, common: 31, uncommon: 9, rare: 2, epic: 0, legendary: 0 },
  normal: { basic: 35, common: 35, uncommon: 21, rare: 8, epic: 1, legendary: 0 },
  hard: { basic: 17, common: 29, uncommon: 30, rare: 17, epic: 6, legendary: 1 },
  dangerous: { basic: 7, common: 20, uncommon: 28, rare: 25, epic: 15, legendary: 5 },
};

const LOCATION_FLAVOR: Record<WorldLocationId, string> = {
  vesperfall: "Salt fog rolls over the harbor as a broken seal is found beneath the old tide stairs.",
  mirewatch: "A border patrol's last dispatch has surfaced in the reeds, its final line scratched away.",
  nullgard: "A sealed order changes hands beneath the keep while the watchfires burn low.",
  pit_of_oaths: "Fresh ash marks a trail below the oath-stones, where no witness claims to have stood.",
  sunken_vaults: "Water moves behind a sealed door in the vaults, though the lower halls have been dry for a century.",
  othmars_spire: "A new echo answers from the Spire, repeating a name no chronicle remembers.",
  cinderwall: "The northern watch has found a breach in the old wards, far below the battlements.",
  duskrend: "A fragment of a border map has emerged from the shattered ground, warm with an unfamiliar rune.",
  voidreach: "The anomaly's edge has shifted. Something beyond it is testing the old boundary.",
};

const OFFER_TITLES: Record<ExpeditionDifficulty, string> = {
  easy: "The Fading Trace",
  normal: "Seals Beneath the Ash",
  hard: "The Unanswered Patrol",
  dangerous: "Where Memory Breaks",
};

export class ExpeditionError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "ExpeditionError";
  }
}

export function isDifficulty(value: string): value is ExpeditionDifficulty {
  return EXPEDITION_DIFFICULTIES.some((difficulty) => difficulty === value);
}

function parseJson<T>(value: string): T {
  return JSON.parse(value) as T;
}

function rollBetween(min: number, max: number, seed: string): number {
  if (max <= min) return min;
  return createRng(seed).nextInt(Math.ceil(min), Math.floor(max));
}

function rollFloat(min: number, max: number, seed: string): number {
  return createRng(seed).nextFloat(min, max);
}

export function makeRange(center: number, minRatio: number, maxRatio: number, minValue = 1): NumericRange {
  return {
    min: Math.max(minValue, Math.floor(center * minRatio)),
    max: Math.max(minValue, Math.ceil(center * maxRatio)),
  };
}

export function buildRarityWeights(difficulty: ExpeditionDifficulty, level: number): RarityWeights {
  const levelScale = Math.min(Math.max(level, 1), 100) / 100;
  const adjusted = RARITY_ORDER.map((rarity, index) => {
    const levelFactor = 1 + levelScale * (index * 0.16 - 0.25);
    return BASE_RARITY_WEIGHTS[difficulty][rarity] * levelFactor;
  });
  const total = adjusted.reduce((sum, weight) => sum + weight, 0);
  const weights: RarityWeights = {};

  RARITY_ORDER.forEach((rarity, index) => {
    weights[rarity] = Math.round((adjusted[index] / total) * 1000) / 10;
  });

  return weights;
}

type ScaledEnemyStats = {
  hp: number;
  damageMin: number;
  damageMax: number;
  armor: number;
  critChance: number;
  evadeChance: number;
};

export function enemyPoolEntries(
  enemies: EnemyCreature[],
  effectiveLevel: number,
  levelBracket: { minLevel: number; maxLevel: number },
): EnemyPoolEntry[] {
  const minRollLevel = Math.max(levelBracket.minLevel, effectiveLevel - 1);
  const maxRollLevel = Math.min(levelBracket.maxLevel, effectiveLevel + 1);

  return enemies.flatMap((enemy) => {
    const minLevel = Math.max(minRollLevel, enemy.minLevel);
    const maxLevel = Math.min(maxRollLevel, enemy.maxLevel);
    if (minLevel > maxLevel) return [];
    const kind = ENEMY_KINDS.find((candidate) => candidate === enemy.kind);
    if (!kind) throw new Error(`Enemy ${enemy.id} has an invalid creature type.`);
    return [{
      id: enemy.id,
      slug: enemy.slug,
      name: enemy.name,
      kind,
      minLevel: enemy.minLevel,
      maxLevel: enemy.maxLevel,
      minRollLevel: minLevel,
      maxRollLevel: maxLevel,
      hp: enemy.hp,
      damageMin: enemy.damageMin,
      damageMax: enemy.damageMax,
      armor: enemy.armor,
      critChance: enemy.critChance,
      evadeChance: enemy.evadeChance,
      imagePath: enemy.imagePath,
      weaponImagePath: enemy.weaponImagePath,
    }];
  });
}

export function scaleEnemyStats(
  enemy: EnemyPoolEntry,
  level: number,
  tier: number,
  difficulty: ExpeditionDifficulty,
): ScaledEnemyStats {
  const config = DIFFICULTY_CONFIG[difficulty];
  const levelMultiplier = 1 + Math.max(0, level - 1) * 0.08;
  const locationMultiplier = 1 + (tier - 1) * 0.045;
  const multiplier = config.enemyMultiplier * locationMultiplier * levelMultiplier;
  const difficultyIndex = EXPEDITION_DIFFICULTIES.indexOf(difficulty);

  return {
    hp: Math.max(1, Math.round(enemy.hp * multiplier)),
    damageMin: Math.max(1, Math.round(enemy.damageMin * multiplier)),
    damageMax: Math.max(1, Math.round(enemy.damageMax * multiplier)),
    armor: Math.max(0, Math.round(enemy.armor * multiplier)),
    critChance: Math.min(100, Math.round((enemy.critChance + Math.max(0, level - 1) * 0.15 + difficultyIndex * 0.8) * 10) / 10),
    evadeChance: Math.min(75, Math.round((enemy.evadeChance + Math.max(0, level - 1) * 0.1 + difficultyIndex * 0.4) * 10) / 10),
  };
}

function rangeOf(values: number[]): NumericRange {
  return { min: Math.min(...values), max: Math.max(...values) };
}

export function buildEnemyRanges(
  pool: EnemyPoolEntry[],
  tier: number,
  difficulty: ExpeditionDifficulty,
): EnemyStatRanges {
  const possibleStats = pool.flatMap((enemy) => [
    scaleEnemyStats(enemy, enemy.minRollLevel, tier, difficulty),
    scaleEnemyStats(enemy, enemy.maxRollLevel, tier, difficulty),
  ]);
  return {
    hp: rangeOf(possibleStats.map((stats) => stats.hp)),
    damage: {
      min: Math.min(...possibleStats.map((stats) => stats.damageMin)),
      max: Math.max(...possibleStats.map((stats) => stats.damageMax)),
    },
    armor: rangeOf(possibleStats.map((stats) => stats.armor)),
    crit: rangeOf(possibleStats.map((stats) => stats.critChance)),
    evade: rangeOf(possibleStats.map((stats) => stats.evadeChance)),
  };
}

export function parseEnemyStatRanges(value: string): EnemyStatRanges {
  const ranges = parseJson<Partial<EnemyStatRanges>>(value);
  if (!ranges.damage || !ranges.hp || !ranges.armor || !ranges.crit) {
    throw new Error("Stored expedition enemy ranges are incomplete.");
  }
  return {
    damage: ranges.damage,
    hp: ranges.hp,
    armor: ranges.armor,
    crit: ranges.crit,
    evade: ranges.evade ?? { min: 0, max: 0 },
  };
}
export function buildRewardPreview(
  level: number,
  tier: number,
  difficulty: ExpeditionDifficulty,
  rarityWeights: RarityWeights,
): ExpeditionRewardPreview {
  const config = DIFFICULTY_CONFIG[difficulty];
  const locationMultiplier = 1 + (tier - 1) * 0.07;
  const rewardMultiplier = config.rewardMultiplier * locationMultiplier;
  const goldCenter = (7 + Math.max(1, level) * 4) * rewardMultiplier;
  const xpCenter = (12 + Math.max(1, level) * 7) * rewardMultiplier;
  const itemDropChance = Math.min(
    0.75,
    Math.round((0.07 + EXPEDITION_DIFFICULTIES.indexOf(difficulty) * 0.075 + level * 0.0015 + tier * 0.0025) * 1000) / 1000,
  );

  return {
    gold: makeRange(goldCenter, 0.85, 1.15),
    xp: makeRange(xpCenter, 0.85, 1.15),
    itemDropChance,
    rarityWeights,
  };
}

export function riskForEnemy(ranges: EnemyStatRanges, stats: DerivedStats): { label: string; ratio: number } {
  const average = (range: NumericRange) => (range.min + range.max) / 2;
  const enemyPower =
    average(ranges.hp) +
    average(ranges.damage) * 6 +
    average(ranges.armor) * 8 +
    average(ranges.crit) * 2 +
    average(ranges.evade) * 1.5;
  const playerPower = (stats.maxHp + stats.attack * 6 + stats.defense * 8) * 0.38;
  const ratio = Math.round((enemyPower / Math.max(1, playerPower)) * 100) / 100;

  if (ratio < 0.7) return { label: "Favorable", ratio };
  if (ratio < 1) return { label: "Even", ratio };
  if (ratio < 1.35) return { label: "High Risk", ratio };
  return { label: "Dire", ratio };
}

function offerToDTO(
  offer: ExpeditionOffer,
  stats: DerivedStats,
  scheduled: boolean,
): ExpeditionOfferDTO {
  if (!isDifficulty(offer.difficulty) || !isWorldLocationId(offer.locationId)) {
    throw new Error(`Invalid stored expedition offer: ${offer.id}`);
  }
  const enemyStatRanges = parseEnemyStatRanges(offer.enemyStatRangesJson);
  const rewardPreview = parseJson<ExpeditionRewardPreview>(offer.rewardPreviewJson);
  const risk = riskForEnemy(enemyStatRanges, stats);

  return {
    id: offer.id,
    locationId: offer.locationId,
    locationName: WORLD_LOCATIONS[offer.locationId].name,
    effectiveLevel: offer.effectiveLevel,
    scheduled,
    difficulty: offer.difficulty,
    title: offer.title,
    description: offer.description,
    durationSec: offer.durationSec,
    enemyStatRanges,
    rewardPreview,
    riskLabel: risk.label,
    riskRatio: risk.ratio,
    expiresAt: offer.expiresAt.toISOString(),
  };
}

function activeToDTO(expedition: ActiveExpedition): ActiveExpeditionDTO {
  if (!isDifficulty(expedition.difficulty) || !isWorldLocationId(expedition.locationId)) {
    throw new Error(`Invalid stored expedition: ${expedition.id}`);
  }
  if (expedition.status !== "active" && expedition.status !== "completed") {
    throw new Error(`Invalid open expedition status: ${expedition.status}`);
  }

  return {
    id: expedition.id,
    locationId: expedition.locationId,
    locationName: WORLD_LOCATIONS[expedition.locationId].name,
    difficulty: expedition.difficulty,
    title: expedition.title,
    description: expedition.description,
    status: expedition.status,
    startedAt: expedition.startedAt.toISOString(),
    endsAt: expedition.endsAt.toISOString(),
    durationSec: expedition.durationSec,
    enemyStatRanges: parseEnemyStatRanges(expedition.enemyStatRangesJson),
    rewardPreview: parseJson<ExpeditionRewardPreview>(expedition.rewardPreviewJson),
    result: expedition.resultJson ? parseJson<ExpeditionResult>(expedition.resultJson) : null,
  };
}

function plannedToDTO(entry: ExpeditionQueueEntry): PlannedExpeditionDTO {
  if (!isDifficulty(entry.difficulty) || !isWorldLocationId(entry.locationId)) {
    throw new Error(`Invalid queued expedition: ${entry.id}`);
  }

  return {
    id: entry.id,
    locationId: entry.locationId,
    locationName: WORLD_LOCATIONS[entry.locationId].name,
    difficulty: entry.difficulty,
    title: entry.title,
    description: entry.description,
    queuePosition: entry.queuePosition,
    startsAt: entry.startsAt.toISOString(),
    endsAt: entry.endsAt.toISOString(),
    durationSec: entry.durationSec,
    enemyStatRanges: parseEnemyStatRanges(entry.enemyStatRangesJson),
    rewardPreview: parseJson<ExpeditionRewardPreview>(entry.rewardPreviewJson),
  };
}

async function getPlayerStats(characterId: string): Promise<DerivedStats> {
  const inventory = await getInventory(characterId);
  return deriveStats(inventory.character, inventory.equipment);
}

async function generateOffers(
  characterId: string,
  locationId: WorldLocationId,
  effectiveLevel: number,
  levelBracket: { minLevel: number; maxLevel: number },
  stats: DerivedStats,
  scheduledOfferIds: Set<string>,
): Promise<ExpeditionOfferDTO[]> {
  const now = new Date();
  const cycleStart = new Date(Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate(),
    now.getUTCHours(),
  ));
  const expiresAt = new Date(cycleStart.getTime() + 60 * 60 * 1000);
  const cycleKey = cycleStart.toISOString().slice(0, 13);
  const location = WORLD_LOCATIONS[locationId];
  const minRollLevel = Math.max(levelBracket.minLevel, effectiveLevel - 1);
  const maxRollLevel = Math.min(levelBracket.maxLevel, effectiveLevel + 1);
  const enemyPool = enemyPoolEntries(
    await prisma.enemyCreature.findMany({
      where: {
        locationId,
        isActive: true,
        minLevel: { lte: maxRollLevel },
        maxLevel: { gte: minRollLevel },
      },
      orderBy: { slug: "asc" },
    }),
    effectiveLevel,
    levelBracket,
  );
  if (enemyPool.length === 0) {
    throw new ExpeditionError(
      "NO_ENEMIES_AVAILABLE",
      `No active enemies are configured for ${location.name} near level ${effectiveLevel}.`,
      409,
    );
  }
  const enemyPoolJson = JSON.stringify(enemyPool);
  const rows = await Promise.all(
    EXPEDITION_DIFFICULTIES.map(async (difficulty) => {
      const rarityWeights = buildRarityWeights(difficulty, effectiveLevel);
      const enemyStatRanges = buildEnemyRanges(enemyPool, location.tier, difficulty);
      const rewardPreview = buildRewardPreview(effectiveLevel, location.tier, difficulty, rarityWeights);
      const title = `${OFFER_TITLES[difficulty]} ┬Ě ${location.name}`;
      const description = LOCATION_FLAVOR[locationId];

      return prisma.expeditionOffer.upsert({
        where: {
          characterId_locationId_effectiveLevel_cycleKey_difficulty: {
            characterId,
            locationId,
            effectiveLevel,
            cycleKey,
            difficulty,
          },
        },
        update: {
          enemyStatRangesJson: JSON.stringify(enemyStatRanges),
          enemyPoolJson,
        },
        create: {
          characterId,
          locationId,
          effectiveLevel,
          cycleKey,
          difficulty,
          title,
          description,
          durationSec: DIFFICULTY_CONFIG[difficulty].durationSec,
          enemyStatRangesJson: JSON.stringify(enemyStatRanges),
          enemyPoolJson,
          rewardPreviewJson: JSON.stringify(rewardPreview),
          rarityWeightsJson: JSON.stringify(rarityWeights),
          itemDropChance: rewardPreview.itemDropChance,
          expiresAt,
        },
      });
    }),
  );

  return rows.map((row) => offerToDTO(row, stats, scheduledOfferIds.has(row.id)));
}

async function getOfferContext(characterId: string) {
  const character = await prisma.character.findUnique({ where: { id: characterId } });
  if (!character) throw new ExpeditionError("CHARACTER_NOT_FOUND", "Character not found.", 404);
  if (!isWorldLocationId(character.currentLocationId)) {
    throw new Error(`Character ${character.id} has an invalid current location.`);
  }
  const locationId = character.currentLocationId;

  const config = await prisma.locationQuestConfig.findUnique({
    where: { locationId },
  });
  const isQuestHub = Boolean(config?.isQuestHub && config.unlockedByDefault);
  const effectiveLevel = isQuestHub && config
    ? effectiveQuestLevel(character.level, config)
    : null;

  return {
    character,
    locationId,
    config,
    isQuestHub,
    effectiveLevel,
    currentLocationName: WORLD_LOCATIONS[character.currentLocationId].name,
  };
}

async function scheduledOfferIds(characterId: string): Promise<Set<string>> {
  const [active, planned] = await Promise.all([
    prisma.activeExpedition.findUnique({
      where: { openCharacterId: characterId },
      select: { offerId: true },
    }),
    prisma.expeditionQueueEntry.findMany({
      where: { characterId },
      select: { offerId: true },
    }),
  ]);
  return new Set([...(active ? [active.offerId] : []), ...planned.map((entry) => entry.offerId)]);
}

async function offersForCharacter(
  characterId: string,
  locationId: WorldLocationId,
  effectiveLevel: number | null,
  levelBracket: { minLevel: number; maxLevel: number } | null,
  stats: DerivedStats,
  availableQueueSlots: number,
): Promise<ExpeditionOfferDTO[]> {
  if (effectiveLevel === null || availableQueueSlots === 0) return [];
  if (!levelBracket) throw new Error(`Missing quest level bracket for ${locationId}.`);
  return generateOffers(
    characterId,
    locationId,
    effectiveLevel,
    levelBracket,
    stats,
    await scheduledOfferIds(characterId),
  );
}

export async function getExpeditionOffers(characterId: string) {
  const queue = await advanceExpeditionQueue(characterId);
  const [context, playerStats] = await Promise.all([
    getOfferContext(characterId),
    getPlayerStats(characterId),
  ]);
  const offers = await offersForCharacter(
    characterId,
    context.locationId,
    context.effectiveLevel,
    context.config ? { minLevel: context.config.minLevel, maxLevel: context.config.maxLevel } : null,
    playerStats,
    queue.availableQueueSlots,
  );

  return {
    ...queue,
    offers,
    playerStats,
    currentLocationName: context.currentLocationName,
    levelBracket: context.config
      ? { minLevel: context.config.minLevel, maxLevel: context.config.maxLevel }
      : null,
    effectiveLevel: context.effectiveLevel,
    isQuestHub: context.isQuestHub,
  };
}

export async function getExpeditionPageData(characterId: string): Promise<ExpeditionPageData> {
  const queue = await advanceExpeditionQueue(characterId);
  const [context, playerStats] = await Promise.all([
    getOfferContext(characterId),
    getPlayerStats(characterId),
  ]);
  const offers = await offersForCharacter(
    characterId,
    context.locationId,
    context.effectiveLevel,
    context.config ? { minLevel: context.config.minLevel, maxLevel: context.config.maxLevel } : null,
    playerStats,
    queue.availableQueueSlots,
  );

  return {
    ...queue,
    offers,
    playerStats,
    currentLocationName: context.currentLocationName,
    levelBracket: context.config
      ? { minLevel: context.config.minLevel, maxLevel: context.config.maxLevel }
      : null,
    effectiveLevel: context.effectiveLevel,
    isQuestHub: context.isQuestHub,
  };
}

export async function getExpeditionQueueState(characterId: string): Promise<ExpeditionQueueState> {
  return advanceExpeditionQueue(characterId);
}

export async function acknowledgeExpeditionResult(
  characterId: string,
  expeditionId: string,
): Promise<void> {
  const expedition = await prisma.activeExpedition.findFirst({
    where: {
      id: expeditionId,
      characterId,
      status: "claimed",
      resultJson: { not: null },
    },
    select: { resultAcknowledgedAt: true },
  });
  if (!expedition) {
    throw new ExpeditionError("EXPEDITION_RESULT_NOT_FOUND", "Completed expedition result not found.", 404);
  }
  if (expedition.resultAcknowledgedAt) return;

  await prisma.activeExpedition.updateMany({
    where: {
      id: expeditionId,
      characterId,
      status: "claimed",
      resultJson: { not: null },
      resultAcknowledgedAt: null,
    },
    data: { resultAcknowledgedAt: new Date() },
  });
}

export async function scheduleExpedition(characterId: string, offerId: string) {
  const now = new Date();
  await advanceExpeditionQueue(characterId, now);

  try {
    return await prisma.$transaction(async (tx) => {
      const character = await tx.character.findUnique({ where: { id: characterId } });
      if (!character) throw new ExpeditionError("CHARACTER_NOT_FOUND", "Character not found.", 404);
      if (!isWorldLocationId(character.currentLocationId)) {
        throw new Error(`Character ${character.id} has an invalid current location.`);
      }

      const active = await tx.activeExpedition.findUnique({
        where: { openCharacterId: characterId },
        select: { id: true },
      });
      if (active) {
        throw new ExpeditionError(
          "EXPEDITION_ALREADY_ACTIVE",
          "You cannot schedule an expedition while a journey is in progress.",
          409,
        );
      }

      const planned = await tx.expeditionQueueEntry.findMany({
        where: { characterId },
        select: { id: true, offerId: true, queuePosition: true },
        orderBy: { queuePosition: "asc" },
      });
      if (planned.length >= MAX_EXPEDITION_QUEUE) {
        throw new ExpeditionError(
          "EXPEDITION_QUEUE_FULL",
          `You can schedule up to ${MAX_EXPEDITION_QUEUE} expeditions before starting the journey.`,
          409,
        );
      }

      if (planned.some((entry) => entry.offerId === offerId)) {
        throw new ExpeditionError("OFFER_ALREADY_SCHEDULED", "That expedition is already scheduled.", 409);
      }

      const config = await tx.locationQuestConfig.findUnique({
        where: { locationId: character.currentLocationId },
      });
      if (!config?.isQuestHub || !config.unlockedByDefault) {
        throw new ExpeditionError("LOCATION_NOT_QUEST_HUB", "There are no available expeditions at this location.", 409);
      }
      const effectiveLevel = effectiveQuestLevel(character.level, config);
      const offer = await tx.expeditionOffer.findFirst({
        where: {
          id: offerId,
          characterId,
          locationId: character.currentLocationId,
          effectiveLevel,
          expiresAt: { gt: now },
        },
      });
      if (!offer) {
        throw new ExpeditionError("OFFER_UNAVAILABLE", "That expedition offer has expired or is no longer available.", 409);
      }

      await tx.expeditionQueueEntry.create({
        data: {
          characterId,
          offerId: offer.id,
          locationId: offer.locationId,
          difficulty: offer.difficulty,
          title: offer.title,
          description: offer.description,
          queuePosition: planned.length + 1,
          startsAt: now,
          endsAt: new Date(now.getTime() + offer.durationSec * 1000),
          durationSec: offer.durationSec,
          enemyStatRangesJson: offer.enemyStatRangesJson,
          rewardPreviewJson: offer.rewardPreviewJson,
        },
      });
      return readQueueState(characterId, tx);
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new ExpeditionError(
        "EXPEDITION_QUEUE_CHANGED",
        "Your expedition schedule changed. Refresh the Watchpost Board and try again.",
        409,
      );
    }
    throw error;
  }
}

export function rollRange(range: NumericRange, seed: string): number {
  return rollBetween(range.min, range.max, `${seed}:range`);
}

/**
 * Turn-based 1:1 combat backed by the level-agnostic server engine.
 * Enemy level/tier/difficulty scaling is applied only to the enemy snapshot;
 * level never enters combat formulas.
 */
export function rollBattle(args: {
  pool: EnemyPoolEntry[];
  inventory: Awaited<ReturnType<typeof getInventory>>;
  tier: number;
  difficulty: ExpeditionDifficulty;
  seed: string;
}): {
  victory: boolean;
  rounds: number;
  enemy: ExpeditionResult["enemy"];
  combatEvents: ExpeditionCombatEvent[];
  combatLog: string[];
  resultJson: ReturnType<typeof simulateCombat>;
} {
  const { pool, inventory, tier, difficulty, seed } = args;
  if (pool.length === 0) throw new Error("Cannot resolve an expedition without an eligible enemy.");

  const rng = createRng(`${seed}:enemy`);
  const selected = rng.pick(pool);
  const level = rng.nextInt(selected.minRollLevel, selected.maxRollLevel);
  const scaled = scaleEnemyStats(selected, level, tier, difficulty);

  const player: CombatantSnapshot = {
    id: "player",
    name: inventory.character.name,
    totals: totalsFromCharacter(inventory.character),
    gear: equipmentToGearBonuses(inventory.equipment),
    weapon: weaponProfileFromEquipment(inventory.equipment),
  };

  const enemyClass = selected.kind === "humanoid" ? "melee" : "ranged";
  const enemy: CombatantSnapshot = {
    id: selected.id,
    name: selected.name,
    totals: {
      strength: 10,
      agility: 10,
      intelligence: 10,
      endurance: 10,
      luck: 10,
    },
    gear: { hpBonus: 0, defenseBonus: 0, attackBonus: 0, critBonus: 0, evasionBonus: 0 },
    weapon: {
      damageMin: scaled.damageMin,
      damageMax: scaled.damageMax,
      damageType: selected.kind === "humanoid" ? "slash" : "pierce",
      critChance: scaled.critChance / 100,
    },
    override: {
      maxHp: scaled.hp,
      attackMin: scaled.damageMin,
      attackMax: scaled.damageMax,
      defense: scaled.armor,
      critChance: Math.min(scaled.critChance / 100, BALANCE.COMBAT.critCap),
      evasionChance: Math.min(scaled.evadeChance / 100, BALANCE.COMBAT.evadeCap),
      armorPenetration: 0,
      enduranceDr: 0,
      combatClass: enemyClass,
    },
  };

  const result = simulateCombat({ seed, player, enemy });
  return {
    victory: result.victory,
    rounds: result.rounds,
    enemy: {
      level,
      name: selected.name,
      imagePath: selected.imagePath,
      damageMin: scaled.damageMin,
      damageMax: scaled.damageMax,
      hp: scaled.hp,
      armor: scaled.armor,
      crit: scaled.critChance,
      evade: scaled.evadeChance,
      kind: selected.kind ?? "beast",
      weaponImagePath: selected.weaponImagePath ?? null,
    },
    combatEvents: result.combatEvents as ExpeditionCombatEvent[],
    combatLog: result.combatLog,
    resultJson: result,
  };
}

export function rollByWeight<T extends string>(entries: { key: T; weight: number }[], seed: string): T | null {
  const available = entries.filter((entry) => entry.weight > 0);
  const total = available.reduce((sum, entry) => sum + entry.weight, 0);
  if (total <= 0) return null;

  let roll = rollFloat(0, total, seed);
  for (const entry of available) {
    roll -= entry.weight;
    if (roll <= 0) return entry.key;
  }
  return available[available.length - 1]?.key ?? null;
}

export function rollRarity(weights: RarityWeights, seed: string): Rarity | null {
  return rollByWeight(
    RARITY_ORDER.map((rarity) => ({ key: rarity, weight: weights[rarity] ?? 0 })),
    seed,
  );
}

export function sourceMatchesConditions(
  source: { conditionsJson: string },
  level: number,
  difficulty: ExpeditionDifficulty,
): boolean {
  const parsed: unknown = JSON.parse(source.conditionsJson);
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Loot source conditions must be a JSON object.");
  }
  const conditions = parsed as Record<string, unknown>;
  if (typeof conditions.minLevel === "number" && level < conditions.minLevel) return false;
  if (typeof conditions.maxLevel === "number" && level > conditions.maxLevel) return false;
  if (Array.isArray(conditions.difficulties) && !conditions.difficulties.includes(difficulty)) return false;
  return true;
}

type LootCandidate = Prisma.LootSourceGetPayload<{
  include: { item: { include: typeof itemRelationsInclude } };
}>;

export function pickLootSource(
  candidates: LootCandidate[],
  weights: RarityWeights,
  seed: string,
): LootCandidate | null {
  const targetRarity = rollRarity(weights, `${seed}:rarity`);
  if (!targetRarity) return null;

  const targetIndex = RARITY_ORDER.indexOf(targetRarity);
  for (let index = targetIndex; index >= 0; index -= 1) {
    const matching = candidates.filter((candidate) => candidate.item.rarity === RARITY_ORDER[index]);
    if (matching.length) {
      const selectedId = rollByWeight(
        matching.map((candidate) => ({
          key: candidate.id,
          weight: Math.max(candidate.dropChance, 0.001),
        })),
        `${seed}:source:${RARITY_ORDER[index]}`,
      );
      return matching.find((candidate) => candidate.id === selectedId) ?? null;
    }
  }

  const fallback = rollByWeight(
    candidates.map((candidate) => ({
      key: candidate.id,
      weight: Math.max(candidate.dropChance, 0.001),
    })),
    `${seed}:fallback`,
  );
  return candidates.find((candidate) => candidate.id === fallback) ?? null;
}

async function grantDrop(
  tx: Prisma.TransactionClient,
  characterId: string,
  locationId: WorldLocationId,
  level: number,
  difficulty: ExpeditionDifficulty,
  rewardPreview: ExpeditionRewardPreview,
  seed: string,
): Promise<{ items: ExpeditionLootItem[]; inventoryFull: boolean }> {
  if (rollFloat(0, 1, `${seed}:drop-roll`) >= rewardPreview.itemDropChance) {
    return { items: [], inventoryFull: false };
  }

  const sources = await tx.lootSource.findMany({
    where: {
      sourceType: { in: ["enemy", "chest", "node", "quest", "event"] },
      OR: [{ biomeOrLocationId: locationId }, { biomeOrLocationId: null }],
      item: { status: "published" },
    },
    include: { item: { include: itemRelationsInclude } },
  });
  const candidates = sources.filter(
    (source) =>
      source.item.requiredLevel <= level &&
      sourceMatchesConditions(source, level, difficulty),
  );
  const source = pickLootSource(candidates, rewardPreview.rarityWeights, `${seed}:loot`);
  if (!source) return { items: [], inventoryFull: false };

  const inventoryRows = await tx.inventoryItem.findMany({
    where: { characterId },
    include: { item: { select: { inventorySlots: true } }, equippedSlot: true },
  });
  const usedSlots = inventoryRows
    .filter((row) => row.equippedSlot === null)
    .reduce((sum, row) => sum + row.item.inventorySlots, 0);
  const itemSlots = Math.max(1, source.item.inventorySlots);
  const remainingSlots = Math.max(0, INVENTORY_CAPACITY - usedSlots);
  const availableQuantity = Math.floor(remainingSlots / itemSlots);
  if (availableQuantity < 1) return { items: [], inventoryFull: true };

  const quantity = Math.min(
    availableQuantity,
    rollBetween(Math.max(1, source.minQty), Math.max(1, source.maxQty), `${seed}:quantity`),
  );
  await tx.inventoryItem.createMany({
    data: Array.from({ length: quantity }, () => ({
      characterId,
      itemId: source.itemId,
    })),
  });

  return {
    items: [{
      itemId: source.itemId,
      name: source.item.name,
      rarity: source.item.rarity,
      quantity,
      iconUrl: source.item.iconUrl,
      cardArtUrl: source.item.cardArtUrl,
      tooltip: tooltipFromItem(source.item),
    }],
    inventoryFull: false,
  };
}

async function expeditionGoldBonusPercent(
  tx: Prisma.TransactionClient,
  characterId: string,
): Promise<number> {
  const equippedItems = await tx.inventoryItem.findMany({
    where: { characterId, equippedSlot: { isNot: null } },
    select: {
      item: {
        select: {
          modifiers: {
            where: {
              statKey: "gold_gain_pct",
              valueType: "percent_add",
              scope: "expedition",
            },
            select: { value: true },
          },
        },
      },
    },
  });
  return equippedItems.reduce(
    (total, row) => total + row.item.modifiers.reduce((sum, modifier) => sum + modifier.value, 0),
    0,
  );
}

type ActiveExpeditionWithOffer = Prisma.ActiveExpeditionGetPayload<{
  include: { offer: true };
}>;

async function enemyPoolForOffer(
  tx: Prisma.TransactionClient,
  expedition: ActiveExpeditionWithOffer,
): Promise<EnemyPoolEntry[]> {
  const savedPool: unknown = parseJson<unknown>(expedition.offer.enemyPoolJson);
  if (!Array.isArray(savedPool) || !savedPool.every(isEnemyPoolEntry)) {
    throw new Error(`Invalid enemy pool for offer ${expedition.offerId}.`);
  }
  if (savedPool.length > 0) return savedPool;

  if (!isWorldLocationId(expedition.locationId)) {
    throw new Error(`Invalid location for expedition ${expedition.id}.`);
  }
  const locationId = expedition.locationId;

  const config = await tx.locationQuestConfig.findUnique({
    where: { locationId },
  });
  if (!config) throw new Error(`Missing quest level bracket for ${locationId}.`);
  const enemies = await tx.enemyCreature.findMany({
    where: {
      locationId,
      isActive: true,
      minLevel: { lte: Math.min(config.maxLevel, expedition.offer.effectiveLevel + 1) },
      maxLevel: { gte: Math.max(config.minLevel, expedition.offer.effectiveLevel - 1) },
    },
    orderBy: { slug: "asc" },
  });
  const pool = enemyPoolEntries(enemies, expedition.offer.effectiveLevel, config);
  if (pool.length === 0) {
    throw new ExpeditionError(
      "NO_ENEMIES_AVAILABLE",
      `No active enemies are configured for ${WORLD_LOCATIONS[locationId].name}.`,
      409,
    );
  }
  return pool;
}

async function resolveExpeditionInTransaction(
  tx: Prisma.TransactionClient,
  expedition: ActiveExpeditionWithOffer,
  inventory: Awaited<ReturnType<typeof getInventory>>,
  now: Date,
): Promise<ExpeditionResult> {
  const difficulty = expedition.difficulty;
  const locationId = expedition.locationId;
  if (!isDifficulty(difficulty) || !isWorldLocationId(locationId)) {
    throw new Error(`Invalid stored expedition: ${expedition.id}`);
  }

  const idempotencyKey = buildXpIdempotencyKey("expedition", expedition.characterId, expedition.id);
  const existingGrant = await tx.xpGrant.findUnique({ where: { idempotencyKey } });
  if (existingGrant) {
    if (expedition.resultJson) return parseJson<ExpeditionResult>(expedition.resultJson);
    throw new ExpeditionError("EXPEDITION_ALREADY_RESOLVED", "This expedition has already been resolved.", 409);
  }

  const lock = await tx.activeExpedition.updateMany({
    where: {
      id: expedition.id,
      characterId: expedition.characterId,
      openCharacterId: expedition.characterId,
      status: { in: ["active", "completed"] },
      endsAt: { lte: now },
    },
    data: { status: "claimed", openCharacterId: null },
  });
  if (lock.count !== 1) {
    if (expedition.resultJson) return parseJson<ExpeditionResult>(expedition.resultJson);
    throw new ExpeditionError("EXPEDITION_ALREADY_RESOLVED", "This expedition has already been resolved.", 409);
  }

  const character = await tx.character.findUniqueOrThrow({
    where: { id: expedition.characterId },
    select: {
      level: true,
      xp: true,
      unspentStatPoints: true,
      xpDailyEarned: true,
      xpDailyDate: true,
      winStreak: true,
    },
  });
  const playerStats = deriveStats(inventory.character, inventory.equipment);
  const rewardPreview = parseJson<ExpeditionRewardPreview>(expedition.rewardPreviewJson);
  const enemyPool = await enemyPoolForOffer(tx, expedition);
  const seed = `${expedition.characterId}:${expedition.id}:${expedition.offerId}:${FORMULA_VERSION}`;
  const battle = rollBattle({
    pool: enemyPool,
    inventory,
    tier: WORLD_LOCATIONS[locationId].tier,
    difficulty,
    seed,
  });

  // Gold keeps the legacy outcome scale; XP outcome handling belongs to computeXpGrant.
  const rewardScale = battle.victory ? 1 : BALANCE.XP_RULES.lossRatio;
  const rolledGoldBase = Math.max(1, Math.floor(rollRange(rewardPreview.gold, `${seed}:gold`) * rewardScale));
  const goldBonusPct = await expeditionGoldBonusPercent(tx, expedition.characterId);
  const goldBreakdown = calculateExpeditionGold(rolledGoldBase, goldBonusPct);
  const awardedGold = goldBreakdown.gold;
  const baseXp = Math.max(1, Math.floor(rollRange(rewardPreview.xp, `${seed}:xp`)));
  const currentDailyXp = character.xpDailyDate === utcDayKey(now) ? character.xpDailyEarned : 0;
  const xpGrantCalc = computeXpGrant({
    source: "expedition",
    sourceId: expedition.id,
    characterId: expedition.characterId,
    baseXp,
    outcome: battle.victory ? "win" : "loss",
    playerRating: powerRating(playerStats),
    opponentRating: enemyPowerRating(battle.enemy),
    winStreak: battle.victory ? character.winStreak : 0,
    sameOpponentFightsLast24h: await countRecentSameOpponentFights(
      tx,
      expedition.characterId,
      battle.enemy.name,
      now,
    ),
    dailyXpEarned: currentDailyXp,
    now,
  });

  const grantedXp = xpGrantCalc.grantedXp;
  const progress = addCharacterExperience(character.level, character.xp, grantedXp);
  const unspentStatPointsAfter = character.unspentStatPoints + progress.statPointsAwarded;
  const dailyEarnedAfter = currentDailyXp + grantedXp;

  // Claim the idempotency key before any inventory/gold side effects.
  let grant;
  try {
    grant = await tx.xpGrant.create({
      data: {
        characterId: expedition.characterId,
        sourceType: "expedition",
        sourceId: expedition.id,
        idempotencyKey: xpGrantCalc.idempotencyKey,
        formulaVersion: xpGrantCalc.formulaVersion,
        xpBefore: character.xp,
        xpAfter: progress.xp,
        levelBefore: character.level,
        levelAfter: progress.level,
        xpGranted: grantedXp,
        xpToNextAfter: progress.xpToNext,
        modifiersJson: JSON.stringify(xpGrantCalc.modifiers),
        metadataJson: JSON.stringify({
          seed,
          difficulty,
          enemy: battle.enemy.name,
          outcome: battle.victory ? "win" : "loss",
          baseXp,
        }),
      },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      // Throw to roll back the transaction (including the claim lock) if a concurrent resolver won.
      throw new ExpeditionError("EXPEDITION_ALREADY_RESOLVED", "This expedition has already been resolved.", 409);
    }
    throw error;
  }

  const drop = await grantDrop(
    tx,
    expedition.characterId,
    locationId,
    expedition.offer.effectiveLevel,
    difficulty,
    rewardPreview,
    seed,
  );
  const weapon = inventory.equipment.weapon;
  const player: ExpeditionPlayerSnapshot = {
    name: inventory.character.name,
    race: inventory.character.race,
    appearance: inventory.character.appearance,
    maxHp: playerStats.maxHp,
    attack: playerStats.attack,
    weaponName: weapon?.name ?? null,
    weaponImagePath:
      weapon?.iconPath || weapon?.cardArtPath || "/assets/weapons/axe1.png",
  };
  const result: ExpeditionResult = {
    victory: battle.victory,
    rounds: battle.rounds,
    inventoryFull: drop.inventoryFull,
    player,
    enemy: battle.enemy,
    combatEvents: battle.combatEvents,
    combatLog: battle.combatLog,
    rewards: {
      gold: awardedGold,
      goldBase: goldBreakdown.base,
      goldBonus: goldBreakdown.bonus,
      goldBonusPct: goldBreakdown.goldGainPct,
      xp: grantedXp,
      xpToNext: progress.xpToNext,
      levelBefore: character.level,
      levelAfter: progress.level,
      xpBefore: character.xp,
      xpAfter: progress.xp,
      statPointsAwarded: progress.statPointsAwarded,
      unspentStatPointsAfter,
      items: drop.items,
    },
  };

  await tx.combatLog.create({
    data: {
      characterId: expedition.characterId,
      xpGrantId: grant.id,
      sourceType: "expedition",
      sourceId: expedition.id,
      formulaVersion: FORMULA_VERSION,
      seed,
      victory: battle.victory,
      playerSnapshotJson: JSON.stringify({
        character: inventory.character,
        totals: totalsFromCharacter(inventory.character),
        gear: equipmentToGearBonuses(inventory.equipment),
        weapon: weaponProfileFromEquipment(inventory.equipment),
        derived: playerStats,
      }),
      enemySnapshotJson: JSON.stringify({
        enemy: battle.enemy,
        combatant: battle.resultJson.enemy,
      }),
      combatLogJson: JSON.stringify(battle.combatLog),
      resultJson: JSON.stringify(battle.resultJson),
    },
  });

  await tx.character.update({
    where: { id: expedition.characterId },
    data: {
      gold: { increment: awardedGold },
      level: progress.level,
      xp: progress.xp,
      xpDailyEarned: dailyEarnedAfter,
      xpDailyDate: utcDayKey(now),
      winStreak: battle.victory ? character.winStreak + 1 : 0,
      unspentStatPoints: unspentStatPointsAfter,
    },
  });
  await tx.activeExpedition.update({
    where: { id: expedition.id },
    data: {
      resultJson: JSON.stringify(result),
      resolvedAt: now,
      seed,
      formulaVersion: FORMULA_VERSION,
    },
  });
  return result;
}

export function powerRating(stats: DerivedStats): number {
  return Math.max(1, Math.round((stats.maxHp + stats.attack * 6 + stats.defense * 8) * 0.38));
}

export function enemyPowerRating(enemy: ExpeditionResult["enemy"]): number {
  const averageDamage = (enemy.damageMin + enemy.damageMax) / 2;
  return Math.max(1, Math.round((enemy.hp + averageDamage * 6 + enemy.armor * 8) * 0.38));
}

async function countRecentSameOpponentFights(
  tx: Prisma.TransactionClient,
  characterId: string,
  opponentName: string,
  now: Date,
): Promise<number> {
  const rows = await tx.xpGrant.findMany({
    where: {
      characterId,
      sourceType: "expedition",
      createdAt: {
        gte: new Date(now.getTime() - BALANCE.XP_RULES.sameOpponentWindowHours * 60 * 60 * 1000),
      },
    },
    select: { metadataJson: true },
  });
  return rows.filter((row) => {
    try {
      const metadata = parseJson<{ enemy?: string }>(row.metadataJson ?? "{}");
      return metadata.enemy === opponentName;
    } catch {
      return false;
    }
  }).length;
}

async function readQueueState(
  characterId: string,
  tx: Prisma.TransactionClient,
): Promise<ExpeditionQueueState> {
  const [active, planned, character, pendingResults] = await Promise.all([
    tx.activeExpedition.findUnique({
      where: { openCharacterId: characterId },
    }),
    tx.expeditionQueueEntry.findMany({
      where: { characterId },
      orderBy: { queuePosition: "asc" },
    }),
    tx.character.findUnique({
      where: { id: characterId },
      select: { ashSeals: true },
    }),
    tx.activeExpedition.findMany({
      where: {
        characterId,
        status: "claimed",
        resultJson: { not: null },
        resultAcknowledgedAt: null,
      },
      orderBy: { createdAt: "asc" },
    }),
  ]);
  if (!character) throw new ExpeditionError("CHARACTER_NOT_FOUND", "Character not found.", 404);
  const queueCount = (active ? 1 : 0) + planned.length;

  return {
    serverTime: new Date().toISOString(),
    active: active ? activeToDTO(active) : null,
    planned: planned.map(plannedToDTO),
    completedExpeditions: pendingResults.map((expedition) => {
      if (!isDifficulty(expedition.difficulty) || !expedition.resultJson) {
        throw new Error(`Invalid completed expedition: ${expedition.id}`);
      }
      return {
        id: expedition.id,
        title: expedition.title,
        difficulty: expedition.difficulty,
        result: parseJson<ExpeditionResult>(expedition.resultJson),
      };
    }),
    queueCount,
    availableQueueSlots: active ? 0 : Math.max(0, MAX_EXPEDITION_QUEUE - planned.length),
    ashSeals: character.ashSeals,
  };
}

export async function advanceExpeditionQueue(
  characterId: string,
  now = new Date(),
): Promise<ExpeditionQueueState> {
  const current = await prisma.activeExpedition.findUnique({
    where: { openCharacterId: characterId },
    select: { endsAt: true },
  });
  if (!current || current.endsAt > now) {
    return prisma.$transaction((tx) => readQueueState(characterId, tx));
  }

  const inventory = await getInventory(characterId);
  try {
    return await prisma.$transaction(async (tx) => {
      let active = await tx.activeExpedition.findUnique({
        where: { openCharacterId: characterId },
        include: { offer: true },
      });

      for (let processed = 0; active && active.endsAt <= now && processed < MAX_EXPEDITION_QUEUE; processed += 1) {
        await resolveExpeditionInTransaction(tx, active, inventory, now);
        if (!isDifficulty(active.difficulty)) throw new Error(`Invalid stored expedition: ${active.id}`);
        const next = await tx.expeditionQueueEntry.findFirst({
          where: { characterId },
          orderBy: { queuePosition: "asc" },
        });
        if (!next) {
          active = null;
          break;
        }
        if (next.startsAt > now) {
          throw new Error(`Queued expedition ${next.id} starts after the preceding run ended.`);
        }

        active = await tx.activeExpedition.create({
          data: {
            characterId,
            offerId: next.offerId,
            locationId: next.locationId,
            difficulty: next.difficulty,
            title: next.title,
            description: next.description,
            status: "active",
            startedAt: next.startsAt,
            endsAt: next.endsAt,
            durationSec: next.durationSec,
            enemyStatRangesJson: next.enemyStatRangesJson,
            rewardPreviewJson: next.rewardPreviewJson,
            openCharacterId: characterId,
          },
          include: { offer: true },
        });
        await tx.expeditionQueueEntry.delete({ where: { id: next.id } });
        await tx.expeditionQueueEntry.updateMany({
          where: { characterId, queuePosition: { gt: next.queuePosition } },
          data: { queuePosition: { decrement: 1 } },
        });
      }

      return readQueueState(characterId, tx);
    });
  } catch (error) {
    if (!(error instanceof ExpeditionError) || error.code !== "EXPEDITION_ALREADY_RESOLVED") {
      throw error;
    }
    return prisma.$transaction((tx) => readQueueState(characterId, tx));
  }
}

async function startNextQueuedExpeditionNow(
  tx: Prisma.TransactionClient,
  characterId: string,
  now: Date,
): Promise<void> {
  const next = await tx.expeditionQueueEntry.findFirst({
    where: { characterId },
    orderBy: { queuePosition: "asc" },
  });
  if (!next) return;

  const endsAt = new Date(now.getTime() + next.durationSec * 1000);
  await tx.activeExpedition.create({
    data: {
      characterId,
      offerId: next.offerId,
      locationId: next.locationId,
      difficulty: next.difficulty,
      title: next.title,
      description: next.description,
      status: "active",
      startedAt: now,
      endsAt,
      durationSec: next.durationSec,
      enemyStatRangesJson: next.enemyStatRangesJson,
      rewardPreviewJson: next.rewardPreviewJson,
      openCharacterId: characterId,
    },
  });
  await tx.expeditionQueueEntry.delete({ where: { id: next.id } });
  await tx.expeditionQueueEntry.updateMany({
    where: { characterId, queuePosition: { gt: next.queuePosition } },
    data: { queuePosition: { decrement: 1 } },
  });

  let scheduledStart = endsAt;
  const remaining = await tx.expeditionQueueEntry.findMany({
    where: { characterId },
    orderBy: { queuePosition: "asc" },
  });
  for (const entry of remaining) {
    const scheduledEnd = new Date(scheduledStart.getTime() + entry.durationSec * 1000);
    await tx.expeditionQueueEntry.update({
      where: { id: entry.id },
      data: { startsAt: scheduledStart, endsAt: scheduledEnd },
    });
    scheduledStart = scheduledEnd;
  }
}

export async function beginExpeditionJourney(
  characterId: string,
  now = new Date(),
): Promise<ExpeditionQueueState> {
  await advanceExpeditionQueue(characterId, now);

  try {
    return await prisma.$transaction(async (tx) => {
      const character = await tx.character.findUnique({ where: { id: characterId } });
      if (!character) throw new ExpeditionError("CHARACTER_NOT_FOUND", "Character not found.", 404);

      const active = await tx.activeExpedition.findUnique({
        where: { openCharacterId: characterId },
        select: { id: true },
      });
      if (active) {
        throw new ExpeditionError("EXPEDITION_ALREADY_ACTIVE", "A journey is already in progress.", 409);
      }

      const next = await tx.expeditionQueueEntry.findFirst({
        where: { characterId },
        orderBy: { queuePosition: "asc" },
      });
      if (!next) {
        throw new ExpeditionError("NO_SCHEDULED_EXPEDITIONS", "Schedule at least one expedition before starting the journey.", 409);
      }
      if (character.currentLocationId !== next.locationId) {
        throw new ExpeditionError(
          "WRONG_EXPEDITION_LOCATION",
          "Return to the location where this expedition was scheduled before starting the journey.",
          409,
        );
      }

      await startNextQueuedExpeditionNow(tx, characterId, now);
      return readQueueState(characterId, tx);
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new ExpeditionError("EXPEDITION_ALREADY_ACTIVE", "A journey is already in progress.", 409);
    }
    throw error;
  }
}

export async function finishExpeditionEarly(
  characterId: string,
  now = new Date(),
): Promise<ExpeditionQueueState> {
  const progressed = await advanceExpeditionQueue(characterId, now);
  if (!progressed.active) {
    if (progressed.completedExpeditions.length > 0) return progressed;
    throw new ExpeditionError("NO_ACTIVE_EXPEDITION", "There is no active expedition to finish.", 409);
  }

  const remainingSeconds = Math.ceil((Date.parse(progressed.active.endsAt) - now.getTime()) / 1000);
  if (remainingSeconds <= 0) return advanceExpeditionQueue(characterId, new Date());
  const inventory = await getInventory(characterId);

  return prisma.$transaction(async (tx) => {
    const active = await tx.activeExpedition.findUnique({
      where: { openCharacterId: characterId },
      include: { offer: true },
    });
    if (!active) {
      throw new ExpeditionError("NO_ACTIVE_EXPEDITION", "There is no active expedition to finish.", 409);
    }

    const resolvedAt = new Date();
    const cost = ashSealCostForRemainingSeconds(Math.ceil((active.endsAt.getTime() - resolvedAt.getTime()) / 1000));
    if (cost === 0) {
      throw new ExpeditionError("EXPEDITION_ALREADY_ENDED", "The expedition has ended and is being resolved.", 409);
    }

    const lock = await tx.activeExpedition.updateMany({
      where: {
        id: active.id,
        characterId,
        openCharacterId: characterId,
        status: "active",
        endsAt: { gt: resolvedAt },
      },
      data: { endsAt: resolvedAt },
    });
    if (lock.count !== 1) {
      throw new ExpeditionError("EXPEDITION_ALREADY_RESOLVED", "The expedition changed before it could be ended.", 409);
    }

    const payment = await tx.character.updateMany({
      where: { id: characterId, ashSeals: { gte: cost } },
      data: { ashSeals: { decrement: cost } },
    });
    if (payment.count !== 1) {
      throw new ExpeditionError(
        "INSUFFICIENT_ASH_SEALS",
        `Ending this expedition now costs ${cost} Ash Seals.`,
        409,
      );
    }

    await resolveExpeditionInTransaction(tx, active, inventory, resolvedAt);
    await startNextQueuedExpeditionNow(tx, characterId, resolvedAt);
    return readQueueState(characterId, tx);
  });
}

