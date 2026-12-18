import React from 'react';
import Link from 'next/link';

const LOCATION_DATA: Record<number, any> = {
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

  if (!location) {
    return (
      <div className="min-h-screen bg-[#0b0d10] flex items-center justify-center text-[#f3e9d5]">
        <p>Location not found.</p>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full bg-[#0b0d10] flex items-center justify-center overflow-hidden">
      {/* Map Image Container */}
      <div className="w-full h-full flex items-center justify-center">
        <img 
          src={location.image} 
          alt={location.name} 
          className="max-w-full max-h-full object-contain shadow-2xl"
        />
      </div>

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

      <div className="absolute bottom-8 right-8">
        <Link href="/game/expeditions?offers=1" className="btn-primary px-6 py-2 shadow-[0_5px_15px_rgba(0,0,0,0.5)]">
          Available Quests / Expeditions
        </Link>
      </div>
    </div>
  );
}
