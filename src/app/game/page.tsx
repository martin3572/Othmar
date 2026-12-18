import { requireCharacter } from "@/lib/auth";
import { Panel } from "@/components/ui/Panel";
import { GamePageFrame } from "@/components/game/GamePageFrame";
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
    <GamePageFrame>
    <div className="space-y-6">
      <div>
        <p className="font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.28em] text-[#a8895a]">
          Sanctum
        </p>
        <h1 className="mt-2 font-[family-name:var(--font-display)] text-3xl font-semibold tracking-wide text-[#f3e9d5]">
          Soul Record
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#b8ab96]">
          The marks you bear, the strength in your blood, and the fragments of memory still bound to your name.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Panel className="p-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.24em] text-[#8d7f6a]">
                Bearer
              </p>
              <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-semibold tracking-wide text-[#f3e9d5]">
                {character.name}
              </h2>
              <p className="mt-2 text-sm text-[#c8baa3]">
                Rank {character.level} · {race.name}
              </p>
              <p className="mt-3 text-sm italic leading-relaxed text-[#a89b88]">“{race.worldview}”</p>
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

          <div className="my-6 h-px bg-gradient-to-r from-transparent via-[#8a6a3f]/50 to-transparent" />

          <p className="mb-3 font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.22em] text-[#a8895a]">
            Attributes
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            {stats.map(([label, key]) => (
              <div key={key} className="rounded-sm border border-line/70 bg-[#0d1118]/70 px-4 py-3">
                <p className="font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.18em] text-[#8d7f6a]">
                  {label}
                </p>
                <p className="mt-1 text-xl font-semibold text-[#efe4ce]">{character[key]}</p>
              </div>
            ))}
          </div>
        </Panel>

        <Panel className="p-7">
          <p className="font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.24em] text-[#a8895a]">
            Memory
          </p>
          <p className="mt-4 font-[family-name:var(--font-display)] text-lg leading-relaxed tracking-wide text-[#f0e6d2]">
            {latest ? latest.title : "No fragment yet"}
          </p>
          <p className="mt-3 text-sm leading-relaxed text-[#b8ab96]">
            {unlockedChapters.length} of {chapterCount} fragments have returned to you.
          </p>
          <div className="my-6 h-px bg-gradient-to-r from-transparent via-[#8a6a3f]/50 to-transparent" />
          <p className="text-sm leading-relaxed text-[#a89b88]">
            The Century of Silence still swallows most of what was. Relics, ruined roads, and the depths
            below Othmar may yet give the past a voice.
          </p>
        </Panel>
      </div>

      <Panel className="p-7">
        <p className="font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.24em] text-[#a8895a]">
          Visage & Marks
        </p>
        <p className="mt-2 text-sm text-[#b8ab96]">
          The form you chose at the threshold. Its likeness will one day be carved into a true portrait.
        </p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {appearance.map((item) => (
            <div key={item.label} className="rounded-sm border border-line/70 bg-[#0d1118]/70 px-4 py-3">
              <p className="font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.18em] text-[#8d7f6a]">
                {item.label}
              </p>
              <p className="mt-1 text-sm font-medium text-[#efe4ce]">{item.value}</p>
            </div>
          ))}
        </div>
      </Panel>
    </div>
    </GamePageFrame>
  );
}