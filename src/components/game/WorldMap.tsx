import React, { useState, useEffect } from 'react';

const LOCATIONS = [
  { id: 1, name: "Vesperfall", x: 20, y: 35, unlocked: true, description: "A village bathed in perpetual twilight, where the lanterns never dim.", image: "/assets/world/ComfyUI_00053_.png" },
  { id: 2, name: "Mirewatch", x: 45, y: 60, unlocked: true, description: "A decaying outpost guarding the edge of the Great Mire.", image: "/assets/world/ComfyUI_00053_.png" },
  { id: 3, name: "Nullgard", x: 10, y: 80, unlocked: false, description: "The silent fortress of the void-touched.", image: "/assets/world/ComfyUI_00053_.png" },
  { id: 4, name: "The Pit of Oaths", x: 70, y: 20, unlocked: false, description: "A subterranean abyss where promises are forged in blood.", image: "/assets/world/ComfyUI_00053_.png" },
  { id: 5, name: "Duskrend", x: 85, y: 45, unlocked: false, description: "The city of shadows, where the sun fears to tread.", image: "/assets/world/ComfyUI_00053_.png" },
  { id: 6, name: "Cinderwall", x: 30, y: 15, unlocked: false, description: "A scorched bastion built from the bones of a fallen giant.", image: "/assets/world/ComfyUI_00053_.png" },
  { id: 7, name: "The Sunken Vaults", x: 60, y: 85, unlocked: false, description: "Submerged ruins holding the secrets of a drowned civilization.", image: "/assets/world/ComfyUI_00053_.png" },
  { id: 8, name: "Othmar’s Spire", x: 50, y: 50, unlocked: false, description: "The pinnacle of the realm, reaching toward the heavens.", image: "/assets/world/ComfyUI_00053_.png" },
];

export function WorldMap() {
  const [selectedLocation, setSelectedLocation] = useState<typeof LOCATIONS[0] | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isModalOpen) {
        setIsModalOpen(false);
        setSelectedLocation(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isModalOpen]);

  const handleMapClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      const rect = e.currentTarget.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;
      console.log(`x: ${x.toFixed(1)}, y: ${y.toFixed(1)}`);
    }
  };

  return (
    <div className="relative w-full aspect-[16/9] bg-[#0b0d10] border border-line/40 rounded-sm overflow-hidden group">
      {/* Background Image */}
      <img 
        src="/assets/world/Gemini_Generated_Image.jpeg" 
        alt="World Map" 
        className="w-full h-full object-cover opacity-80"
      />

      {/* Pins */}
      {LOCATIONS.map((loc) => (
        <div
          key={loc.id}
          onClick={(e) => {
            e.stopPropagation();
            if (loc.unlocked) {
              setSelectedLocation(loc);
              setIsModalOpen(true);
            }
          }}
          className={`absolute cursor-pointer transition-all duration-300 hover:scale-125 ${
            loc.unlocked 
              ? "group" 
              : ""
          }`}
          style={{
            left: `${loc.x}%`,
            top: `${loc.y}%`,
            transform: 'translate(-50%, -50%)',
          }}
        >
          {loc.unlocked ? (
            <div className="flex flex-col items-center">
              <div className="relative p-1 rounded border-2 border-[#d4af37] bg-[#0b0d10] shadow-[0_0_15px_rgba(212,175,55,0.3)] group-hover:shadow-[0_0_25px_rgba(212,175,55,0.6)] transition-all">
                <div className="bg-[#d4af37] text-[#0b0d10] px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider">
                  {loc.name}
                </div>
              </div>
            </div>
          ) : (
            <div className="relative group">
              <div className="bg-[#d4af37]/20 border border-[#d4af37]/50 text-[#d4af37] w-6 h-6 flex items-center justify-center rounded-full font-bold text-sm">
                ?
              </div>
              {/* Tooltip */}
              <div className="absolute bottom-full mb-2 hidden group-hover:block bg-[#1a1f2b] border border-[#d4af37]/50 p-2 rounded whitespace-nowrap text-[10px] text-[#f0e6d2] z-10">
                Neobjavená lokácia
              </div>
            </div>
          )}
        </div>
      ))}

      {/* Dev Tool Overlay (Invisible but clickable) */}
      <div 
        className="absolute inset-0 cursor-crosshair" 
        onClick={handleMapClick}
      />

      {/* Modal / Overlay */}
      {isModalOpen && selectedLocation && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-md p-4 animate-in fade-in duration-300">
          <div className="relative max-w-4xl w-full bg-[#0d1118] border border-[#d4af37]/30 rounded-sm overflow-hidden shadow-[0_0_50px_rgba(0,0,0,0.8)]">
            <div className="aspect-video relative">
              <img 
                src={selectedLocation.image} 
                alt={selectedLocation.name} 
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0d1118] via-transparent to-transparent" />
            </div>
            <div className="p-8">
              <h2 className="font-[family-name:var(--font-display)] text-4xl font-semibold tracking-wide text-[#f3e9d5] mb-4">
                {selectedLocation.name}
              </h2>
              <p className="text-lg leading-relaxed text-[#b8ab96] max-w-2xl">
                {selectedLocation.description}
              </p>
              <div className="mt-8 flex justify-end">
                <button 
                  onClick={() => {
                    setIsModalOpen(false);
                    setSelectedLocation(null);
                  }}
                  className="btn-secondary px-6 py-2 border border-[#d4af37] text-[#d4af37] hover:bg-[#d4af37] hover:text-[#0b0d10] transition-colors"
                >
                  Späť na mapu
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
