import type { ReactNode } from "react";
import type { ItemTooltipDTO, ItemTooltipStat } from "@/lib/items";

type Props = {
  name: string;
  iconUrl?: string | null;
  tooltip: ItemTooltipDTO;
  className?: string;
};

const RARITY_IMAGE: Record<string, string> = {
  basic: "/assets/UI/basic_item.png",
  common: "/assets/UI/common_item.png",
  uncommon: "/assets/UI/uncommon_item.png",
  rare: "/assets/UI/rare_item.png",
  epic: "/assets/UI/epic_item.png",
  legendary: "/assets/UI/legendary_item.png",
};

const INK = "#fff7e6";
const SOFT_INK = "#e8dcc5";
const TEXT_SHADOW = { textShadow: "0 1px 2px #000, 0 0 6px rgba(0,0,0,0.95)" } as const;

type RegionProps = {
  left: number;
  top: number;
  width: number;
  height: number;
  className?: string;
  children: ReactNode;
};

/** Percentage-positioned overlay that lines up with the artwork's built-in windows. */
function Region({ left, top, width, height, className = "", children }: RegionProps) {
  return (
    <div
      className={`absolute flex ${className}`}
      style={{ left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%` }}
    >
      {children}
    </div>
  );
}

function StatWindow({ stat }: { stat: ItemTooltipStat }) {
  return (
    <Region
      left={0}
      top={0}
      width={100}
      height={100}
      className="flex-col items-center justify-center px-1 text-center leading-tight"
    >
      <span
        className="font-[family-name:var(--font-display)] text-[8px] font-semibold uppercase tracking-[0.16em]"
        style={{ ...TEXT_SHADOW, color: SOFT_INK }}
      >
        {stat.label}
      </span>
      <span
        className="mt-0.5 line-clamp-2 font-[family-name:var(--font-display)] text-[11px] font-bold"
        style={{ ...TEXT_SHADOW, color: INK }}
      >
        {stat.value}
      </span>
    </Region>
  );
}

/** The same framed card renderer is used by the inventory tooltip and the admin builder preview. */
export function ItemHoverCard({ name, iconUrl, tooltip, className = "" }: Props) {
  const frame = RARITY_IMAGE[tooltip.rarity] ?? RARITY_IMAGE.basic;
  const accent = tooltip.tierColor;
  const ink = "#fff7e6";
  const softInk = "#e8dcc5";
  const shadow = { textShadow: "0 1px 2px #000, 0 0 6px rgba(0,0,0,0.95)" } as const;

  const durability =
    tooltip.durability > 0 ? `${tooltip.durability}/${tooltip.durability}` : "Indestructible";
  const buyPrice = tooltip.buyPriceMinor
    ? `${tooltip.buyPriceMinor.toLocaleString()} ${tooltip.currencyCode}`
    : "—";
  const sellPrice = tooltip.sellPriceMinor
    ? `${tooltip.sellPriceMinor.toLocaleString()} ${tooltip.currencyCode}`
    : "—";

  const statWindows = [tooltip.primaryStat, tooltip.secondaryStat, tooltip.tertiaryStat];
  const statLefts = [6.5, 35.5, 64.5];

  return (
    <div
      className={`relative w-full max-w-[320px] overflow-hidden ${className}`}
      style={{ aspectRatio: "584 / 825" }}
      aria-label={`${name || "Untitled item"} tooltip`}
    >
      {/* The source PNG has transparent margins; crop to its actual frame bounds. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={frame}
        alt=""
        aria-hidden="true"
        draggable={false}
        className="pointer-events-none absolute max-w-none select-none"
        style={{ width: "197.26%", left: "-48.46%", top: "-2.18%" }}
      />

      {/* Required level window, top left. */}
      <Region left={8} top={5.5} width={14} height={12.3} className="items-center justify-center">
        <span
          className="font-[family-name:var(--font-display)] text-[16px] font-bold leading-none"
          style={{ ...shadow, color: ink, transform: "translateY(-4px)" }}
        >
          {tooltip.requiredLevel}
        </span>
      </Region>

      {/* Item name, to the right of the level window. */}
      <Region left={22} top={6.5} width={71} height={12.3} className="items-center pl-[3%] pr-[2%]">
        <span
          className="truncate font-[family-name:var(--font-display)] text-[12px] font-bold tracking-wide"
          style={{ ...shadow, color: ink }}
        >
          {name || "Untitled item"}
        </span>
      </Region>

      {/* Rarity and item type strip, centered directly under the header. */}
      <Region left={8} top={18} width={84} height={4} className="items-center justify-center">
        <span
          className="truncate font-[family-name:var(--font-display)] text-[9px] font-bold uppercase tracking-[0.15em]"
          style={{ ...shadow, color: accent }}
        >
          {tooltip.tier} · {tooltip.itemType}
        </span>
      </Region>

      {/* Large lighter icon window. */}
      <Region left={6.5} top={21.5} width={87} height={29.4} className="items-center justify-center">
        {iconUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={iconUrl}
            alt={name}
            draggable={false}
            className="max-h-[92%] max-w-[92%] object-contain drop-shadow-[0_4px_8px_rgba(0,0,0,0.7)]"
          />
        ) : (
          <span className="text-3xl opacity-80" style={{ color: accent }}>
            ✦
          </span>
        )}
      </Region>

      {/* Three stat windows: damage/armor, speed/movement, crit/evasion. */}
      {statWindows.map((stat, index) => (
        <Region
          key={stat.label + index}
          left={statLefts[index]}
          top={51}
          width={29}
          height={10.8}
          className="items-center justify-center"
        >
          <StatWindow stat={stat} />
        </Region>
      ))}

      {/* Darker bonus window. */}
      <Region
        left={6.5}
        top={62.3}
        width={87}
        height={90}
        className="flex-col overflow-hidden px-[6%] py-[3%]"
      >
        <div 
          className="transition-all duration-200 ease-out"
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLElement).style.transform = "scale(1.08)";
            (e.currentTarget as HTMLElement).style.color = "#fff7e6";
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLElement).style.transform = "scale(1)";
            (e.currentTarget as HTMLElement).style.color = "";
          }}
        >
          {tooltip.flavorText ? (
            <p
              className="mb-1 border-l pl-2 text-[10px] italic leading-snug text-[#b8ab96]"
              style={{ borderColor: `${accent}99` }}
            >
              {tooltip.flavorText}
            </p>
          ) : null}
          <div className="space-y-0.5 overflow-hidden">
            {tooltip.lines.slice(0, 7).map((line, index) => (
              <p key={`${line}-${index}`} className="flex items-start gap-1 text-[12px] leading-snug text-[#d8ccb6]">
                <span style={{ color: accent }}>·</span>
                <span>{line}</span>
              </p>
            ))}
            {tooltip.perks.slice(0, 3).map((perk) => (
              <div key={perk.name} className="pt-0.5">
                <p className="font-[family-name:var(--font-display)] text-[12px] uppercase tracking-[0.12em]" style={{ color: accent }}>
                  {perk.name}
                </p>
                <p className="text-[10px] leading-snug text-[#b8ab96]">{perk.description}</p>
              </div>
            ))}
            {!tooltip.lines.length && !tooltip.perks.length ? (
              <p className="text-[10px] italic text-[#7f7668]">No additional bonuses.</p>
            ) : null}
          </div>
        </div>
      </Region>

      {/* Centered footer: durability and price. */}
      <Region left={6.5} top={94.1} width={87} height={5.1} className="items-center justify-center gap-3 whitespace-nowrap">
        <span className="font-[family-name:var(--font-display)] text-[8px] tracking-[0.06em] text-[#d8ccb6]" style={shadow}>
          Durability <span style={{ color: accent }}>{durability}</span>
        </span>
        <span className="text-[8px] text-[#7f7668]">·</span>
        <span className="font-[family-name:var(--font-display)] text-[8px] tracking-[0.06em] text-[#d8ccb6]" style={shadow}>
          Buy <span style={{ color: accent }}>{buyPrice}</span> · Sell <span style={{ color: accent }}>{sellPrice}</span>
        </span>
      </Region>
    </div>
  );
}
