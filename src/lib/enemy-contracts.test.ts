import assert from "node:assert/strict";
import test from "node:test";
import {
  emptyEnemyInput,
  ENEMY_WEAPON_IMAGES,
  isEnemyPoolEntry,
  validateEnemyInput,
} from "@/lib/enemy-contracts";
import { ashSealCostForRemainingSeconds, calculateExpeditionGold } from "@/lib/expedition-contracts";

test("early finish charges one Ash Seal per started five minutes", () => {
  assert.equal(ashSealCostForRemainingSeconds(0), 0);
  assert.equal(ashSealCostForRemainingSeconds(1), 1);
  assert.equal(ashSealCostForRemainingSeconds(300), 1);
  assert.equal(ashSealCostForRemainingSeconds(301), 2);
  assert.equal(ashSealCostForRemainingSeconds(45 * 60), 9);
});

test("enemy definitions validate their level and combat ranges", () => {
  const enemy = { ...emptyEnemyInput(), slug: "vesperfall-wolf", name: "Ashen Wolf" };
  assert.deepEqual(validateEnemyInput(enemy), []);

  const invalid = { ...enemy, maxLevel: 0, damageMax: -1, critChance: 101, imagePath: "https://example.com/wolf.jpeg" };
  const errors = validateEnemyInput(invalid);
  assert.ok(errors.some((error) => error.includes("Maximum level")));
  assert.ok(errors.some((error) => error.includes("Maximum damage")));
  assert.ok(errors.some((error) => error.includes("Crit chance")));
  assert.ok(errors.some((error) => error.includes("image")));
});

test("humanoid enemies require a supported weapon and legacy pools remain readable", () => {
  const enemy = {
    ...emptyEnemyInput(),
    slug: "vesperfall-guard",
    name: "Vesperfall Guard",
    kind: "humanoid" as const,
    weaponImagePath: ENEMY_WEAPON_IMAGES[0].path,
  };
  assert.deepEqual(validateEnemyInput(enemy), []);
  assert.ok(validateEnemyInput({ ...enemy, weaponImagePath: null }).some((error) => error.includes("weapon")));

  assert.equal(isEnemyPoolEntry({
    id: "legacy-enemy",
    slug: "legacy-enemy",
    name: "Legacy Enemy",
    minLevel: 1,
    maxLevel: 5,
    minRollLevel: 1,
    maxRollLevel: 2,
    hp: 20,
    damageMin: 1,
    damageMax: 3,
    armor: 0,
    critChance: 0,
    evadeChance: 0,
    imagePath: "/assets/enemies/wolf.jpeg",
  }), true);
});

test("expedition gold breakdown applies equipped percentage modifiers once", () => {
  assert.deepEqual(calculateExpeditionGold(100, 10), {
    base: 100,
    gold: 110,
    bonus: 10,
    goldGainPct: 10,
  });
  assert.deepEqual(calculateExpeditionGold(100, -200), {
    base: 100,
    gold: 1,
    bonus: -99,
    goldGainPct: -200,
  });
});
