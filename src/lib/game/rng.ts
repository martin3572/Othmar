/** Deterministic seedable PRNG (xmur3 + mulberry32). No Math.random/crypto in combat. */
export class SeededRng {
  private state: number;

  constructor(seed: string | number) {
    this.state = hashSeed(String(seed));
  }

  /** Float in [0, 1). */
  next(): number {
    let t = (this.state += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  nextFloat(min: number, max: number): number {
    if (max < min) throw new RangeError("max must be >= min");
    return min + this.next() * (max - min);
  }

  nextInt(min: number, max: number): number {
    if (!Number.isInteger(min) || !Number.isInteger(max) || max < min) {
      throw new RangeError("nextInt expects integer min <= max");
    }
    return Math.floor(this.nextFloat(min, max + 1));
  }

  rollChance(chance: number): boolean {
    if (chance <= 0) return false;
    if (chance >= 1) return true;
    return this.next() < chance;
  }

  pick<T>(items: readonly T[]): T {
    if (items.length === 0) throw new RangeError("Cannot pick from empty array");
    return items[this.nextInt(0, items.length - 1)];
  }
}

function hashSeed(seed: string): number {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  h ^= h >>> 16;
  return h >>> 0;
}

export function createRng(seed: string | number): SeededRng {
  return new SeededRng(seed);
}
