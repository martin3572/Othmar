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
    <main className="mx-auto min-h-screen max-w-4xl px-6 py-14">
      <div className="mb-8">
        <p className="text-xs uppercase tracking-[0.25em] text-bronze">
          {WORLD_TITLE} - {WORLD_SUBTITLE}
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-slate-100">Shape your body, choose your side</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">
          You are creating the creature itself: face, rune scars, growths and name. Class-based clothing
          and equipment are intentionally left out for now. Valkor and Morvath share a related origin,
          but stand on opposite sides of the same forgotten century.
        </p>
      </div>

      <Panel className="p-7">
        <CreateCharacterForm action={createCharacterAction} />
      </Panel>
    </main>
  );
}
