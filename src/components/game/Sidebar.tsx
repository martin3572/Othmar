"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/game", label: "Sanctum", rune: "I" },
  { href: "/game/inventory", label: "Inventory", rune: "II" },
  { href: "/game/expeditions", label: "Expeditions", rune: "III" },
  { href: "/game/arena", label: "Arena", rune: "IV" },
  { href: "/game/shop", label: "Reliquary", rune: "V" },
  { href: "/game/dungeons", label: "Dungeons", rune: "VI" },
  { href: "/game/chronicle", label: "Chronicle", rune: "VII" },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-full shrink-0 border-b border-line/80 bg-[#10151d]/60 p-4 md:w-64 md:border-b-0 md:border-r">
      <p className="mb-3 px-2 font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.28em] text-[#a8895a]">
        The Path
      </p>
      <nav className="grid grid-cols-2 gap-1 md:grid-cols-1">
        {items.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`group flex items-center gap-3 rounded-sm border px-3 py-2.5 text-sm transition-all ${
                active
                  ? "border-bronze/35 bg-bronze/10 text-[#f0d9a8] shadow-[inset_0_0_0_1px_rgba(197,154,90,0.08)]"
                  : "border-transparent text-[#b8ab96] hover:border-line/70 hover:bg-black/20 hover:text-[#efe4ce]"
              }`}
            >
              <span className={`w-7 font-[family-name:var(--font-display)] text-[10px] tracking-[0.16em] ${active ? "text-[#d6b07a]" : "text-[#7f7668] group-hover:text-[#a8895a]"}`}>
                {item.rune}
              </span>
              <span className="font-[family-name:var(--font-display)] text-[11px] uppercase tracking-[0.16em]">
                {item.label}
              </span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}