import { WorldMap } from "@/components/game/WorldMap";

export default function MapPage() {
  return (
    <div className="min-h-screen bg-[#0b0d10] p-4 lg:p-8">
      <div className="max-w-[1600px] mx-auto">
        <WorldMap />
      </div>
    </div>
  );
}