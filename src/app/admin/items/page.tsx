import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { getAdminItems, getVendors } from "@/lib/admin-items";
import { ItemBuilder } from "@/components/admin/ItemBuilder";

export default async function AdminItemsPage() {
  await requireAdmin();
  const [items, vendors] = await Promise.all([getAdminItems(), getVendors()]);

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
      <ItemBuilder initialItems={items} vendors={vendors} />
    </main>
  );
}
