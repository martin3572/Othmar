"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const items = [
  { href: "/game", label: "Character", rune: "I" },
  { href: "/game/inventory", label: "Inventory", rune: "II" },
  { href: "/game/expeditions", label: "Expeditions", rune: "III" },
  { href: "/game/arena", label: "Arena", rune: "IV" },
  { href: "/game/shop", label: "Reliquary", rune: "V" },
  { href: "/game/dungeons", label: "Dungeons", rune: "VI" },
  { href: "/game/chronicle", label: "Chronicle", rune: "VII" },
];

type ExpeditionStatusResponse = {
  active: { endsAt: string } | null;
  planned: { endsAt: string }[];
  queueCount: number;
  server_time: string;
};

function formatCountdown(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remaining = seconds % 60;
  return [hours, minutes, remaining].map((part) => String(part).padStart(2, "0")).join(":");
}

export function Sidebar() {
  const pathname = usePathname();
  const [expeditionEndsAt, setExpeditionEndsAt] = useState<number | null>(null);
  const [isExpeditionActive, setIsExpeditionActive] = useState(false);
  const [queueCount, setQueueCount] = useState(0);
  const [serverOffset, setServerOffset] = useState(0);
  const [now, setNow] = useState(0);
  const [timerError, setTimerError] = useState(false);

  useEffect(() => {
    let disposed = false;
    const refresh = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const response = await fetch("/api/expeditions/active", { cache: "no-store" });
        const payload = (await response.json()) as ExpeditionStatusResponse & { error?: string };
        if (!response.ok) throw new Error(payload.error ?? "Could not refresh expedition timer.");
        if (disposed) return;
        setExpeditionEndsAt(payload.active ? Date.parse(payload.active.endsAt) : null);
        setIsExpeditionActive(Boolean(payload.active));
        setQueueCount(payload.queueCount);
        setServerOffset(Date.parse(payload.server_time) - Date.now());
        setNow(Date.now());
        setTimerError(false);
      } catch {
        if (!disposed) setTimerError(true);
      }
    };

    void refresh();
    const poll = window.setInterval(() => void refresh(), 15_000);
    const clock = window.setInterval(() => setNow(Date.now()), 1000);
    return () => {
      disposed = true;
      window.clearInterval(poll);
      window.clearInterval(clock);
    };
  }, []);

  const remaining = expeditionEndsAt === null
    ? null
    : Math.max(0, Math.ceil((expeditionEndsAt - (now + serverOffset)) / 1000));

  return (
    <aside className="w-full shrink-0 border-b border-line/80 bg-[#10151d]/60 p-4 md:w-64 md:border-b-0 md:border-r">
      <p className="mb-3 px-2 font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.28em] text-[#a8895a]">
        The Path
      </p>
      <nav className="grid grid-cols-2 gap-1 md:grid-cols-1">
        {items.map((item) => {
          const active =
            pathname === item.href ||
            (item.href === "/game/shop" && pathname === "/game/vesperfall/smithy");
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
              {item.href === "/game/expeditions" && queueCount > 0 && !timerError ? (
                <span
                  aria-label={isExpeditionActive
                    ? `Active expedition: ${formatCountdown(remaining ?? 0)} remaining; ${Math.max(0, queueCount - 1)} queued`
                    : `${queueCount} expeditions scheduled`}
                  className="ml-auto rounded-sm border border-bronze/30 bg-black/30 px-1.5 py-0.5 font-mono text-[9px] tabular-nums text-[#d6b07a]"
                  title={isExpeditionActive
                    ? `${Math.max(0, queueCount - 1)} queued after the active expedition`
                    : `${queueCount} scheduled expedition${queueCount === 1 ? "" : "s"}`}
                >
                  {remaining !== null ? formatCountdown(remaining) : `${queueCount} queued`}
                </span>
              ) : null}
              {item.href === "/game/expeditions" && timerError ? (
                <span
                  aria-label="Expedition timer unavailable"
                  className="ml-auto text-[10px] text-[#d69b8e]"
                  role="status"
                  title="Expedition timer unavailable"
                >
                  !
                </span>
              ) : null}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}