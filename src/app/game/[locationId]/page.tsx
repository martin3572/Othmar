import Link from 'next/link';
import { redirect } from "next/navigation";
import { requireCharacter } from "@/lib/auth";
import { getExpeditionQueueState } from "@/lib/expeditions";
import { VESPERFALL_DISTRICTS } from "@/lib/vesperfall-districts";

const LOCATION_DATA: Record<number, { name: string; image: string }> = {
  1: { name: "Vesperfall", image: "/assets/world/vesperfall.png" },
  2: { name: "Mirewatch", image: "/assets/world/mirewatch.png" },
  3: { name: "Nullgard", image: "/assets/world/nullgard.png" },
  4: { name: "Pit of Oaths", image: "/assets/world/pit_of_oaths.png" },
  5: { name: "Sunken Vaults", image: "/assets/world/sunken_vaults.png" },
  6: { name: "Othmar’s Spire", image: "/assets/world/ComfyUI_00053_.png" },
  7: { name: "Cinderwall", image: "/assets/world/cinderwall.png" },
  8: { name: "Duskrend", image: "/assets/world/ComfyUI_00053_.png" },
  9: { name: "Voidreach", image: "/assets/world/voidreach.png" },
};

export default async function LocationMapPage({ params }: { params: Promise<{ locationId: string }> }) {
  const resolvedParams = await params;
  const id = parseInt(resolvedParams.locationId);
  const location = LOCATION_DATA[id];
  const { character } = await requireCharacter();
  const expeditionState = await getExpeditionQueueState(character.id);

  if (expeditionState.active) redirect("/game/expeditions");

  if (!location) {
    return (
      <div className="min-h-screen bg-[#0b0d10] flex items-center justify-center text-[#f3e9d5]">
        <p>Location not found.</p>
      </div>
    );
  }

  return (
    <div className="relative h-[calc(100dvh-18rem)] min-h-[240px] w-full overflow-hidden bg-[#0b0d10] md:h-[calc(100dvh-5rem)]">
      {/* Map Image Container */}
      {id === 1 ? (
        <div className="relative inline-block h-full max-w-full align-top">
          <img
            src={location.image}
            alt={location.name}
            className="h-full w-auto max-w-full object-contain object-left-top shadow-2xl"
          />
          <div className="absolute inset-0">
            {VESPERFALL_DISTRICTS.map((district) => (
              <Link
                key={district.id}
                href={`/game/vesperfall/${district.id}`}
                aria-label={district.name}
                className="group absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center outline-none focus-visible:z-20"
                style={{ left: `${district.sceneX}%`, top: `${district.sceneY}%` }}
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#d4af37]/90 bg-[#10141b]/95 font-serif text-lg text-[#e2bd78] shadow-[0_3px_12px_rgba(0,0,0,0.85)] transition group-hover:scale-110 group-hover:bg-[#2b2114] group-focus-visible:ring-2 group-focus-visible:ring-[#f0d49a]">
                  {district.icon}
                </span>
                <span className="mt-1 whitespace-nowrap rounded-sm border border-[#806746]/85 bg-[#10141b]/95 px-2 py-1 font-[family-name:var(--font-display)] text-[8px] uppercase tracking-[0.08em] text-[#f0e6d2] shadow-lg transition group-hover:border-[#d4af37] group-focus-visible:border-[#d4af37]">
                  {district.shortName}
                </span>
              </Link>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex h-full w-full items-start justify-start">
          <img
            src={location.image}
            alt={location.name}
            className="h-full w-auto max-w-full object-contain object-left-top shadow-2xl"
          />
        </div>
      )}

      {/* UI Overlay - Title */}
      <div className="absolute top-0 left-0 p-8 bg-gradient-to-b from-[#0d1118]/90 to-transparent w-full pointer-events-none">
        <h1 className="font-[family-name:var(--font-display)] text-3xl lg:text-5xl font-semibold tracking-wide text-[#f3e9d5]">
          {location.name}
        </h1>
      </div>

      {/* UI Overlay - Back Button */}
      <div className="absolute top-8 right-8">
        <Link 
          href="/game/map"
          className="btn-secondary px-6 py-2 border border-[#d4af37] text-[#d4af37] hover:bg-[#d4af37] hover:text-[#0b0d10] transition-colors shadow-[0_5px_15px_rgba(0,0,0,0.5)]"
        >
          Back to Map
        </Link>
      </div>

    </div>
  );
}
