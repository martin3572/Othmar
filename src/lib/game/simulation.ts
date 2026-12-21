import { BALANCE } from "./balance";
import {
  emptyAllocations,
  maxAllocPointsForLevel,
  normalizeAllocation,
  totalAllocatedPoints,
  totalsFromAllocations,
  unspentPoints,
  type AttributeAllocations,
} from "./attributes";
import { addCharacterExperience, xpToNextLevel } from "./progression";
import {
  deriveCombatStats,
  type GearBonuses,
  type WeaponCombatProfile,
} from "./derived-stats";
import { simulateCombat, type CombatantSnapshot } from "./combat";

export type SimulationWeapon = {
  damageMin: number;
  damageMax: number;
  damageType?: string;
  critChance?: number;
};

export type BuildCombatantsInput = {
  allocations?: Partial<AttributeAllocations>;
  gear?: Partial<GearBonuses>;
  weapon?: SimulationWeapon | null;
  enemy?: {
    name?: string;
    totals?: Partial<AttributeAllocations>;
    maxHp?: number;
    attackMin?: number;
    attackMax?: number;
    defense?: number;
    critChance?: number;
    evasionChance?: number;
  };
};

const NO_GEAR: GearBonuses = {
  hpBonus: 0,
  defenseBonus: 0,
  attackBonus: 0,
  critBonus: 0,
  evasionBonus: 0,
};

export function buildSimulationCombatants(input: BuildCombatantsInput = {}): {
  player: CombatantSnapshot;
  enemy: CombatantSnapshot;
} {
  const allocations = normalizeAllocation({ ...emptyAllocations(), ...input.allocations });
  const gear = { ...NO_GEAR, ...input.gear };
  const weapon: WeaponCombatProfile | null = input.weapon
    ? {
        damageMin: input.weapon.damageMin,
        damageMax: input.weapon.damageMax,
        damageType: input.weapon.damageType ?? "slash",
        critChance: input.weapon.critChance ?? 0,
      }
    : null;
  const enemyConfig = input.enemy ?? {};
  const enemyTotals = totalsFromAllocations(normalizeAllocation(enemyConfig.totals ?? {}));

  const player: CombatantSnapshot = {
    id: "player",
    name: "Simulated Character",
    totals: totalsFromAllocations(allocations),
    gear,
    weapon,
  };
  const enemy: CombatantSnapshot = {
    id: "enemy",
    name: enemyConfig.name ?? "Simulation Dummy",
    totals: enemyTotals,
    gear: NO_GEAR,
    weapon: {
      damageMin: enemyConfig.attackMin ?? 6,
      damageMax: enemyConfig.attackMax ?? 10,
      damageType: "slash",
      critChance: enemyConfig.critChance ?? 0,
    },
    override: {
      maxHp: enemyConfig.maxHp ?? 140,
      attackMin: enemyConfig.attackMin ?? 6,
      attackMax: enemyConfig.attackMax ?? 10,
      defense: enemyConfig.defense ?? 4,
      critChance: enemyConfig.critChance ?? 0,
      evasionChance: enemyConfig.evasionChance ?? 0,
      armorPenetration: 0,
      enduranceDr: 0,
      combatClass: "melee",
    },
  };
  return { player, enemy };
}

export type CombatSimulationInput = BuildCombatantsInput & {
  seed?: string;
  runs?: number;
  maxRounds?: number;
};

export type CombatSimulationReport = {
  seed: string;
  runs: number;
  wins: number;
  losses: number;
  winRate: number;
  averageRounds: number;
  averagePlayerHpRemaining: number;
  firstCombatLog: string[];
};

