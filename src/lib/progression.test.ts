import assert from "node:assert/strict";
import test from "node:test";
import {
  addCharacterExperience,
  MAX_CHARACTER_LEVEL,
  xpRequiredForLevel,
} from "@/lib/progression";

test("XP requirements rise gradually toward the level cap", () => {
  assert.equal(xpRequiredForLevel(1), 50);
  assert.equal(xpRequiredForLevel(2), 60);
  assert.equal(xpRequiredForLevel(10), 144);
  assert.equal(xpRequiredForLevel(99), 1510);
  assert.equal(xpRequiredForLevel(MAX_CHARACTER_LEVEL), 0);
});

test("a level-up awards three points and carries XP overflow forward", () => {
  assert.deepEqual(addCharacterExperience(1, 49, 1), {
    level: 2,
    xp: 0,
    statPointsAwarded: 3,
  });
  assert.deepEqual(addCharacterExperience(1, 0, 115), {
    level: 3,
    xp: 5,
    statPointsAwarded: 6,
  });
});

test("multiple levels award points and progression stops at level 100", () => {
  assert.deepEqual(addCharacterExperience(1, 0, 180), {
    level: 4,
    xp: 0,
    statPointsAwarded: 9,
  });
  assert.deepEqual(addCharacterExperience(99, 1509, 1), {
    level: 100,
    xp: 0,
    statPointsAwarded: 3,
  });
  assert.deepEqual(addCharacterExperience(100, 0, 1000), {
    level: 100,
    xp: 0,
    statPointsAwarded: 0,
  });
});

test("invalid progression values are rejected", () => {
  assert.throws(() => addCharacterExperience(1, -1, 1), RangeError);
  assert.throws(() => addCharacterExperience(101, 0, 1), RangeError);
});
