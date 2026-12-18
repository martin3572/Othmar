import Link from "next/link";
import { EnemyBuilder } from "@/components/admin/EnemyBuilder";
import { getAdminEnemies } from "@/lib/enemies";
import { requireAdmin } from "@/lib/auth";

export default async function AdminEnemiesPage() {
  await requireAdmin();
  const enemies = await getAdminEnemies();

  return (
    <main className="min-h-screen p-6 lg:p-8">
      <div className="mb-5">
        <Link
          href="/game"
          className="font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.24em] text-[#a8895a] transition-colors hover:text-[#f0d9a8]"
        >
          ← Return to the realm
        </Link>
      </div>
      <EnemyBuilder initialEnemies={enemies} />
    </main>
  );
}
