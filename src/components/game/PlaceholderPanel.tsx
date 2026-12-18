import { Panel } from "@/components/ui/Panel";
import { GamePageFrame } from "@/components/game/GamePageFrame";

export function PlaceholderPanel({ title }: { title: string }) {
  return (
    <GamePageFrame>
    <div className="space-y-6">
      <div>
        <p className="font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.28em] text-[#a8895a]">
          Forbidden Path
        </p>
        <h1 className="mt-2 font-[family-name:var(--font-display)] text-3xl font-semibold tracking-wide text-[#f3e9d5]">
          {title}
        </h1>
      </div>
      <Panel className="p-8">
        <p className="font-[family-name:var(--font-display)] text-lg tracking-wide text-[#e8dcc5]">
          This path is still veiled.
        </p>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#b8ab96]">
          The road exists, but its trials have not yet been written into this age. Return when the
          chronicle opens further.
        </p>
      </Panel>
    </div>
    </GamePageFrame>
  );
}