import assert from "node:assert/strict";
import test from "node:test";
import { safeInternalPath } from "@/lib/auth-redirect";

test("safeInternalPath preserves an internal route, query, and fragment", () => {
  assert.equal(safeInternalPath("/game/inventory?tab=weapons#pack"), "/game/inventory?tab=weapons#pack");
});

test("safeInternalPath rejects external and malformed redirect targets", () => {
  assert.equal(safeInternalPath("https://example.com"), null);
  assert.equal(safeInternalPath("//example.com"), null);
  assert.equal(safeInternalPath("/\\example.com"), null);
  assert.equal(safeInternalPath("game"), null);
});
