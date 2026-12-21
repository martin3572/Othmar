import { describe, expect, it } from "vitest";
import { createRng, SeededRng } from "../rng";

describe("seeded RNG", () => {
  it("is deterministic for the same seed", () => {
    const a = createRng("same-seed");
    const b = new SeededRng("same-seed");
    const first = Array.from({ length: 20 }, () => a.next());
    const second = Array.from({ length: 20 }, () => b.next());
    expect(first).toEqual(second);
  });

  it("produces different streams for different seeds", () => {
    expect(createRng("one").next()).not.toBe(createRng("two").next());
  });

  it("rolls inclusive integer ranges", () => {
    const rng = createRng("range");
    for (let i = 0; i < 200; i += 1) {
      const value = rng.nextInt(3, 7);
      expect(Number.isInteger(value)).toBe(true);
      expect(value).toBeGreaterThanOrEqual(3);
      expect(value).toBeLessThanOrEqual(7);
    }
    expect(() => rng.nextInt(5, 4)).toThrow(RangeError);
  });

  it("respects chance bounds", () => {
    expect(createRng("x").rollChance(0)).toBe(false);
    expect(createRng("x").rollChance(1)).toBe(true);
  });

  it("picks deterministically from a list", () => {
    const items = ["a", "b", "c"] as const;
    expect(createRng("pick").pick(items)).toBe(createRng("pick").pick(items));
    expect(() => createRng("pick").pick([])).toThrow(RangeError);
  });
});
