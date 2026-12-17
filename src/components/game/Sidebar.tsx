"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/game", label: "Overview" },
  { href: "/game/expeditions", label: "Expeditions" },
  { href: "/game/arena", label: "Arena" },
  { href: "/game/shop", label: "Shop" },
  { href: "/game/dungeons", label: "Dungeons" },
  { href: "/game/chronicle", label: "Chronicle" },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-full shrink-0 border-b border-line/80 bg-slate-deep/50 p-4 md:w-60 md:border-b-0 md:border-r">
      <p className="mb-3 px-2 text-[10px] uppercase tracking-[0.22em] text-slate-500">Menu</p>
      <nav className="grid grid-cols-2 gap-1 md:grid-cols-1">
        {items.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`rounded-lg px-3 py-2 text-sm transition-colors ${
                active
                  ? "bg-bronze/15 text-bronze"
                  : "text-slate-400 hover:bg-panel-light hover:text-slate-100"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
