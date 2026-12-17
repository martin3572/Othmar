import Image from "next/image";
import { redirect } from "next/navigation";
import { createCharacterAction } from "@/app/actions/character";
import { CreateCharacterForm } from "@/components/character/CreateCharacterForm";
import { Panel } from "@/components/ui/Panel";
import { requireUser } from "@/lib/auth";
import { WORLD_SUBTITLE, WORLD_TITLE } from "@/lib/lore";
import heroImage from "../../../assets/world/ComfyUI_00053_.png";

export default async function CreateCharacterPage() {
  const user = await requireUser();
  if (user.character) redirect("/game");

  return (
    <main className="relative isolate min-h-screen overflow-hidden bg-ink px-6 py-14 sm:py-16">
      <div className="absolute inset-0 -z-20">
        <Image
          src={heroImage}
          alt="Ruined stone stairs rising toward misty towers in the kingdom of Othmar"
          fill
          priority
          sizes="100vw"
          className="object-cover object-[center_40%]"
        />
      </div>

      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[linear-gradient(to_bottom,rgba(5,7,10,0.86)_0%,rgba(8,10,14,0.72)_30%,rgba(8,10,14,0.78)_65%,rgba(5,7,10,0.96)_100%)]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_78%_70%_at_50%_45%,rgba(8,10,14,0.74)_0%,rgba(8,10,14,0.56)_48%,rgba(8,10,14,0.34)_100%)]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[linear-gradient(to_right,rgba(5,7,10,0.72)_0%,rgba(5,7,10,0.28)_20%,rgba(5,7,10,0.28)_80%,rgba(5,7,10,0.74)_100%)]"
      />

      <div className="relative mx-auto max-w-6xl">
        <div className="mb-8 max-w-3xl">
          <p className="font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.32em] text-[#d6b07a] drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
            {WORLD_TITLE} · {WORLD_SUBTITLE}
          </p>
          <h1 className="mt-3 font-[family-name:var(--font-display)] text-3xl font-semibold tracking-wide text-[#f3e9d5] drop-shadow-[0_4px_18px_rgba(0,0,0,0.95)] sm:text-4xl">
            Shape the One Who Walks the Ash
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#d2c5ae] drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)] sm:text-base">
            Before steel and class, there is the body itself: the face, the scars, the runes and the marks
            left by a broken age. Every choice below is reflected in the likeness before you.
          </p>
        </div>

        <Panel className="border-line/70 bg-[#111722]/86 p-5 shadow-[0_24px_80px_rgba(0,0,0,0.55)] backdrop-blur-md sm:p-7">
          <CreateCharacterForm action={createCharacterAction} />
        </Panel>
      </div>
    </main>
  );
}
