import Link from "next/link";
import type { Character } from "@prisma/client";
import { logoutAction } from "@/app/actions/auth";
import { getRace } from "@/lib/races";
import { MAX_CHARACTER_LEVEL, xpRequiredForLevel } from "@/lib/progression";

export function TopBar({ character, isAdmin = false }: { character: Character; isAdmin?: boolean }) {
  const race = getRace(character.race);
  const xpRequired = xpRequiredForLevel(character.level);
  const atLevelCap = character.level >= MAX_CHARACTER_LEVEL;
  const xpPercent = atLevelCap ? 100 : Math.min(100, (character.xp / xpRequired) * 100);
  const xpLabel = atLevelCap ? "MAX LEVEL" : `${character.xp} / ${xpRequired} XP`;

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
            <span>Level {character.level}</span>
            <span>{xpLabel}</span>
          </div>
          <div
            className="h-1.5 overflow-hidden rounded-full border border-line/60 bg-[#0b0f16]"
            title={atLevelCap ? "Maximum character level reached" : `${character.xp} / ${xpRequired} XP to level ${character.level + 1}`}
            aria-label={atLevelCap ? "Maximum character level reached" : `${character.xp} of ${xpRequired} XP to the next level`}
            tabIndex={0}
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#8a5e2e] to-[#d0a45f]"
              style={{ width: `${xpPercent}%` }}
            />
          </div>
        </div>

        <div className="flex items-center gap-4 font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.16em]">
          <span className="text-amber-300">{character.gold} coin</span>
          <span className="text-[#d6b07a]">{character.ashSeals} Ash Seals</span>
          {isAdmin ? (
            <>
              <Link
                href="/admin/items"
                className="flex items-center gap-1 text-[#d4af37] hover:text-[#f0e6d2] transition-colors"
              >
                ITEM BUILDER
              </Link>
              <Link
                href="/admin/enemies"
                className="flex items-center gap-1 text-[#d4af37] hover:text-[#f0e6d2] transition-colors"
              >
                ENEMY BUILDER
              </Link>
            </>
          ) : null}
          <Link 
            href="/game/map" 
            className="flex items-center gap-1 text-[#d4af37] hover:text-[#f0e6d2] transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l6-3V5.618a1 1 0 011.447-.894L21 7m0 13l-6-3" />
            </svg>
            MAPA
          </Link>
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