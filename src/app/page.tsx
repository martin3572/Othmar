import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { Panel } from "@/components/ui/Panel";
import { INTRO_PARAGRAPHS, WORLD_SUBTITLE, WORLD_TITLE } from "@/lib/lore";

export default async function HomePage() {
  const user = await getCurrentUser();

  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col items-center justify-center px-6 py-16">
      <div className="text-center">
        <p className="text-xs uppercase tracking-[0.35em] text-bronze">{WORLD_SUBTITLE}</p>
        <h1 className="mt-5 text-5xl font-semibold tracking-tight text-slate-100 sm:text-6xl">
          {WORLD_TITLE}
        </h1>
        <p className="mt-3 text-sm uppercase tracking-[0.3em] text-slate-500">One hundred years of silence</p>
      </div>

      <div className="mx-auto mt-10 max-w-3xl space-y-4 text-center">
        {INTRO_PARAGRAPHS.map((paragraph, index) => (
          <p
            key={index}
            className={
              index === 0
                ? "text-lg font-medium text-slate-200"
                : "text-sm leading-relaxed text-slate-400"
            }
          >
            {paragraph}
          </p>
        ))}
      </div>

      <div className="mt-10 flex flex-wrap justify-center gap-3">
        {user ? (
          <Link className="btn-primary" href={user.character ? "/game" : "/create-character"}>
            Enter game
          </Link>
        ) : (
          <>
            <Link className="btn-primary" href="/login">
              Sign in
            </Link>
            <Link className="btn-secondary" href="/register">
              Register
            </Link>
          </>
        )}
      </div>

      <Panel className="mt-14 w-full p-6 text-left">
        <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Phase 1</p>
        <p className="mt-2 text-sm leading-relaxed text-slate-400">
          Runnable skeleton for Othmar: accounts, race selection (Valkor / Morvath), structured
          appearance templates, character overview, and a chronicle seeded from the story outline.
        </p>
      </Panel>
    </main>
  );
}
