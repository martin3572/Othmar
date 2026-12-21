import { requireCharacter } from "@/lib/auth";
import { Panel } from "@/components/ui/Panel";
import { getChronicle } from "@/lib/character-overview";
import { GamePageFrame } from "@/components/game/GamePageFrame";

export default async function ChroniclePage() {
  const { character } = await requireCharacter();
  const chapters = await getChronicle(character.id);

  return (
    <GamePageFrame>
    <div className="space-y-6">
      <div>
        <p className="font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.28em] text-[#a8895a]">
          Chronicle
        </p>
        <h1 className="mt-2 font-[family-name:var(--font-display)] text-3xl font-semibold tracking-wide text-[#f3e9d5]">
          Fragments of the Lost Age
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#b8ab96]">
          What was torn from memory returns in shards. Some truths are recovered. Others are only endured.
        </p>
      </div>

      <div className="space-y-3">
        {chapters.map((chapter) => (
          <Panel
            key={chapter.id}
            className={`p-5 ${chapter.isUnlocked ? "" : "border-line/50 bg-[#11151d]/55 opacity-75"}`}
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.22em] text-[#8d7f6a]">
                  Fragment {chapter.number}
                </p>
                <h2 className="mt-2 font-[family-name:var(--font-display)] text-lg font-semibold tracking-wide text-[#f0e6d2]">
                  {chapter.title}
                </h2>
              </div>
              <span
                className={`chip ${
                  chapter.isUnlocked
                    ? "border-bronze/50 bg-bronze/10 text-[#e3c286]"
                    : "border-line text-[#8b8275]"
                }`}
              >
                {chapter.isUnlocked ? "Unsealed" : "Sealed"}
              </span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-[#c2b6a1]">
              {chapter.isUnlocked ? chapter.summary : "This memory remains sealed behind silence and ruin."}
            </p>
          </Panel>
        ))}
      </div>
    </div>
    </GamePageFrame>
  );
}
