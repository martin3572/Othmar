import assert from "node:assert/strict";
import test from "node:test";
import { effectiveQuestLevel } from "@/lib/world-locations";

test("expedition level scaling clamps to the location bracket", () => {
  const vesperfall = { minLevel: 1, maxLevel: 10 };

  assert.equal(effectiveQuestLevel(1, vesperfall), 1);
  assert.equal(effectiveQuestLevel(7, vesperfall), 7);
  assert.equal(effectiveQuestLevel(20, vesperfall), 10);
  assert.equal(effectiveQuestLevel(0, vesperfall), 1);
});

test("expedition level scaling rejects invalid brackets", () => {
  assert.throws(() => effectiveQuestLevel(5, { minLevel: 0, maxLevel: 10 }));
  assert.throws(() => effectiveQuestLevel(5, { minLevel: 10, maxLevel: 1 }));
});
