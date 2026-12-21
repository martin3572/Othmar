import type { DerivedStats } from "@/lib/items";
import type { ItemTooltipDTO } from "@/lib/items";
import type { Rarity } from "@/lib/item-schema";
import type { AppearanceValues } from "@/lib/appearance";
import type { EnemyKind } from "@/lib/enemy-contracts";

export const EXPEDITION_DIFFICULTIES = ["easy", "normal", "hard", "dangerous"] as const;
export type ExpeditionDifficulty = (typeof EXPEDITION_DIFFICULTIES)[number];

export function ashSealCostForRemainingSeconds(remainingSeconds: number): number {
  if (!Number.isFinite(remainingSeconds) || remainingSeconds <= 0) return 0;
  return Math.ceil(remainingSeconds / 300);
}

export function calculateExpeditionGold(baseGold: number, goldGainPct: number) {
  if (!Number.isFinite(baseGold) || !Number.isFinite(goldGainPct)) {
    throw new RangeError("Expedition gold values must be finite.");
  }
  const base = Math.max(1, Math.floor(baseGold));
  const gold = Math.max(1, base + Math.round(base * goldGainPct / 100));
  return { base, gold, bonus: gold - base, goldGainPct };
}

export type NumericRange = { min: number; max: number };

export type EnemyStatRanges = {
  damage: NumericRange;
  hp: NumericRange;
  armor: NumericRange;
  crit: NumericRange;
  evade: NumericRange;
};

export type RarityWeights = Partial<Record<Rarity, number>>;

export type ExpeditionRewardPreview = {
  gold: NumericRange;
  xp: NumericRange;
  itemDropChance: number;
  rarityWeights: RarityWeights;
};

export type ExpeditionCombatEvent = {
  turn: number;
  actor: "player" | "enemy";
  target: "player" | "enemy";
  outcome: "hit" | "evaded";
  damage: number;
  critical: boolean;
  playerHpAfter: number;
  enemyHpAfter: number;
  message: string;
};

export type ExpeditionLootItem = {
  itemId: string;
  name: string;
  rarity: string;
  quantity: number;
  iconUrl: string | null;
  cardArtUrl: string | null;
  tooltip: ItemTooltipDTO;
};

export type ExpeditionPlayerSnapshot = {
  name: string;
  race: string;
  appearance: AppearanceValues;
  maxHp: number;
  attack: number;
  weaponName: string | null;
  weaponImagePath: string;
};

export type ExpeditionOfferDTO = {
  id: string;
  locationId: string;
  locationName: string;
  effectiveLevel: number;
  scheduled: boolean;
  difficulty: ExpeditionDifficulty;
  title: string;
  description: string;
  durationSec: number;
  enemyStatRanges: EnemyStatRanges;
  rewardPreview: ExpeditionRewardPreview;
  riskLabel: string;
  riskRatio: number;
  expiresAt: string;
};

export type ExpeditionResult = {
  victory: boolean;
  rounds: number;
  inventoryFull: boolean;
  player?: ExpeditionPlayerSnapshot;
  enemy: {
    level: number;
    name: string;
    imagePath: string;
    damageMin: number;
    damageMax: number;
    hp: number;
    armor: number;
    crit: number;
    evade: number;
    kind?: EnemyKind;
    weaponImagePath?: string | null;
  };
  combatEvents?: ExpeditionCombatEvent[];
  combatLog: string[];
  rewards: {
    gold: number;
    goldBase?: number;
    goldBonus?: number;
    goldBonusPct?: number;
    xp: number;
    xpToNext?: number | null;
    levelBefore?: number;
    levelAfter?: number;
    xpBefore?: number;
    xpAfter?: number;
    statPointsAwarded?: number;
    unspentStatPointsAfter?: number;
    echoShards?: number;
    items: ExpeditionLootItem[];
  };
};

export type CompletedExpeditionDTO = {
  id: string;
  title: string;
  difficulty: ExpeditionDifficulty;
  result: ExpeditionResult;
};

export type ActiveExpeditionDTO = {
  id: string;
  locationId: string;
  locationName: string;
  difficulty: ExpeditionDifficulty;
  title: string;
  description: string;
  status: "active" | "completed";
  startedAt: string;
  endsAt: string;
  durationSec: number;
  enemyStatRanges: EnemyStatRanges;
  rewardPreview: ExpeditionRewardPreview;
  result: ExpeditionResult | null;
};

export type PlannedExpeditionDTO = {
  id: string;
  locationId: string;
  locationName: string;
  difficulty: ExpeditionDifficulty;
  title: string;
  description: string;
  queuePosition: number;
  startsAt: string;
  endsAt: string;
  durationSec: number;
  enemyStatRanges: EnemyStatRanges;
  rewardPreview: ExpeditionRewardPreview;
};

export type ExpeditionQueueState = {
  serverTime: string;
  active: ActiveExpeditionDTO | null;
  planned: PlannedExpeditionDTO[];
  completedExpeditions: CompletedExpeditionDTO[];
  queueCount: number;
  availableQueueSlots: number;
  ashSeals: number;
};

export type ExpeditionPageData = ExpeditionQueueState & {
  offers: ExpeditionOfferDTO[];
  playerStats: DerivedStats;
  currentLocationName: string;
  levelBracket: { minLevel: number; maxLevel: number } | null;
  effectiveLevel: number | null;
  isQuestHub: boolean;
};
