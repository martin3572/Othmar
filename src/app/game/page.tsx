import { requireCharacter } from "@/lib/auth";
import { Panel } from "@/components/ui/Panel";
import { GamePageFrame } from "@/components/game/GamePageFrame";
import { getCharacterOverview } from "@/lib/character-overview";
import { getRace } from "@/lib/races";
import { CharacterStatAllocation } from "@/components/game/CharacterStatAllocation";
import { getInventory } from "@/lib/inventory";
import { deriveStats } from "@/lib/items";

export default async function GameOverviewPage() {
  const { character } = await requireCharacter();
  const [{ unlockedChapters, chapterCount }, inventory] = await Promise.all([
    getCharacterOverview(character.id),
    getInventory(character.id),
  ]);
  const race = getRace(character.race);
  const latest = unlockedChapters[0]?.chapter;
  const stats = deriveStats(inventory.character, inventory.equipment);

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
                Level {character.level} · {race.name}
              </p>
              <p className="mt-3 text-sm italic leading-relaxed text-[#a89b88]">"{race.worldview}"</p>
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
          <CharacterStatAllocation
            stats={{
              strength: character.strength,
              agility: character.agility,
              intelligence: character.intelligence,
              endurance: character.endurance,
              luck: character.luck,
            }}
            unspentStatPoints={character.unspentStatPoints}
          />
        </Panel>

        <Panel className="p-7">
          <p className="font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.24em] text-[#a8895a]">
            Combat Stats
          </p>
          <p className="mt-2 text-sm leading-relaxed text-[#b8ab96]">
            Derived from your attributes and equipped gear. Level does not directly increase combat power.
          </p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {[
              { label: "Attack", value: `${stats.attackMin} - ${stats.attackMax}`, accent: "#e6c87a" },
              { label: "Defense", value: String(stats.defense), accent: "#9db7d4" },
              { label: "Health", value: `${stats.maxHp} HP`, accent: "#c96a5a" },
              { label: "Mana", value: `${stats.maxMana} MP`, accent: "#7aa8d8" },
              { label: "Crit Chance", value: `${stats.critChance}%`, accent: "#d6b07a" },
              { label: "Evasion", value: `${stats.evasionChance}%`, accent: "#9cc48a" },
            ].map((stat) => (
              <div key={stat.label} className="rounded-sm border border-line/70 bg-[#0d1118]/70 px-4 py-3">
                <p className="font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.18em] text-[#8d7f6a]">
                  {stat.label}
                </p>
                <p className="mt-1 text-xl font-semibold" style={{ color: stat.accent }}>
                  {stat.value}
                </p>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs leading-relaxed text-[#8d7f6a]">
            Armor penetration {Math.round(stats.armorPenetration * 1000) / 10}% · Endurance DR {Math.round(stats.enduranceDr * 1000) / 10}%.
          </p>
        </Panel>
      </div>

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
    </GamePageFrame>
  );
}
