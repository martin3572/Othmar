import { runBalanceSimulation, type BuildCombatantsInput } from "../src/lib/game/simulation";

type CliArgs = BuildCombatantsInput & {
  seed?: string;
  runs?: number;
  startLevel?: number;
  startXp?: number;
  xpPerGrant?: number;
  grants?: number;
  json?: boolean;
};

const STAT_KEYS = ["strength", "agility", "intelligence", "endurance", "luck"] as const;
const STAT_SHORTHAND: Record<string, (typeof STAT_KEYS)[number]> = {
  str: "strength",
  agi: "agility",
  int: "intelligence",
  end: "endurance",
  luck: "luck",
};

function parseNumber(value: string | undefined, fallback: number): number {
  if (value === undefined) return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function parseAllocations(value: string | undefined): Partial<Record<(typeof STAT_KEYS)[number], number>> {
  if (!value) return {};
  const result: Partial<Record<(typeof STAT_KEYS)[number], number>> = {};
  for (const entry of value.split(",")) {
    const [rawKey, rawValue] = entry.split("=");
    const key = STAT_SHORTHAND[rawKey?.trim().toLowerCase()] ?? rawKey?.trim();
    if (!key || !STAT_KEYS.includes(key as (typeof STAT_KEYS)[number])) continue;
    const amount = Math.floor(parseNumber(rawValue, 0));
    if (amount > 0) result[key as (typeof STAT_KEYS)[number]] = amount;
  }
  return result;
}

function parseWeapon(value: string | undefined): BuildCombatantsInput["weapon"] {
  if (!value) return { damageMin: 10, damageMax: 16, damageType: "slash", critChance: 0.05 };
  const [min, max, type, crit] = value.split(":");
  return {
    damageMin: Math.max(1, Math.floor(parseNumber(min, 10))),
    damageMax: Math.max(1, Math.floor(parseNumber(max, 16))),
    damageType: type || "slash",
    critChance: parseNumber(crit, 0.05),
  };
}

function parseArgs(argv: string[]): CliArgs {
  const flags = new Map<string, string | boolean>();
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (!token.startsWith("--")) continue;
    const key = token.slice(2);
    const next = argv[index + 1];
    if (next !== undefined && !next.startsWith("--")) {
      flags.set(key, next);
      index += 1;
    } else {
      flags.set(key, true);
    }
  }
  const str = (key: string) => {
    const value = flags.get(key);
    return typeof value === "string" ? value : undefined;
  };
  return {
    seed: str("seed") ?? "othmar-balance",
    runs: Math.floor(parseNumber(str("runs"), 200)),
    startLevel: Math.floor(parseNumber(str("start-level"), 1)),
    startXp: Math.floor(parseNumber(str("start-xp"), 0)),
    xpPerGrant: Math.floor(parseNumber(str("xp-per-grant"), 250)),
    grants: Math.floor(parseNumber(str("grants"), 200)),
    allocations: parseAllocations(str("alloc")),
    weapon: parseWeapon(str("weapon")),
    enemy: {
      maxHp: Math.floor(parseNumber(str("enemy-hp"), 140)),
      attackMin: Math.floor(parseNumber(str("enemy-min"), 6)),
      attackMax: Math.floor(parseNumber(str("enemy-max"), 10)),
    },
    json: flags.has("json"),
  };
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const report = runBalanceSimulation(args);
  if (args.json) {
    console.log(JSON.stringify(report, null, 2));
    return;
  }
  const { combat, progression, config } = report;
  console.log(`Othmar balance simulation (${report.formulaVersion})`);
  console.log(
    `Combat: ${combat.wins}/${combat.runs} wins (${combat.winRate}%), avg ${combat.averageRounds} rounds, avg player HP ${combat.averagePlayerHpRemaining}`,
  );
  console.log(
    `Progression: level ${progression.startLevel} -> ${progression.finalLevel}, xp ${progression.finalXp}, next ${progression.xpToNext ?? "max"}, points earned ${progression.statPointsEarned}, unspent ${progression.unspentPoints}`,
  );
  console.log(
    `Caps: attribute base ${config.statBase} (no max), evade ${(config.evadeCap * 100).toFixed(0)}%, crit ${(config.critCap * 100).toFixed(0)}%, weapon crit contribution ${(config.weaponCritCap * 100).toFixed(0)}%`,
  );
  console.log("Tip: pass --json for the full report, --runs N, --alloc str=20,agi=10, --xp-per-grant N.");
}

main();
