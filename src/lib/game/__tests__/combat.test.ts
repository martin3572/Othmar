import { describe, expect, it } from "vitest";
import { simulateCombat, type CombatantSnapshot } from "../combat";
import { BALANCE } from "../balance";

const NO_GEAR = { hpBonus: 0, defenseBonus: 0, attackBonus: 0, critBonus: 0, evasionBonus: 0 };
const BASE_TOTALS = { strength: 30, agility: 20, intelligence: 10, endurance: 30, luck: 15 };

function player(): CombatantSnapshot {
  return {
    id: "player",
    name: "Hero",
    totals: BASE_TOTALS,
    gear: NO_GEAR,
    weapon: { damageMin: 12, damageMax: 16, damageType: "slash", critChance: 0.05 },
  };
}

function enemy(maxHp = 80): CombatantSnapshot {
  return {
    id: "enemy",
    name: "Dummy",
    totals: { strength: 10, agility: 10, intelligence: 10, endurance: 10, luck: 10 },
    gear: NO_GEAR,
    weapon: { damageMin: 5, damageMax: 8, damageType: "slash", critChance: 0 },
    override: {
      maxHp,
      attackMin: 5,
      attackMax: 8,
      defense: 2,
      critChance: 0,
      evasionChance: 0,
      armorPenetration: 0,
      enduranceDr: 0,
      combatClass: "melee",
    },
  };
}

describe("turn-based combat", () => {
  it("is fully deterministic for a seed", () => {
    const a = simulateCombat({ seed: "seed-1", player: player(), enemy: enemy() });
    const b = simulateCombat({ seed: "seed-1", player: player(), enemy: enemy() });
    expect(a).toEqual(b);
    expect(a.formulaVersion).toBe(BALANCE.FORMULA_VERSION);
    expect(a.seed).toBe("seed-1");
  });

  it("alternates player and enemy turns within a round", () => {
    const result = simulateCombat({ seed: "rounds", player: player(), enemy: enemy(500), maxRounds: 6 });
    expect(result.rounds).toBe(6);
    for (let round = 1; round <= result.rounds; round += 1) {
      const events = result.combatEvents.filter((event) => event.turn === round);
      expect(events.length).toBeLessThanOrEqual(2);
      expect(events[0]?.actor).toBe("player");
      if (events[1]) expect(events[1].actor).toBe("enemy");
    }
    expect(result.combatLog.length).toBe(result.combatEvents.length);
  });

  it("applies minimum damage after extreme defense", () => {
    const fortified = enemy(500);
    fortified.override = { ...fortified.override, defense: 10_000 };
    const result = simulateCombat({ seed: "defense", player: player(), enemy: fortified, maxRounds: 1 });
    const playerHit = result.combatEvents.find((event) => event.actor === "player");
    expect(playerHit?.damage).toBe(BALANCE.COMBAT.minDamage);
  });

  it("produces different damage rolls for different seeds", () => {
    const a = simulateCombat({ seed: "alpha", player: player(), enemy: enemy(500), maxRounds: 8 });
    const b = simulateCombat({ seed: "beta", player: player(), enemy: enemy(500), maxRounds: 8 });
    expect(a.combatLog).not.toEqual(b.combatLog);
  });

  it("reports victory only when the enemy dies and the player survives", () => {
    const win = simulateCombat({ seed: "win", player: player(), enemy: enemy(20) });
    expect(win.victory).toBe(true);
    expect(win.enemy.hp).toBe(0);

    const doomed = player();
    doomed.override = { maxHp: 1 };
    const loss = simulateCombat({ seed: "loss", player: doomed, enemy: enemy(1000), maxRounds: 20 });
    expect(loss.victory).toBe(false);
  });
});
