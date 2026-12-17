import Link from "next/link";
import type { Character } from "@prisma/client";
import { logoutAction } from "@/app/actions/auth";
import { getRace } from "@/lib/races";

export function TopBar({ character }: { character: Character }) {
  const race = getRace(character.race);
  const xpPercent = Math.min(100, character.xp);

  return (
    <header className="border-b border-line/80 bg-[#10151d]/90 px-6 py-3 backdrop-blur">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <Link
          href="/game"
          className="font-[family-name:var(--font-display)] text-sm font-semibold uppercase tracking-[0.24em] text-[#d6b07a] transition-colors hover:text-[#f0d49a]"
        >
          Othmar
        </Link>

        <div className="flex items-center gap-2">
          <span className="font-[family-name:var(--font-display)] text-sm tracking-wide text-[#f0e6d2]">
            {character.name}
          </span>
          <span
            className={`chip ${
              race.key === "VALKOR"
                ? "border-valkor/50 bg-valkor/10 text-valkor"
                : "border-morvath/50 bg-morvath/10 text-[#c7a8e4]"
            }`}
          >
            {race.name}
          </span>
        </div>

        <div className="min-w-[180px] flex-1">
          <div className="mb-1 flex justify-between font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.18em] text-[#b8ab96]">
            <span>Rank {character.level}</span>
            <span>{character.xp} XP</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full border border-line/60 bg-[#0b0f16]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#8a5e2e] to-[#d0a45f]"
              style={{ width: `${xpPercent}%` }}
            />
          </div>
        </div>

        <div className="flex items-center gap-4 font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.16em]">
          <span className="text-amber-300">{character.gold} coin</span>
          <span className="text-valkor">{character.energy} vigor</span>
        </div>

        <form action={logoutAction}>
          <button className="btn-secondary px-3 py-1.5 text-[10px]" type="submit">
            Leave Realm
          </button>
        </form>
      </div>
    </header>
  );
}