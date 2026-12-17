import { requireCharacter } from "@/lib/auth";
import { Sidebar } from "@/components/game/Sidebar";
import { TopBar } from "@/components/game/TopBar";

export default async function GameLayout({ children }: { children: React.ReactNode }) {
  const { character } = await requireCharacter();

  return (
    <div className="min-h-screen">
      <TopBar character={character} />
      <div className="flex flex-col md:flex-row">
        <Sidebar />
        <main className="min-w-0 flex-1 p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
