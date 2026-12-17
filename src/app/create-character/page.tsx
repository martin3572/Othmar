import { redirect } from "next/navigation";
import { createCharacterAction } from "@/app/actions/character";
import { CreateCharacterForm } from "@/components/character/CreateCharacterForm";
import { Panel } from "@/components/ui/Panel";
import { requireUser } from "@/lib/auth";
import { WORLD_SUBTITLE, WORLD_TITLE } from "@/lib/lore";

export default async function CreateCharacterPage() {
  const user = await requireUser();
  if (user.character) redirect("/game");

  return (
    <main className="mx-auto min-h-screen max-w-5xl px-6 py-14">
      <div className="mb-8 max-w-3xl">
        <p className="font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.32em] text-[#a8895a]">
          {WORLD_TITLE} · {WORLD_SUBTITLE}
        </p>
        <h1 className="mt-3 font-[family-name:var(--font-display)] text-3xl font-semibold tracking-wide text-[#f3e9d5] sm:text-4xl">
          Shape the One Who Walks the Ash
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-[#b8ab96] sm:text-base">
          Before steel and class, there is the body itself: the face, the scars, the runes and the marks
          left by a broken age. Choose the form that will carry your name through Othmar.
        </p>
      </div>

      <Panel className="p-7 sm:p-8">
        <CreateCharacterForm action={createCharacterAction} />
      </Panel>
    </main>
  );
}