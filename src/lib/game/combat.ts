import { BALANCE } from "./balance";
import { clamp } from "./math";
import { createRng } from "./rng";
import { critMultiplier, deriveCombatStats, type DerivedCombatStats, type GearBonuses, type WeaponCombatProfile } from "./derived-stats";
import type { AttributeTotals } from "./attributes";

export type CombatantSnapshot = {
  id: string;
  name: string;
  totals: AttributeTotals;
  gear: GearBonuses;
  weapon: WeaponCombatProfile | null;
  /** Optional explicit HP (used by pre-scaled enemies). */
  maxHp?: number;
  /** Optional derived-stat override for externally scaled enemy snapshots. */
  override?: Partial<DerivedCombatStats>;
};

export type CombatTurnLog = {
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

export type CombatResult = {
  formulaVersion: string;
  seed: string;
  victory: boolean;
  rounds: number;
  combatLog: string[];
  combatEvents: CombatTurnLog[];
  player: DerivedCombatStats & { hp: number; name: string };
  enemy: DerivedCombatStats & { hp: number; name: string };
};

export function simulateCombat(args: {
  seed: string | number;
  player: CombatantSnapshot;
  enemy: CombatantSnapshot;
  maxRounds?: number;
}): CombatResult {
  const seed = String(args.seed);
  const rng = createRng(seed);
  const playerStats: DerivedCombatStats = {
    ...deriveCombatStats({ totals: args.player.totals, gear: args.player.gear, weapon: args.player.weapon }),
    ...args.player.override,
    ...(args.player.maxHp === undefined ? {} : { maxHp: Math.max(1, Math.round(args.player.maxHp)) }),
  };
  const enemyStats: DerivedCombatStats = {
    ...deriveCombatStats({ totals: args.enemy.totals, gear: args.enemy.gear, weapon: args.enemy.weapon }),
    ...args.enemy.override,
    ...(args.enemy.maxHp === undefined ? {} : { maxHp: Math.max(1, Math.round(args.enemy.maxHp)) }),
  };
  let playerHp = playerStats.maxHp;
  let enemyHp = enemyStats.maxHp;
  const combatEvents: CombatTurnLog[] = [];
  const combatLog: string[] = [];
  const maxRounds = args.maxRounds ?? 30;
  let rounds = 0;

  for (let round = 1; round <= maxRounds && playerHp > 0 && enemyHp > 0; round++) {
    rounds = round;
    // player turn
    resolveTurn({ round, actor: "player", attackerName: args.player.name, defenderName: args.enemy.name, attacker: playerStats, defender: enemyStats, attackerTotals: args.player.totals, rng, defenderHpRef: () => enemyHp, setDefenderHp: (v) => { enemyHp = v; }, attackerHp: () => playerHp, defenderSide: "enemy", combatEvents, combatLog });
    if (enemyHp <= 0) break;
    // enemy turn
    resolveTurn({ round, actor: "enemy", attackerName: args.enemy.name, defenderName: args.player.name, attacker: enemyStats, defender: playerStats, attackerTotals: args.enemy.totals, rng, defenderHpRef: () => playerHp, setDefenderHp: (v) => { playerHp = v; }, attackerHp: () => enemyHp, defenderSide: "player", combatEvents, combatLog });
  }

  return {
    formulaVersion: BALANCE.FORMULA_VERSION,
    seed,
    victory: enemyHp <= 0 && playerHp > 0,
    rounds,
    combatLog,
    combatEvents,
    player: { ...playerStats, hp: Math.max(0, playerHp), name: args.player.name },
    enemy: { ...enemyStats, hp: Math.max(0, enemyHp), name: args.enemy.name },
  };
}

function resolveTurn(ctx: {
  round: number;
  actor: "player" | "enemy";
  attackerName: string;
  defenderName: string;
  attacker: DerivedCombatStats;
  defender: DerivedCombatStats;
  attackerTotals: AttributeTotals;
  rng: ReturnType<typeof createRng>;
  defenderHpRef: () => number;
  setDefenderHp: (v: number) => void;
  attackerHp: () => number;
  defenderSide: "player" | "enemy";
  combatEvents: CombatTurnLog[];
  combatLog: string[];
}) {
  const { rng, attacker, defender } = ctx;
  if (rng.rollChance(defender.evasionChance)) {
    const message = ctx.actor === "player"
      ? `${ctx.defenderName} evades your strike.`
      : `You evade ${ctx.attackerName}'s attack.`;
    pushEvent(ctx, { outcome: "evaded", damage: 0, critical: false, playerHpAfter: playerHpAfter(ctx), enemyHpAfter: enemyHpAfter(ctx), message });
    return;
  }

  const critical = rng.rollChance(attacker.critChance);
  const raw = rng.nextInt(attacker.attackMin, attacker.attackMax);
  const critMult = critical ? critMultiplier(ctx.attackerTotals) : 1;
  const afterCrit = raw * critMult;
  // pen applies to effective defense, defense clamped
  const effectiveDefense = defender.defense * (1 - clamp(attacker.armorPenetration, 0, 1));
  const afterDefense = Math.max(BALANCE.COMBAT.minDamage, afterCrit - effectiveDefense);
  // END DR applies after defense
  const finalDamage = Math.max(BALANCE.COMBAT.minDamage, Math.round(afterDefense * (1 - defender.enduranceDr)));
  const nextHp = Math.max(0, ctx.defenderHpRef() - finalDamage);
  ctx.setDefenderHp(nextHp);

  const message = ctx.actor === "player"
    ? `You strike ${ctx.defenderName} for ${finalDamage}${critical ? " critical" : ""} damage.`
    : `${ctx.attackerName} deals ${finalDamage}${critical ? " critical" : ""} damage.`;
  pushEvent(ctx, { outcome: "hit", damage: finalDamage, critical, playerHpAfter: playerHpAfter(ctx), enemyHpAfter: enemyHpAfter(ctx), message });
}

function playerHpAfter(ctx: { actor: "player" | "enemy"; defenderSide: "player" | "enemy"; defenderHpRef: () => number; attackerHp: () => number }): number {
  if (ctx.defenderSide === "player") return Math.max(0, ctx.defenderHpRef());
  return Math.max(0, ctx.attackerHp());
}
function enemyHpAfter(ctx: { actor: "player" | "enemy"; defenderSide: "player" | "enemy"; defenderHpRef: () => number; attackerHp: () => number }): number {
  if (ctx.defenderSide === "enemy") return Math.max(0, ctx.defenderHpRef());
  return Math.max(0, ctx.attackerHp());
}
function pushEvent(ctx: { round: number; actor: "player" | "enemy"; defenderSide: "player" | "enemy"; combatEvents: CombatTurnLog[]; combatLog: string[] }, e: { outcome: "hit" | "evaded"; damage: number; critical: boolean; playerHpAfter: number; enemyHpAfter: number; message: string }) {
  ctx.combatEvents.push({ turn: ctx.round, actor: ctx.actor, target: ctx.defenderSide, ...e });
  ctx.combatLog.push(e.message);
}
