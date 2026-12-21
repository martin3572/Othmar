import { describe, expect, it } from "vitest";
import { BALANCE } from "../balance";
import { buildXpIdempotencyKey, computeXpGrant, isSameUtcDay, utcDayKey } from "../xp";

const NOW = new Date("2026-12-20T23:30:00Z");

function grant(overrides: Partial<Parameters<typeof computeXpGrant>[0]> = {}) {
  return computeXpGrant({
    source: "expedition",
    sourceId: "exp-1",
    characterId: "char-1",
    baseXp: 1000,
    outcome: "win",
    playerRating: 100,
    opponentRating: 100,
    winStreak: 0,
    sameOpponentFightsLast24h: 0,
    dailyXpEarned: 0,
    now: NOW,
    ...overrides,
  });
}

describe("XP grants", () => {
  it("builds stable idempotency keys", () => {
    expect(buildXpIdempotencyKey("expedition", "c1", "e1")).toBe("expedition:c1:e1");
    expect(grant().idempotencyKey).toBe("expedition:char-1:exp-1");
  });

  it("applies outcome, rating, streak, decay and daily modifiers", () => {
    const baseline = grant();
    expect(baseline.grantedXp).toBe(1000);
    expect(baseline.utcDay).toBe("2026-12-20");
    expect(grant({ outcome: "loss" }).grantedXp).toBe(250);
    expect(grant({ opponentRating: 300 }).grantedXp).toBe(1500);
    expect(grant({ opponentRating: 10 }).grantedXp).toBe(500);
    expect(grant({ winStreak: 10 }).modifiers.streakMult).toBeCloseTo(1 + BALANCE.XP_RULES.streakBonusCap);
    expect(grant({ sameOpponentFightsLast24h: 1 }).grantedXp).toBe(500);
    expect(grant({ sameOpponentFightsLast24h: 2 }).grantedXp).toBe(250);
    expect(grant({ sameOpponentFightsLast24h: 99 }).grantedXp).toBe(100);
    expect(grant({ dailyXpEarned: BALANCE.XP_RULES.dailySoftCap }).grantedXp).toBe(250);
  });

  it("uses the configured formula version", () => {
    expect(grant().formulaVersion).toBe(BALANCE.FORMULA_VERSION);
  });

  it("tracks UTC days explicitly", () => {
    expect(utcDayKey(NOW)).toBe("2026-12-20");
    expect(isSameUtcDay(new Date("2026-12-20T01:00:00Z"), NOW)).toBe(true);
    expect(isSameUtcDay(new Date("2026-12-21T00:00:00Z"), NOW)).toBe(false);
    expect(isSameUtcDay(null, NOW)).toBe(false);
  });
});
