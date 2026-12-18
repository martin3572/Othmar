import { WorldMap } from "@/components/game/WorldMap";

export default function MapPage() {
  return (
    <div className="min-h-screen bg-[#0b0d10]">
      <div className="w-full">
        <WorldMap />
      </div>
    </div>
  );
}
