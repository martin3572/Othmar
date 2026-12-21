import { BALANCE } from "./balance";
import { clamp, toUtcDateKey } from "./math";

export type XpSource = "expedition" | "quest" | "pvp" | "arena" | "system";

export type XpGrantInput = {
  source: XpSource;
  sourceId: string;
  characterId: string;
  baseXp: number;
  outcome: "win" | "loss";
  playerRating: number;
  opponentRating: number;
  winStreak: number;
  sameOpponentFightsLast24h: number;
  dailyXpEarned: number;
  now?: Date;
};

export type XpGrantCalculation = {
  idempotencyKey: string;
  formulaVersion: string;
  utcDay: string;
  baseXp: number;
  grantedXp: number;
  modifiers: {
    outcomeMult: number;
    ratingMult: number;
    streakMult: number;
    decayMult: number;
    dailyMult: number;
  };
};

export function buildXpIdempotencyKey(source: XpSource, characterId: string, sourceId: string): string {
  return `${source}:${characterId}:${sourceId}`;
}

export function computeXpGrant(input: XpGrantInput): XpGrantCalculation {
  const now = input.now ?? new Date();
  const utcDay = toUtcDateKey(now);
  const outcomeMult = input.outcome === "win" ? 1 : BALANCE.XP_RULES.lossRatio;
  const ratingRatio = input.opponentRating / Math.max(1, input.playerRating);
  const ratingMult = clamp(ratingRatio, BALANCE.XP_RULES.ratingMultMin, BALANCE.XP_RULES.ratingMultMax);
  const streakMult = input.outcome === "win"
    ? 1 + Math.min(BALANCE.XP_RULES.streakBonusCap, Math.max(0, input.winStreak) * BALANCE.XP_RULES.streakBonusPerWin)
    : 1;
  const decayIndex = Math.max(0, Math.min(BALANCE.XP_RULES.sameOpponentDecay.length - 1, Math.floor(input.sameOpponentFightsLast24h)));
  const decayMult = BALANCE.XP_RULES.sameOpponentDecay[decayIndex] ?? 0.1;
  const dailyMult = input.dailyXpEarned >= BALANCE.XP_RULES.dailySoftCap ? BALANCE.XP_RULES.dailySoftCapMult : 1;

  const raw = input.baseXp * outcomeMult * ratingMult * streakMult * decayMult * dailyMult;
  const grantedXp = Math.max(0, Math.round(raw));

  return {
    idempotencyKey: buildXpIdempotencyKey(input.source, input.characterId, input.sourceId),
    formulaVersion: BALANCE.FORMULA_VERSION,
    utcDay,
    baseXp: input.baseXp,
    grantedXp,
    modifiers: { outcomeMult, ratingMult, streakMult, decayMult, dailyMult },
  };
}

export function utcDayKey(date = new Date()): string {
  return toUtcDateKey(date);
}

export function isSameUtcDay(a: Date | null | undefined, b: Date): boolean {
  if (!a) return false;
  return toUtcDateKey(a) === toUtcDateKey(b);
}
