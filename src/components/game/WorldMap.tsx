"use client";

import React, { useState, useEffect } from 'react';
import { travelToLocationAction } from "@/app/actions/world";

const LOCATIONS = [
  { id: 1, name: "Vesperfall", x: 34.5, y: 63.0, type: "PvE (Starting Hub / Sanctuary)", requirements: "Level 1+ (No PvP kills required)", unlocked: true, description: "Perched where salt-heavy sea spray meets weathered timber piers, Vesperfall is the first foothold into the fractured realm of Othmar. Once a bustling maritime harbor welcoming ships from distant coasts, it now serves as a fragile refuge for drifters, scavengers, and newcomers trying to piece together a kingdom that has slipped out of living memory. Oil lanterns flicker through coastal fog at dusk while rumors trade faster than coin—speaking of faded royal charters, silent watchtowers inland, and a quiet forgetting that seems to claim names and histories alike. For any traveler taking their first steps into Othmar, Vesperfall is where worn gear is mended, supplies are gathered, and the grim weight of the realm begins to sink in.", image: "/assets/world/vesperfall.png", bgImage: "/assets/world/scroll_bg.png" },
  { id: 2, name: "Mirewatch", x: 47.0, y: 31.5, type: "PvE (Frontier Outpost)", requirements: "Level 5+ (No PvP kills required)", unlocked: true, description: "Set along overgrown trails where creeping mist presses against cracked stone defenses, Mirewatch stands as the first real trial beyond the relative calm of the shore. Its weathered ramparts and quiet watch-posts once held border garrisons tasked with spotting movement from the shadowed interior before danger could reach the docks. Today, the old patrols have vanished or been forgotten, leaving behind rusted ironwork, half-legible dispatches, and creatures drawn to the damp wilds. Mirewatch marks the moment a wanderer leaves safe shelter behind and steps into a land where the old order has already come apart.", image: "/assets/world/mirewatch.png", bgImage: "/assets/world/scroll_bg.png" },
  { id: 3, name: "Nullgard", x: 56.5, y: 69.5, type: "PvE / Contested Hub (Central Stronghold)", requirements: "Level 20+ (Optional: 10+ PvP kills for faction trials)", unlocked: true, description: "Rising like a heavy iron anchor across the heart of the region, Nullgard is a massive fortified stronghold whose walls have outlived the certainty of the crown they once served. During the height of Othmar, command decrees and regional authority flowed through its courtyards, binding distant roads and garrisons together. Now, beneath its towering stone keep, remnants of old law rub shoulders with hardened mercenaries, rival ambitions, and quiet power struggles over whatever legitimacy remains in a nameless age. Entering Nullgard means stepping into the crossroads of the realm—a place of greater opportunities, sharper dangers, and choices that echo far beyond its gates.", image: "/assets/world/nullgard.png", bgImage: "/assets/world/scroll_bg.png" },
  { id: 4, name: "Pit of Oaths", x: 56.5, y: 36.5, type: "PvP (Combat Arena)", requirements: "Level 30+ AND at least 15 PvP kills", unlocked: true, description: "Carved as a sunken, circular ring of worn stone and trampled earth amid rugged highlands, Pit of Oaths has long been a stage where words carry no weight and survival writes the only record. In eras long past, warriors gathered here to swear binding vows in blood, settle feuds without mercy, and prove whether their strength matched their boast. The surrounding cliffs and wind-scoured stone still seem to hold the echo of old crowd roars and clashing steel. Those who step onto its floor do not come for quiet exploration—they come to test their build, claim hard-won glory, and risk everything against another player’s blade.", image: "/assets/world/pit_of_oaths.png", bgImage: "/assets/world/long_scroll_bg.png" },
  { id: 5, name: "Sunken Vaults", x: 78.0, y: 27.5, type: "PvE (Subterranean Dungeon)", requirements: "Level 45+ (No PvP kills required)", unlocked: true, description: "Hidden within cold, damp rock entrances where daylight barely penetrates, Sunken Vaults descend into subterranean halls built to keep secrets buried. Long before Othmar fell into ruin, its rulers and scholars sealed away relics, forbidden ledgers, and dangerous works that were never meant to be spoken of openly. Down in the claustrophobic dark, stagnant air, ancient mechanisms, and forgotten guardians protect treasures that cannot be found along open roads. Every chamber pushed deeper into the vaults trades safety for rare rewards—and brings travelers closer to the darker truths behind the kingdom’s unremembered past.", image: "/assets/world/sunken_vaults.png", bgImage: "/assets/world/long_scroll_bg.png" },
  { id: 6, name: "Othmar’s Spire", x: 68.5, y: 18.0, type: "PvE / Story Milestone (Ancient Monument)", requirements: "Level 65+ (No PvP kills required)", unlocked: true, description: "Towering above drifting mist and broken ridges, Othmar’s Spire stands bound to the very name and mystery of the fallen realm. Whether viewed as a stark architectural relic or a brooding landmark looming over surrounding valleys, it carries the heaviest mark of what Othmar once was—and what broke it. Ascent toward the Spire means braving harsher terrain, deadlier foes, and fragments of memory that piece together why this kingdom was erased from songs and chronicles. To reach Othmar’s Spire is to confront the central riddle of the world: whether the past was lost by accident, betrayal, or deliberate design.", image: "/assets/world/ComfyUI_00053_.png", bgImage: "/assets/world/long_scroll_bg.png" },
  { id: 7, name: "Cinderwall", x: 27.5, y: 12.5, type: "PvE / PvP Borderland (Northern Bastion)", requirements: "Level 80+ AND 50+ PvP kills", unlocked: true, description: "Battered by mountain wind and cold shadow along the northern edge of the map, Cinderwall is a grim bulwark built where civilized ground gives way to jagged peaks and encroaching darkness. Its scorched stone and reinforced battlements speak of centuries spent holding back threats that poured down from the high ridges and unseen wastes beyond. Few wander this far without purpose, as the air grows thinner, enemies hit harder, and rival hunters cross paths over scarce high-tier spoils. Cinderwall is both a final bastion before the bleakest northern reaches and a proving ground for veterans who refuse to yield an inch.", image: "/assets/world/cinderwall.png", bgImage: "/assets/world/scroll_bg.png" },
  { id: 8, name: "Duskrend", x: 88.5, y: 40.5, type: "PvP / High-Risk Frontier (Shattered Ruins)", requirements: "Level 90+ AND at least 75 PvP kills", unlocked: true, description: "Along the eastern cliffs and fractured highlands where light thins into heavy mist, Duskrend stretches across broken stone and scarred earth like a wound that never quite closed. Old legends tie the region to a cataclysm or violent rift that split ancient routes and left behind volatile energies, scarce resources, and lethal ambushes. Because valuable materials and high-stakes encounters draw both relentless monsters and opportunistic players, trust here is scarce and every corner carries risk. Duskrend rewards those who read the terrain carefully, strike decisively, and know when to pull back before the fog closes in.", image: "/assets/world/ComfyUI_00053_.png", bgImage: "/assets/world/scroll_bg.png" },
  { id: 9, name: "Voidreach", x: 23.0, y: 31.0, type: "PvP / Endgame Anomaly Zone (Outer Frontier)", requirements: "Level 100 AND at least 150 PvP kills", unlocked: true, description: "Situated at the remote edge of the known map where terrain frays toward shadow and uncertainty, Voidreach marks the boundary between Othmar and whatever festers beyond its borders. Here, ordinary rules of survival strain under extreme encounters, twisted anomalies, and ruthless competition among the deadliest players in the realm. Few who enter do so lightly; only those tempered by hard-fought battles, peak mastery, and proven blood in PvP dare push past the threshold for endgame prestige and rarest prizes. It is not merely another stop on the road—it is where the unremembered world shows its sharpest teeth.", image: "/assets/world/voidreach.png", bgImage: "/assets/world/long_scroll_bg.png" },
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
    <div className="relative w-full h-full bg-[#0b0d10] overflow-hidden group" onClick={handleMapClick}>
      {/* Background Image */}
      <img 
        src="/assets/world/Gemini_Generated_Image.jpeg" 
        alt="World Map" 
        className="w-full h-full object-contain opacity-80"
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
          className={`absolute cursor-pointer transition-all duration-300 hover:scale-110 ${
            loc.unlocked 
              ? "group" 
              : ""
          }`}
          style={{
            left: `${loc.x}%`,
            top: `${loc.y}%`,
            transform: 'translate(-50%, -50%)',
            zIndex: 10,
          }}
        >
          {loc.unlocked ? (
            <div className="flex flex-col items-center">
              <div 
                className="relative bg-contain bg-no-repeat bg-center group-hover:scale-110 transition-transform duration-300"
                style={{ 
                  backgroundImage: `url('${loc.bgImage}')`,
                  width: 'auto',
                  minWidth: '140px',
                  height: '40px'
                }}
              >
                <span className="absolute inset-0 flex items-center justify-center font-[family-name:var(--font-display)] font-bold uppercase tracking-wider text-[#3d2b1f] text-[8px]">
                  {loc.name}
                </span>
              </div>
            </div>
          ) : (
            <div className="relative group">
              <div className="bg-[#d4af37]/20 border border-[#d4af37]/50 text-[#d4af37] w-6 h-6 flex items-center justify-center rounded-full font-bold text-sm">
                ?
              </div>
              {/* Tooltip */}
              <div className="absolute bottom-full mb-2 hidden group-hover:block bg-[#1a1f2b] border border-[#d4af37]/50 p-2 rounded whitespace-nowrap text-[10px] text-[#f0e6d2] z-20">
                Unknown Location
              </div>
            </div>
          )}
        </div>
      ))}

      {/* Modal / Overlay */}
      {isModalOpen && selectedLocation && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-md p-4 animate-in fade-in duration-300">
          <div className="relative h-[min(88vh,820px)] max-h-[820px] w-full max-w-4xl overflow-hidden rounded-sm border border-[#d4af37]/30 bg-[#0d1118] shadow-[0_0_50px_rgba(0,0,0,0.8)]">
            <img
                src={selectedLocation.image} 
                alt={selectedLocation.name} 
                className="absolute inset-0 h-full w-full object-cover object-center"
              />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0d1118] via-[#0d1118]/75 via-45% to-transparent" />
            <div className="absolute inset-x-0 bottom-0 max-h-[70%] overflow-y-auto px-5 pb-5 pt-20 sm:px-8 sm:pb-8 sm:pt-28">
              <h2 className="mb-3 font-[family-name:var(--font-display)] text-3xl font-semibold tracking-wide text-[#f3e9d5] sm:text-4xl">
                {selectedLocation.name}
              </h2>
              <div className="mb-4 space-y-1">
                <p className="text-sm font-[family-name:var(--font-display)] font-medium text-[#d4af37]">
                  Type: {selectedLocation.type}
                </p>
                <p className="text-sm font-[family-name:var(--font-display)] font-medium text-[#d4af37]">
                  Requirements: {selectedLocation.requirements}
                </p>
              </div>
              <p className="max-w-3xl text-sm leading-relaxed text-[#d1c5b2] sm:text-base">
                {selectedLocation.description}
              </p>
              <div className="mt-5 flex flex-wrap justify-end gap-3">
                <button 
                  onClick={() => {
                    setIsModalOpen(false);
                    setSelectedLocation(null);
                  }}
                  className="btn-secondary px-6 py-2 border border-[#d4af37] text-[#d4af37] hover:bg-[#d4af37] hover:text-[#0b0d10] transition-colors"
                >
                  Back to Map
                </button>
                <form action={travelToLocationAction}>
                  <input type="hidden" name="locationRouteId" value={selectedLocation.id} />
                  <button
                    type="submit"
                    className="btn-primary px-6 py-2 shadow-[0_10px_28px_rgba(0,0,0,0.5)]"
                  >
                    Go to {selectedLocation.name}
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
