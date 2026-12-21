export const FORMULA_VERSION = "othmar-combat-v1" as const;

export const PROGRESSION = {
  statBase: 10,
  statPointsPerLevel: 5,
  maxLevel: 100,
  xpBase: 100,
  xpLinear: 250,
  xpExponent: 1.65,
} as const;

export type CombatClass = "melee" | "ranged" | "magic";

export const COMBAT = {
  baseHp: 100,
  endHpBonus: 12,
  endDrBeta: 0.35,
  endDrH: 60,
  luckCritPerPoint: 0.0015, // 0.15% per LUCK point in D() input units? handled via K
  defenseScaleS: 80,
  evadeCap: 0.30,
  critCap: 0.75,
  weaponCritCap: 0.25,
  critBase: 0.05,
  critLuckFactor: 0.003, // multiplier factor for Luck contribution in crit multiplier
  critMultCap: 2.5,
  minDamage: 1,
  // diminishing return caps / K values (tunable via simulator)
  k: {
    hp: 120,
    def: 120,
    off: 140,
    crit: 120,
    luck: 120,
    evade: 120,
  },
  cap: {
    hpFromEnd: 220,
    defFromEnd: 90,
    defFromAgi: 45,
    offPrimary: 140,
    offSecondary: 70,
    offLuck: 25,
    critFromLuck: 0.20,
    evadeFromAgi: 0.24,
    evadeFromLuck: 0.06,
  },
  // hybrid weights by class (sum primary+secondary+luck influences offense rating)
  offenseWeights: {
    melee: { str: 0.70, agi: 0.30, int: 0, luck: 0.00 },
    ranged: { str: 0.20, agi: 0.70, int: 0, luck: 0.10 },
    magic: { str: 0.00, agi: 0.00, int: 1.0, luck: 0.00 },
  } as Record<CombatClass, { str: number; agi: number; int: number; luck: number }>,
  penFromStr: 0.002, // 0.2% per STR point-equivalent after D() scaling
  penCap: 0.35,
} as const;

export const XP_RULES = {
  lossRatio: 0.25,
  ratingMultMin: 0.5,
  ratingMultMax: 1.5,
  streakBonusPerWin: 0.02,
  streakBonusCap: 0.20,
  sameOpponentWindowHours: 24,
  sameOpponentDecay: [1, 0.5, 0.25, 0.1], // 1st,2nd,3rd,4th+
  dailySoftCap: 6000,
  dailySoftCapMult: 0.25,
} as const;

export type BalanceConfig = {
  FORMULA_VERSION: typeof FORMULA_VERSION;
  PROGRESSION: typeof PROGRESSION;
  COMBAT: typeof COMBAT;
  XP_RULES: typeof XP_RULES;
};

export const BALANCE: BalanceConfig = { FORMULA_VERSION, PROGRESSION, COMBAT, XP_RULES };
