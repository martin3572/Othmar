import Link from "next/link";
import type { Character } from "@prisma/client";
import { logoutAction } from "@/app/actions/auth";
import { getRace } from "@/lib/races";

export function TopBar({ character }: { character: Character }) {
  const race = getRace(character.race);
  const xpPercent = Math.min(100, character.xp);

  return (
    <header className="border-b border-line/80 bg-slate-deep/80 px-6 py-3 backdrop-blur">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <Link href="/game" className="text-sm font-semibold uppercase tracking-[0.18em] text-bronze">
          Othmar
        </Link>

        <div className="flex items-center gap-2">
          <span className="font-semibold text-slate-100">{character.name}</span>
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
          <div className="mb-1 flex justify-between text-[11px] uppercase tracking-wider text-slate-400">
            <span>Level {character.level}</span>
            <span>{character.xp} XP</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-ink">
            <div className="h-full rounded-full bg-bronze" style={{ width: `${xpPercent}%` }} />
          </div>
        </div>

        <div className="flex items-center gap-4 text-sm">
          <span className="text-amber-300">{character.gold} gold</span>
          <span className="text-valkor">{character.energy} energy</span>
        </div>

        <form action={logoutAction}>
          <button className="btn-secondary px-3 py-1.5 text-xs" type="submit">
            Sign out
          </button>
        </form>
      </div>
    </header>
  );
}
