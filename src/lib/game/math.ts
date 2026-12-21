export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Diminishing returns: value rises quickly then approaches `cap` as x grows. */
export function diminishingReturns(x: number, cap: number, k: number): number {
  if (x <= 0) return 0;
  if (cap <= 0 || k <= 0) return 0;
  return (cap * x) / (x + k);
}

export function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function toUtcDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}
