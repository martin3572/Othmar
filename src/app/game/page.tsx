import { requireCharacter } from "@/lib/auth";
import { Panel } from "@/components/ui/Panel";
import { getCharacterOverview } from "@/lib/game";
import { getRace } from "@/lib/races";
import { getAppearanceSummary } from "@/lib/appearance";

const stats = [
  ["Strength", "strength"],
  ["Agility", "agility"],
  ["Intelligence", "intelligence"],
  ["Endurance", "endurance"],
  ["Luck", "luck"],
] as const;

export default async function GameOverviewPage() {
  const { character } = await requireCharacter();
  const { unlockedChapters, chapterCount } = await getCharacterOverview(character.id);
  const race = getRace(character.race);
  const latest = unlockedChapters[0]?.chapter;
  const appearance = getAppearanceSummary(race.key, character);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.22em] text-bronze">Overview</p>
        <h1 className="mt-1 text-3xl font-semibold text-slate-100">Character</h1>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Panel className="p-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-2xl font-semibold text-slate-100">{character.name}</h2>
              <p className="mt-1 text-sm text-slate-400">Level {character.level} {race.name}</p>
              <p className="mt-2 text-xs italic text-slate-500">“{race.worldview}”</p>
            </div>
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

          <div className="mt-7 grid gap-3 sm:grid-cols-2">
            {stats.map(([label, key]) => (
              <div key={key} className="rounded-lg border border-line/70 bg-ink/40 px-4 py-3">
                <p className="text-[11px] uppercase tracking-wider text-slate-500">{label}</p>
                <p className="mt-1 text-xl font-semibold text-slate-100">{character[key]}</p>
              </div>
            ))}
          </div>
        </Panel>

        <Panel className="p-7">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Lore status</p>
          <p className="mt-3 text-lg font-medium text-slate-200">
            {latest ? `Chapter unlocked: ${latest.title}` : "No chapters unlocked"}
          </p>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            {unlockedChapters.length} of {chapterCount} chapters unlocked in the chronicle.
          </p>
          <p className="mt-6 text-xs leading-relaxed text-slate-500">
            The Century of Silence remains mostly unrecorded. New fragments surface through relics,
            expeditions and dungeon milestones.
          </p>
        </Panel>
      </div>

      <Panel className="p-7">
        <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Appearance template</p>
        <p className="mt-2 text-sm text-slate-400">
          Structured appearance data saved server-side. Visual assets will be attached to these values later.
        </p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {appearance.map((item) => (
            <div key={item.label} className="rounded-lg border border-line/70 bg-ink/40 px-4 py-3">
              <p className="text-[11px] uppercase tracking-wider text-slate-500">{item.label}</p>
              <p className="mt-1 text-sm font-medium text-slate-100">{item.value}</p>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}