export function runCombatSimulation(input: CombatSimulationInput = {}): CombatSimulationReport {
  const runs = Math.max(1, Math.floor(input.runs ?? 100));
  const seed = input.seed ?? "balance";
  const { player, enemy } = buildSimulationCombatants(input);
  let wins = 0;
  let totalRounds = 0;
  let totalPlayerHp = 0;
  let firstCombatLog: string[] = [];

  for (let index = 0; index < runs; index += 1) {
    const result = simulateCombat({
      seed: `${seed}:${index}`,
      player,
      enemy,
      maxRounds: input.maxRounds,
    });
    if (result.victory) wins += 1;
    totalRounds += result.rounds;
    totalPlayerHp += result.player.hp;
    if (index === 0) firstCombatLog = result.combatLog;
  }

  return {
    seed,
    runs,
    wins,
    losses: runs - wins,
    winRate: Math.round((wins / runs) * 1000) / 10,
    averageRounds: Math.round((totalRounds / runs) * 100) / 100,
    averagePlayerHpRemaining: Math.round(totalPlayerHp / runs),
    firstCombatLog,
  };
}

export type ProgressionSimulationInput = {
  startLevel?: number;
  startXp?: number;
  xpPerGrant?: number;
  grants?: number;
  allocations?: Partial<AttributeAllocations>;
};

export type ProgressionSimulationReport = {
  startLevel: number;
  finalLevel: number;
  finalXp: number;
  xpToNext: number | null;
  levelsGained: number;
  statPointsEarned: number;
  allocatedPoints: number;
  unspentPoints: number;
  maxPointsForLevel: number;
  cappedAtMaxLevel: boolean;
};

export function runProgressionSimulation(input: ProgressionSimulationInput = {}): ProgressionSimulationReport {
  const startLevel = Math.min(BALANCE.PROGRESSION.maxLevel, Math.max(1, Math.floor(input.startLevel ?? 1)));
  const startXp = Math.max(0, Math.floor(input.startXp ?? 0));
  const xpPerGrant = Math.max(0, Math.floor(input.xpPerGrant ?? 250));
  const grants = Math.max(0, Math.floor(input.grants ?? 100));
  let level = startLevel;
  let xp = startXp;
  let statPointsEarned = 0;

  for (let index = 0; index < grants && level < BALANCE.PROGRESSION.maxLevel; index += 1) {
    const progress = addCharacterExperience(level, xp, xpPerGrant);
    statPointsEarned += progress.statPointsAwarded;
    level = progress.level;
    xp = progress.xp;
  }

  const allocations = normalizeAllocation(input.allocations ?? {});
  const allocatedPoints = totalAllocatedPoints(allocations);
  const maxPointsForLevel = maxAllocPointsForLevel(level);

  return {
    startLevel,
    finalLevel: level,
    finalXp: xp,
    xpToNext: xpToNextLevel(level, xp),
    levelsGained: level - startLevel,
    statPointsEarned,
    allocatedPoints,
    unspentPoints: unspentPoints(level, allocations),
    maxPointsForLevel,
    cappedAtMaxLevel: level >= BALANCE.PROGRESSION.maxLevel,
  };
}

export type BalanceSimulationReport = {
  formulaVersion: string;
  config: {
    statBase: number;
    statPointsPerLevel: number;
    maxLevel: number;
    evadeCap: number;
    critCap: number;
    weaponCritCap: number;
  };
  combat: CombatSimulationReport;
  progression: ProgressionSimulationReport;
};

export function runBalanceSimulation(input: CombatSimulationInput & ProgressionSimulationInput = {}): BalanceSimulationReport {
  return {
    formulaVersion: BALANCE.FORMULA_VERSION,
    config: {
      statBase: BALANCE.PROGRESSION.statBase,
      statPointsPerLevel: BALANCE.PROGRESSION.statPointsPerLevel,
      maxLevel: BALANCE.PROGRESSION.maxLevel,
      evadeCap: BALANCE.COMBAT.evadeCap,
      critCap: BALANCE.COMBAT.critCap,
      weaponCritCap: BALANCE.COMBAT.weaponCritCap,
    },
    combat: runCombatSimulation(input),
    progression: runProgressionSimulation(input),
  };
}

export function derivedStatsForAllocations(input: BuildCombatantsInput) {
  const { player } = buildSimulationCombatants(input);
  return deriveCombatStats({ totals: player.totals, gear: player.gear, weapon: player.weapon });
}
