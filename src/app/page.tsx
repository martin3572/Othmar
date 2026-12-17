import Image from "next/image";
import Link from "next/link";
import heroImage from "../../assets/world/ComfyUI_00053_.png";
import { getCurrentUser } from "@/lib/auth";
import { INTRO_PARAGRAPHS, WORLD_SUBTITLE, WORLD_TITLE } from "@/lib/lore";

export default async function HomePage() {
  const user = await getCurrentUser();

  return (
    <main className="relative isolate flex min-h-screen items-center justify-center overflow-hidden bg-ink px-6 py-16 sm:py-20">
      {/* Background image: full-bleed, responsive cover. Tweak object-position if the focal point shifts. */}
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

      {/* Scrim layers: keep these easy to tune. Increase opacity for stronger contrast, decrease for more image. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[linear-gradient(to_bottom,rgba(5,7,10,0.76)_0%,rgba(8,10,14,0.46)_28%,rgba(8,10,14,0.60)_58%,rgba(5,7,10,0.94)_100%)]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_75%_62%_at_50%_44%,rgba(8,10,14,0.84)_0%,rgba(8,10,14,0.60)_42%,rgba(8,10,14,0.22)_74%,rgba(8,10,14,0.46)_100%)]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[linear-gradient(to_right,rgba(5,7,10,0.66)_0%,rgba(5,7,10,0.14)_22%,rgba(5,7,10,0.14)_78%,rgba(5,7,10,0.72)_100%)]"
      />

      <div className="relative mx-auto flex w-full max-w-5xl flex-col items-center text-center">
        <p className="font-[family-name:var(--font-display)] text-[11px] font-semibold uppercase tracking-[0.42em] text-[#d6b07a] drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)] sm:text-xs">
          {WORLD_SUBTITLE}
        </p>
        <h1 className="mt-5 font-[family-name:var(--font-display)] text-5xl font-semibold tracking-[0.08em] text-[#f6efe2] drop-shadow-[0_6px_28px_rgba(0,0,0,0.98)] sm:text-6xl lg:text-7xl">
          {WORLD_TITLE}
        </h1>
        <div className="ornament mt-6 w-full max-w-md text-[10px] uppercase tracking-[0.35em] drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
          One hundred years of silence
        </div>

        <div className="mx-auto mt-10 max-w-3xl space-y-4 rounded-sm border border-[#8a6a3f]/15 bg-black/18 px-5 py-7 shadow-[0_16px_50px_rgba(0,0,0,0.28)] backdrop-blur-[2px] sm:px-10">
          {INTRO_PARAGRAPHS.map((paragraph, index) => (
            <p
              key={index}
              className={
                index === 0
                  ? "font-[family-name:var(--font-display)] text-lg font-medium leading-relaxed tracking-wide text-[#f3e8d2] drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)] sm:text-xl"
                  : index === INTRO_PARAGRAPHS.length - 1
                    ? "text-sm leading-relaxed text-[#efe3c8] drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)] sm:text-base sm:leading-8"
                    : "text-sm leading-relaxed text-[#ddd1bc] drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)] sm:text-base sm:leading-8"
              }
            >
              {paragraph}
            </p>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap justify-center gap-4">
          {user ? (
            <Link
              className="btn-primary min-w-[180px] shadow-[0_10px_28px_rgba(0,0,0,0.5)]"
              href={user.character ? "/game" : "/create-character"}
            >
              Continue the Journey
            </Link>
          ) : (
            <>
              <Link className="btn-primary min-w-[170px] shadow-[0_10px_28px_rgba(0,0,0,0.5)]" href="/login">
                Enter the Realm
              </Link>
              <Link
                className="btn-secondary min-w-[170px] border-[#b79a6a]/30 bg-black/35 text-[#f0e6d2] shadow-[0_10px_28px_rgba(0,0,0,0.4)] backdrop-blur-sm hover:bg-black/55"
                href="/register"
              >
                Bind Your Name
              </Link>
            </>
          )}
        </div>

        <p className="mt-14 font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.28em] text-[#cdb58f]/80 drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
          The road remembers what men forget
        </p>
      </div>
    </main>
  );
}