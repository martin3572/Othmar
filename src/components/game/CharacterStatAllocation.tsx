"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CHARACTER_ATTRIBUTES, STAT_BASE, type CharacterStatKey } from "@/lib/progression";

type Props = {
  stats: Record<CharacterStatKey, number>;
  unspentStatPoints: number;
};

type StatsResponse = {
  error?: unknown;
  character?: Record<CharacterStatKey, number> & { unspentStatPoints: number };
};

function pickStats(value: StatsResponse["character"]): Record<CharacterStatKey, number> | null {
  if (!value) return null;
  return {
    strength: value.strength,
    agility: value.agility,
    intelligence: value.intelligence,
    endurance: value.endurance,
    luck: value.luck,
  };
}

export function CharacterStatAllocation({ stats, unspentStatPoints }: Props) {
  const router = useRouter();
  const [currentStats, setCurrentStats] = useState(stats);
  const [availablePoints, setAvailablePoints] = useState(unspentStatPoints);
  const [pending, setPending] = useState<CharacterStatKey | "respec" | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setCurrentStats({
      strength: stats.strength,
      agility: stats.agility,
      intelligence: stats.intelligence,
      endurance: stats.endurance,
      luck: stats.luck,
    });
    setAvailablePoints(unspentStatPoints);
  }, [
    stats.strength,
    stats.agility,
    stats.intelligence,
    stats.endurance,
    stats.luck,
    unspentStatPoints,
  ]);

  async function post(body: { stat?: CharacterStatKey; action?: "respec" }, key: CharacterStatKey | "respec") {
    setPending(key);
    setError(null);
    try {
      const response = await fetch("/api/character/stats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = (await response.json().catch(() => null)) as StatsResponse | null;
      if (!response.ok) {
        setError(
          typeof result?.error === "string" ? result.error : `Could not save stat changes (HTTP ${response.status}).`,
        );
        return;
      }
      const nextStats = pickStats(result?.character);
      if (!nextStats || typeof result?.character?.unspentStatPoints !== "number") {
        setError("The server did not return updated stats. Please refresh.");
        return;
      }
      setCurrentStats(nextStats);
      setAvailablePoints(result.character.unspentStatPoints);
      router.refresh();
    } catch {
      setError("Could not save stat allocation. Please try again.");
    } finally {
      setPending(null);
    }
  }

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <p className="font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.18em] text-[#c0a26c]">
          {availablePoints > 0
            ? `${availablePoints} unspent point${availablePoints === 1 ? "" : "s"}`
            : "No unspent points"}
        </p>
        <button
          type="button"
          className="btn-secondary px-3 py-1 text-[10px] uppercase tracking-[0.18em] disabled:cursor-not-allowed disabled:opacity-40"
          disabled={pending !== null}
          onClick={() => void post({ action: "respec" }, "respec")}
          aria-busy={pending === "respec"}
        >
          Respec
        </button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {CHARACTER_ATTRIBUTES.map(({ key, label, effect }) => {
          const total = currentStats[key];
          const allocated = Math.max(0, total - STAT_BASE);
          return (
            <div key={key} className="flex items-center justify-between gap-3 rounded-sm border border-line/70 bg-[#0d1118]/70 px-4 py-3">
              <div>
                <p className="font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.18em] text-[#8d7f6a]">
                  {label}
                </p>
                <p className="mt-1 text-xs text-[#a89b88]">{effect}</p>
                <p className="mt-1 text-xl font-semibold text-[#efe4ce]">
                  {total}
                  <span className="ml-2 text-[10px] uppercase tracking-[0.14em] text-[#8d7f6a]">
                    +{allocated} allocated
                  </span>
                </p>
              </div>
              <button
                type="button"
                className="btn-secondary flex h-8 w-8 shrink-0 items-center justify-center p-0 text-xl leading-none disabled:cursor-not-allowed disabled:opacity-40"
                disabled={availablePoints < 1 || pending !== null}
                onClick={() => void post({ stat: key }, key)}
                aria-label={`Add one point to ${label}`}
                aria-busy={pending === key}
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none">
                  <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </button>
            </div>
          );
        })}
      </div>
      {error ? (
        <p className="mt-3 text-sm text-[#e2a19a]" role="alert">{error}</p>
      ) : null}
    </>
  );
}
