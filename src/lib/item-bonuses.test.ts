import assert from "node:assert/strict";
import test from "node:test";
import type { ItemWithRelations } from "@/lib/item-bonuses";
import { flatEquippedModifierValue } from "@/lib/item-bonuses";

test("only equipped flat modifiers contribute to derived item stats", () => {
  const modifiers: ItemWithRelations["modifiers"] = [
    {
      id: "equipped",
      itemId: "test-item",
      statKey: "attack",
      valueType: "flat",
      value: 5,
      scope: "equipped",
      perkName: null,
      perkDescription: null,
      sortOrder: 0,
    },
    {
      id: "on-hit",
      itemId: "test-item",
      statKey: "attack",
      valueType: "flat",
      value: 50,
      scope: "on_hit",
      perkName: null,
      perkDescription: null,
      sortOrder: 1,
    },
    {
      id: "expedition",
      itemId: "test-item",
      statKey: "attack",
      valueType: "flat",
      value: 100,
      scope: "expedition",
      perkName: null,
      perkDescription: null,
      sortOrder: 2,
    },
  ];

  assert.equal(flatEquippedModifierValue(modifiers, ["attack"]), 5);
});
