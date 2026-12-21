import { describe, expect, it } from "vitest";
import { BALANCE } from "../balance";
import {
  buildSimulationCombatants,
  derivedStatsForAllocations,
  runBalanceSimulation,
  runCombatSimulation,
  runProgressionSimulation,
} from "../simulation";

describe("balance simulator", () => {
  it("builds combatants from allocations without a level input", () => {
    const { player } = buildSimulationCombatants({ allocations: { strength: 20 }, weapon: { damageMin: 10, damageMax: 12 } });
    expect(player.totals.strength).toBe(30);
    expect(player.totals.agility).toBe(10);
    expect("level" in player).toBe(false);
  });

  it("allows simulated allocations above 100 with no attribute cap", () => {
    const stats = derivedStatsForAllocations({ allocations: { strength: 1000 } });
    expect(stats.armorPenetration).toBeLessThanOrEqual(BALANCE.COMBAT.penCap);
    const combatants = buildSimulationCombatants({ allocations: { strength: 1000 } });
    expect(combatants.player.totals.strength).toBe(1010);
  });

  it("runs deterministic combat batches", () => {
    const input = { seed: "batch", runs: 25, enemy: { maxHp: 60 } };
    const a = runCombatSimulation(input);
    const b = runCombatSimulation(input);
    expect(a).toEqual(b);
    expect(a.runs).toBe(25);
    expect(a.wins + a.losses).toBe(25);
    expect(a.firstCombatLog.length).toBeGreaterThan(0);
  });

  it("simulates multi-level progression and point caps", () => {
    const report = runProgressionSimulation({ startLevel: 1, xpPerGrant: 10_000, grants: 1000, allocations: { strength: 5 } });
    expect(report.finalLevel).toBe(BALANCE.PROGRESSION.maxLevel);
    expect(report.cappedAtMaxLevel).toBe(true);
    expect(report.xpToNext).toBeNull();
    expect(report.allocatedPoints).toBe(5);
    expect(report.unspentPoints).toBe((BALANCE.PROGRESSION.maxLevel - 1) * BALANCE.PROGRESSION.statPointsPerLevel - 5);
  });

  it("produces a complete CLI report", () => {
    const report = runBalanceSimulation({ seed: "report", runs: 10, grants: 5, xpPerGrant: 100 });
    expect(report.formulaVersion).toBe(BALANCE.FORMULA_VERSION);
    expect(report.config.statPointsPerLevel).toBe(5);
    expect(report.combat.seed).toBe("report");
    expect(report.progression.startLevel).toBe(1);
  });
});
