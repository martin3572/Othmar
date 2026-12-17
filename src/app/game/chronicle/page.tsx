import { requireCharacter } from "@/lib/auth";
import { Panel } from "@/components/ui/Panel";
import { getChronicle } from "@/lib/game";

export default async function ChroniclePage() {
  const { character } = await requireCharacter();
  const chapters = await getChronicle(character.id);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.22em] text-bronze">Chronicle</p>
        <h1 className="mt-1 text-3xl font-semibold text-slate-100">Story fragments</h1>
      </div>

      <div className="space-y-3">
        {chapters.map((chapter) => (
          <Panel key={chapter.id} className={`p-5 ${chapter.isUnlocked ? "" : "opacity-60"}`}>
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.2em] text-slate-500">
                  Chapter {chapter.number}
                </p>
                <h2 className="mt-1 text-lg font-semibold text-slate-100">{chapter.title}</h2>
              </div>
              <span
                className={`chip ${
                  chapter.isUnlocked
                    ? "border-bronze/50 bg-bronze/10 text-bronze"
                    : "border-line text-slate-500"
                }`}
              >
                {chapter.isUnlocked ? "Unlocked" : "Locked"}
              </span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-slate-400">
              {chapter.isUnlocked ? chapter.summary : "This fragment is still locked."}
            </p>
          </Panel>
        ))}
      </div>
    </div>
  );
}
