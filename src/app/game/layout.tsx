import { requireCharacter } from "@/lib/auth";
import { Sidebar } from "@/components/game/Sidebar";
import { TopBar } from "@/components/game/TopBar";

export default async function GameLayout({ children }: { children: React.ReactNode }) {
  const { user, character } = await requireCharacter();

  return (
    <div className="min-h-screen">
      <TopBar character={character} isAdmin={user.role === "admin"} />
      <div className="flex flex-col md:flex-row">
        <Sidebar />
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}
