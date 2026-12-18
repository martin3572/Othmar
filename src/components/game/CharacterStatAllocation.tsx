"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CHARACTER_ATTRIBUTES, type CharacterStatKey } from "@/lib/progression";

type Props = {
  stats: Record<CharacterStatKey, number>;
  unspentStatPoints: number;
};

export function CharacterStatAllocation({ stats, unspentStatPoints }: Props) {
  const router = useRouter();
  const [currentStats, setCurrentStats] = useState(stats);
  const [availablePoints, setAvailablePoints] = useState(unspentStatPoints);
  const [pendingStat, setPendingStat] = useState<CharacterStatKey | null>(null);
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

  async function allocate(stat: CharacterStatKey) {
    setPendingStat(stat);
    setError(null);
    try {
      const response = await fetch("/api/character/stats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stat }),
      });
      const result = (await response.json().catch(() => null)) as {
        error?: unknown;
        character?: Record<CharacterStatKey, number> & { unspentStatPoints: number };
      } | null;
      if (!response.ok) {
        setError(
          typeof result?.error === "string"
            ? result.error
            : `Could not save the stat point (HTTP ${response.status}).`,
        );
        return;
      }
      if (!result?.character) {
        setError("The server did not return the updated character stats. Please refresh.");
        return;
      }
      setCurrentStats({
        strength: result.character.strength,
        agility: result.character.agility,
        intelligence: result.character.intelligence,
        endurance: result.character.endurance,
        luck: result.character.luck,
      });
      setAvailablePoints(result.character.unspentStatPoints);
      router.refresh();
    } catch {
      setError("Could not save your stat allocation. Please try again.");
    } finally {
      setPendingStat(null);
    }
  }

  return (
    <>
      {availablePoints > 0 ? (
        <p className="mb-3 font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.18em] text-[#c0a26c]">
          You have {availablePoints} available points to assign
        </p>
      ) : null}
      <div className="grid gap-3 sm:grid-cols-2">
        {CHARACTER_ATTRIBUTES.map(({ key, label, effect }) => (
          <div key={key} className="flex items-center justify-between gap-3 rounded-sm border border-line/70 bg-[#0d1118]/70 px-4 py-3">
            <div>
              <p className="font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.18em] text-[#8d7f6a]">
                {label}
              </p>
              <p className="mt-1 text-xs text-[#a89b88]">{effect}</p>
              <p className="mt-1 text-xl font-semibold text-[#efe4ce]">{currentStats[key]}</p>
            </div>
            <button
              type="button"
              className="btn-secondary flex h-8 w-8 shrink-0 items-center justify-center p-0 text-xl leading-none disabled:cursor-not-allowed disabled:opacity-40"
              disabled={availablePoints < 1 || pendingStat !== null}
              onClick={() => void allocate(key)}
              aria-label={`Add one point to ${label}`}
              aria-busy={pendingStat === key}
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none">
                <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        ))}
      </div>
      {error ? (
        <p className="mt-3 text-sm text-[#e2a19a]" role="alert">{error}</p>
      ) : null}
    </>
  );
}
