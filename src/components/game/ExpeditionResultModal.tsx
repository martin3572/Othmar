"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FocusEvent as ReactFocusEvent,
  type MouseEvent as ReactMouseEvent,
} from "react";
import { useRouter } from "next/navigation";
import { CharacterPortrait } from "@/components/character/CharacterPreview";
import { ItemHoverCard } from "@/components/items/ItemHoverCard";
import { Panel } from "@/components/ui/Panel";
import { RARITIES, RARITY_TIERS, type Rarity } from "@/lib/item-schema";
import { isRaceKey } from "@/lib/races";
import type {
  CompletedExpeditionDTO,
  ExpeditionCombatEvent,
  ExpeditionLootItem,
} from "@/lib/expedition-contracts";
import type { AppearanceValues } from "@/lib/appearance";

const WOLF_IMAGE = "/assets/enemies/wolf.jpeg";
const BATTLE_AXE_IMAGE = "/assets/weapons/basic_battle_axe.png";
const DEFAULT_APPEARANCE: AppearanceValues = {
  headShape: "balanced",
  eyeColor: "ice-blue",
  hairStyle: "close-cropped",
  facialHair: "none",
  skinTone: "ash-grey",
  runePattern: "sealed-band",
  runeColor: "ice-blue",
  boneGrowths: "none",
  scars: "none",
};

type Props = {
  expedition: CompletedExpeditionDTO;
  onAcknowledge: (expeditionId: string) => Promise<void>;
};

function rarityFor(value: string): Rarity {
  return RARITIES.find((rarity) => rarity === value) ?? "basic";
}

function LootCard({
  item,
  onHover,
}: {
  item: ExpeditionLootItem;
  onHover: (
    item: ExpeditionLootItem | null,
    event?: ReactMouseEvent<HTMLElement> | ReactFocusEvent<HTMLElement>,
  ) => void;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const imagePath = item.iconUrl || item.cardArtUrl;
  const rarity = rarityFor(item.rarity);

  return (
    <div
      className="relative flex min-w-0 flex-col items-center rounded-sm border border-[#594a36]/75 bg-[#0b0d12]/80 p-3 text-center outline-none transition hover:border-[#c0a26c]/70 focus-visible:ring-2 focus-visible:ring-bronze/80"
      tabIndex={0}
      aria-label={`${item.name}, ${item.rarity}, quantity ${item.quantity}`}
      onMouseEnter={(event) => onHover(item, event)}
      onMouseMove={(event) => onHover(item, event)}
      onMouseLeave={() => onHover(null)}
      onFocus={(event) => onHover(item, event)}
      onBlur={() => onHover(null)}
    >
      <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-sm border border-[#594a36]/60 bg-black/40">
        {imagePath && !imageFailed ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imagePath}
            alt=""
            className="h-full w-full object-contain"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <span className="text-2xl text-[#c0a26c]" aria-hidden="true">✦</span>
        )}
      </div>
      <p className="mt-2 line-clamp-2 text-xs font-semibold text-[#f0e6d2]">{item.name}</p>
      <p className="mt-1 text-[9px] uppercase tracking-[0.12em]" style={{ color: RARITY_TIERS[rarity].color }}>
        {RARITY_TIERS[rarity].label}
      </p>
      <span className="absolute -right-2 -top-2 rounded-sm border border-[#806746] bg-[#171710] px-2 py-0.5 text-[10px] font-semibold text-[#f0e6d2]">
        ×{item.quantity}
      </span>
    </div>
  );
}

export function ExpeditionResultModal({ expedition, onAcknowledge }: Props) {
  const router = useRouter();
  const result = expedition.result;
  const events = result.combatEvents ?? [];
  const player = result.player;
  const playerName = player?.name ?? "Wanderer";
  const playerRace = player && isRaceKey(player.race) ? player.race : "VALKOR";
  const appearance = player?.appearance ?? DEFAULT_APPEARANCE;
  const enemyKind = result.enemy.kind ?? "beast";
  const enemyImage = result.enemy.imagePath || WOLF_IMAGE;
  const enemyWeapon = enemyKind === "humanoid"
    ? result.enemy.weaponImagePath || BATTLE_AXE_IMAGE
    : null;
  const playerWeapon = player?.weaponImagePath || BATTLE_AXE_IMAGE;
  const rewards = result.rewards;
  const levelUp = (rewards.levelAfter ?? rewards.levelBefore ?? 1) > (rewards.levelBefore ?? 1);
  const [phase, setPhase] = useState<"replay" | "rewards">("replay");
  const [eventIndex, setEventIndex] = useState(0);
  const [playbackRate, setPlaybackRate] = useState<1 | 2>(1);
  const [hitStop, setHitStop] = useState(false);
  const [enemyImageSrc, setEnemyImageSrc] = useState(enemyImage);
  const [playerWeaponSrc, setPlayerWeaponSrc] = useState(playerWeapon);
  const [enemyWeaponSrc, setEnemyWeaponSrc] = useState(enemyWeapon ?? BATTLE_AXE_IMAGE);
  const [enemyImageFailed, setEnemyImageFailed] = useState(false);
  const [weaponImageFailed, setWeaponImageFailed] = useState(false);
  const [enemyWeaponImageFailed, setEnemyWeaponImageFailed] = useState(false);
  const [acknowledging, setAcknowledging] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [hoveredItem, setHoveredItem] = useState<ExpeditionLootItem | null>(null);
  const [mouse, setMouse] = useState({ x: 0, y: 0 });
  const [tooltipPosition, setTooltipPosition] = useState({ left: 0, top: 0 });
  const tooltipRef = useRef<HTMLDivElement>(null);
  const combatLogRef = useRef<HTMLOListElement>(null);
  const currentEvent: ExpeditionCombatEvent | undefined = events[eventIndex];

  useEffect(() => {
    setPhase("replay");
    setEventIndex(0);
    setPlaybackRate(1);
    setEnemyImageSrc(enemyImage);
    setPlayerWeaponSrc(playerWeapon);
    setEnemyWeaponSrc(enemyWeapon ?? BATTLE_AXE_IMAGE);
    setEnemyImageFailed(false);
    setWeaponImageFailed(false);
    setEnemyWeaponImageFailed(false);
    setActionError(null);
  }, [expedition.id, enemyImage, playerWeapon, enemyWeapon]);

  useEffect(() => {
    if (phase !== "replay") return;
    if (events.length === 0 || eventIndex >= events.length) {
      setPhase("rewards");
      return;
    }

    const timer = window.setTimeout(
      () => setEventIndex((index) => index + 1),
      playbackRate === 1 ? 900 : 450,
    );
    return () => window.clearTimeout(timer);
  }, [phase, eventIndex, events.length, playbackRate]);

  useEffect(() => {
    if (phase !== "replay" || currentEvent?.outcome !== "hit") {
      setHitStop(false);
      return;
    }

    setHitStop(true);
    const timer = window.setTimeout(() => setHitStop(false), 70);
    return () => window.clearTimeout(timer);
  }, [phase, eventIndex, currentEvent?.outcome]);

  useEffect(() => {
    if (combatLogRef.current) {
      combatLogRef.current.scrollTop = combatLogRef.current.scrollHeight;
    }
  }, [eventIndex, phase]);

  useEffect(() => {
    const move = (event: globalThis.MouseEvent) => setMouse({ x: event.clientX, y: event.clientY });
    window.addEventListener("mousemove", move);
    return () => window.removeEventListener("mousemove", move);
  }, []);

  useLayoutEffect(() => {
    if (!hoveredItem || !tooltipRef.current) return;
    const bounds = tooltipRef.current.getBoundingClientRect();
    const padding = 12;
    const gap = 18;
    const right = mouse.x + gap;
    const left = mouse.x - bounds.width - gap;
    const nextLeft = right + bounds.width <= window.innerWidth - padding
      ? right
      : left >= padding
        ? left
        : Math.max(padding, Math.min(right, window.innerWidth - bounds.width - padding));
    const nextTop = Math.max(
      padding,
      Math.min(mouse.y - bounds.height / 2, window.innerHeight - bounds.height - padding),
    );
    setTooltipPosition({ left: nextLeft, top: nextTop });
  }, [hoveredItem, mouse]);

  function showTooltip(
    item: ExpeditionLootItem | null,
    event?: ReactMouseEvent<HTMLElement> | ReactFocusEvent<HTMLElement>,
  ) {
    setHoveredItem(item);
    if (event && "clientX" in event) {
      setMouse({ x: event.clientX, y: event.clientY });
    }
  }

  function replay() {
    setActionError(null);
    setEventIndex(0);
    setPhase("replay");
  }

  async function finish(action: "stay" | "hub" | "offers") {
    setAcknowledging(true);
    setActionError(null);
    try {
      await onAcknowledge(expedition.id);
      if (action === "hub") router.push("/game");
      if (action === "offers") router.push("/game/expeditions?offers=1");
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not confirm these rewards.");
    } finally {
      setAcknowledging(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-[#05070b]/95 p-3 backdrop-blur-md sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="expedition-result-title"
    >
      <div className="relative my-auto min-h-[min(90vh,760px)] w-full max-w-6xl overflow-hidden rounded-sm border border-[#806746]/75 bg-[#090b10] shadow-[0_28px_90px_rgba(0,0,0,0.8)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {!enemyImageFailed ? (
          <img
            src={enemyImageSrc}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full object-cover opacity-30"
            onError={() => {
              if (enemyImageSrc !== WOLF_IMAGE) setEnemyImageSrc(WOLF_IMAGE);
              else setEnemyImageFailed(true);
            }}
          />
        ) : null}
        <div className="absolute inset-0 bg-[linear-gradient(to_top,rgba(5,7,10,0.98)_0%,rgba(7,9,13,0.78)_52%,rgba(7,9,13,0.65)_100%)]" />
        <div className="relative z-10 flex min-h-[min(90vh,760px)] flex-col p-4 sm:p-7">
          <header className="flex flex-wrap items-start justify-between gap-3 border-b border-[#594a36]/65 pb-4">
            <div>
              <p className="font-[family-name:var(--font-display)] text-[9px] uppercase tracking-[0.26em] text-[#c0a26c]">
                {phase === "replay" ? "Expedition combat replay" : "After the clash"}
              </p>
              <h1 id="expedition-result-title" className="mt-1 font-[family-name:var(--font-display)] text-xl text-[#f3e9d5] sm:text-2xl">
                {expedition.title}
              </h1>
              <p className="mt-1 text-xs text-[#9f927e]">
                {result.enemy.name} · Level {result.enemy.level} · {result.rounds} rounds
              </p>
            </div>
            <span className={`chip ${result.victory ? "border-[#71835e]/60 bg-[#71835e]/10 text-[#c5d5a5]" : "border-rust/70 bg-rust/15 text-[#e2a19a]"}`}>
              {result.victory ? "Victory" : "Defeat"}
            </span>
          </header>

          {phase === "replay" ? (
            <div className="flex flex-1 flex-col pt-5">
              <div
                key={`${expedition.id}-${eventIndex}`}
                className={`relative flex flex-1 items-end justify-between gap-3 overflow-hidden rounded-sm border border-[#594a36]/45 bg-[radial-gradient(ellipse_at_50%_90%,rgba(155,113,55,0.2),transparent_60%)] px-3 pb-5 pt-4 sm:px-10 ${currentEvent?.outcome === "hit" ? "expedition-screen-shake" : ""} ${hitStop ? "expedition-hit-stop" : ""}`}
                aria-live="polite"
                aria-label={`Turn ${currentEvent?.turn ?? 0} combat replay`}
              >
                <div className="absolute inset-x-0 bottom-5 h-px bg-gradient-to-r from-transparent via-[#c0a26c]/55 to-transparent" />

                <div className={`relative z-10 w-[43%] max-w-[250px] ${currentEvent?.actor === "player" ? "expedition-player-lunge" : ""} ${currentEvent?.target === "player" && currentEvent.outcome === "hit" ? "expedition-hit-flash" : ""}`}>
                  <div className="absolute -inset-x-5 bottom-0 h-10 rounded-full bg-[#a8895a]/10 blur-xl" />
                  <div className="relative">
                    <CharacterPortrait
                      race={playerRace}
                      appearance={appearance}
                      name={playerName}
                      showAppearanceSummary={false}
                    />
                    {!weaponImageFailed ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        key={playerWeaponSrc}
                        src={playerWeaponSrc}
                        alt={player?.weaponName ? `${player.weaponName} equipped` : "Battle axe"}
                        className={`absolute -right-[17%] bottom-[18%] z-20 h-20 w-20 rotate-[-32deg] object-contain drop-shadow-[0_6px_9px_rgba(0,0,0,0.85)] sm:h-28 sm:w-28 ${currentEvent?.actor === "player" ? "expedition-weapon-swing" : ""}`}
                        onError={() => {
                          if (playerWeaponSrc !== BATTLE_AXE_IMAGE) setPlayerWeaponSrc(BATTLE_AXE_IMAGE);
                          else setWeaponImageFailed(true);
                        }}
                      />
                    ) : (
                      <span className="absolute -right-2 bottom-[21%] z-20 text-3xl text-[#c0a26c]" aria-label="Weapon unavailable">⚔</span>
                    )}
                    {currentEvent?.target === "player" ? (
                      <DamageNumber event={currentEvent} className="left-1/2 top-1/4" />
                    ) : null}
                  </div>
                  <FighterHealth
                    label={playerName}
                    current={currentEvent?.playerHpAfter ?? player?.maxHp ?? 1}
                    maximum={player?.maxHp ?? 1}
                    color="from-[#9f4b39] to-[#df8065]"
                  />
                </div>

                <div className="absolute left-1/2 top-[38%] z-20 -translate-x-1/2 text-center">
                  <span className="font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.28em] text-[#d3b47a]">
                    {currentEvent ? `Turn ${currentEvent.turn}` : "The clash"}
                  </span>
                  {currentEvent ? (
                    <div className="mt-1 max-w-[34vw] text-[10px] leading-snug text-[#e8dcc5] sm:max-w-xs sm:text-xs">
                      {currentEvent.message}
                    </div>
                  ) : null}
                </div>

                <div className={`relative z-10 w-[43%] max-w-[250px] ${currentEvent?.actor === "enemy" ? "expedition-enemy-lunge" : ""}`}>
                  <div className="absolute -inset-x-5 bottom-0 h-10 rounded-full bg-rust/10 blur-xl" />
                  <div className={`relative aspect-[4/5] overflow-hidden rounded-sm border border-[#806746]/65 bg-[#12151a] shadow-[0_15px_34px_rgba(0,0,0,0.55)] ${currentEvent?.target === "enemy" && currentEvent.outcome === "hit" ? "expedition-hit-flash" : ""}`}>
                    {!enemyImageFailed ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={enemyImageSrc}
                        alt={result.enemy.name}
                        className="absolute inset-0 h-full w-full object-cover"
                        onError={() => {
                          if (enemyImageSrc !== WOLF_IMAGE) setEnemyImageSrc(WOLF_IMAGE);
                          else setEnemyImageFailed(true);
                        }}
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center bg-[#15171a] text-5xl text-[#c0a26c]">☠</div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/10" />
                    {enemyWeapon && !enemyWeaponImageFailed ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={enemyWeaponSrc}
                        alt="Enemy weapon"
                        className={`absolute -left-[17%] bottom-[17%] z-20 h-20 w-20 rotate-[32deg] object-contain drop-shadow-[0_6px_9px_rgba(0,0,0,0.85)] sm:h-28 sm:w-28 ${currentEvent?.actor === "enemy" ? "expedition-weapon-swing" : ""}`}
                        onError={() => {
                          if (enemyWeaponSrc !== BATTLE_AXE_IMAGE) setEnemyWeaponSrc(BATTLE_AXE_IMAGE);
                          else setEnemyWeaponImageFailed(true);
                        }}
                      />
                    ) : null}
                    {enemyKind === "beast" && currentEvent?.actor === "enemy" ? (
                      <span className="expedition-strike-arc" aria-hidden="true" />
                    ) : null}
                    {currentEvent?.target === "enemy" ? (
                      <DamageNumber event={currentEvent} className="left-1/2 top-1/4" />
                    ) : null}
                    <p className="absolute inset-x-2 bottom-2 text-center font-[family-name:var(--font-display)] text-sm text-[#f3e9d5] drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
                      {result.enemy.name}
                    </p>
                  </div>
                  <FighterHealth
                    label={result.enemy.name}
                    current={currentEvent?.enemyHpAfter ?? result.enemy.hp}
                    maximum={result.enemy.hp}
                    color="from-[#71835e] to-[#b4c78d]"
                  />
                </div>
              </div>

              <div className="mt-4 grid gap-3 md:grid-cols-[auto_1fr] md:items-center">
                <div className="flex flex-wrap items-center gap-2">
                  <button type="button" className={`${playbackRate === 1 ? "btn-primary" : "btn-secondary"} px-3 py-2`} onClick={() => setPlaybackRate(1)} aria-pressed={playbackRate === 1}>
                    1×
                  </button>
                  <button type="button" className={`${playbackRate === 2 ? "btn-primary" : "btn-secondary"} px-3 py-2`} onClick={() => setPlaybackRate(2)} aria-pressed={playbackRate === 2}>
                    2×
                  </button>
                  <button type="button" className="btn-secondary px-3 py-2" onClick={() => setPhase("rewards")}>
                    Skip to rewards
                  </button>
                </div>
                <ol ref={combatLogRef} className="max-h-20 space-y-1 overflow-y-auto rounded-sm border border-[#594a36]/50 bg-black/30 px-3 py-2 text-[10px] text-[#b8ab96] sm:text-xs" aria-label="Combat log">
                  {events.map((event, index) => (
                    <li key={`${event.turn}-${index}`} className={index === eventIndex ? "text-[#f0e6d2]" : ""}>
                      {event.message}
                    </li>
                  ))}
                  {events.length === 0 ? result.combatLog.map((line, index) => <li key={index}>{line}</li>) : null}
                </ol>
              </div>
            </div>
          ) : (
            <div className="flex flex-1 flex-col justify-center py-5">
              <Panel className="mx-auto w-full max-w-4xl border-[#806746]/70 bg-[#0b0d12]/90 p-5 sm:p-7">
                <div className="text-center">
                  <p className={`font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.28em] ${result.victory ? "text-[#c5d5a5]" : "text-[#e2a19a]"}`}>
                    {result.victory ? "Victory" : "Defeat"}
                  </p>
                  <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl text-[#f3e9d5]">
                    {levelUp ? `Level ${rewards.levelAfter} reached` : "Expedition rewards"}
                  </h2>
                  <p className="mt-2 text-sm text-[#b8ab96]">
                    {rewards.xp} XP earned
                    {levelUp ? ` · Level ${rewards.levelBefore} → ${rewards.levelAfter}` : ""}
                  </p>
                </div>

                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <RewardBreakdown
                    label="Gold"
                    value={`${rewards.gold} coins`}
                    detail={
                      rewards.goldBase !== undefined
                        ? `${rewards.goldBase} base${rewards.goldBonus ? ` · ${rewards.goldBonus > 0 ? "+" : ""}${rewards.goldBonus} from modifiers` : ""}${rewards.goldBonusPct ? ` (${rewards.goldBonusPct > 0 ? "+" : ""}${rewards.goldBonusPct}% equipped)` : ""}`
                        : "Credited to your character"
                    }
                  />
                  <RewardBreakdown
                    label="Experience"
                    value={`${rewards.xp} XP`}
                    detail={rewards.xpBefore !== undefined && rewards.xpAfter !== undefined
                      ? `${rewards.xpBefore} → ${rewards.xpAfter} XP${rewards.levelBefore !== rewards.levelAfter ? " · Level advanced" : ""}`
                      : "Credited to your character"}
                  />
                  {rewards.echoShards ? (
                    <RewardBreakdown label="Echo Shards" value={`${rewards.echoShards}`} detail="Added to your currency balance" />
                  ) : null}
                </div>

                <div className="mt-5 border-t border-[#594a36]/60 pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-[family-name:var(--font-display)] text-xs uppercase tracking-[0.2em] text-[#c0a26c]">
                      Loot recovered
                    </h3>
                    <span className="text-[9px] uppercase tracking-[0.14em] text-[#9f927e]">
                      Slot-based inventory · no weight
                    </span>
                  </div>
                  {rewards.items.length ? (
                    <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                      {rewards.items.map((item) => (
                        <LootCard
                          key={item.itemId}
                          item={item}
                          onHover={showTooltip}
                        />
                      ))}
                    </div>
                  ) : (
                    <p className="mt-3 rounded-sm border border-[#594a36]/50 bg-black/25 px-3 py-3 text-xs text-[#9f927e]">
                      {result.inventoryFull ? "Your inventory was full; no item was added." : "No item dropped on this expedition."}
                    </p>
                  )}
                  {rewards.items.length ? (
                    <p className="mt-3 text-[10px] text-[#a99b84]">
                      {rewards.items.reduce((slots, item) => slots + item.tooltip.inventorySlots * item.quantity, 0)} inventory slots used · already added
                    </p>
                  ) : null}
                </div>

                <p className="mt-5 rounded-sm border border-[#71835e]/35 bg-[#71835e]/10 px-3 py-2.5 text-center text-[10px] leading-relaxed text-[#c5d5a5]">
                  Gold, XP, and any dropped items were credited when the expedition resolved. Confirming this screen only clears the replay; it cannot grant rewards twice.
                </p>
                {actionError ? (
                  <div role="alert" className="mt-3 rounded-sm border border-rust/55 bg-rust/10 px-3 py-2 text-xs text-[#efc2b7]">
                    {actionError}
                  </div>
                ) : null}
                <div className="mt-5 flex flex-wrap justify-center gap-2">
                  <button type="button" className="btn-secondary px-4 py-2.5" onClick={replay}>
                    Replay battle
                  </button>
                  <button type="button" className="btn-primary px-4 py-2.5" disabled={acknowledging} onClick={() => void finish("stay")}>
                    {acknowledging ? "Saving…" : "Keep in Inventory"}
                  </button>
                  <button type="button" className="btn-secondary px-4 py-2.5" disabled={acknowledging} onClick={() => void finish("hub")}>
                    Back to Hub
                  </button>
                  <button type="button" className="btn-secondary px-4 py-2.5" disabled={acknowledging} onClick={() => void finish("offers")}>
                    Available Quests / Expeditions
                  </button>
                </div>
              </Panel>
            </div>
          )}
        </div>
      </div>

      {hoveredItem ? (
        <div
          ref={tooltipRef}
          className="pointer-events-none fixed z-[100] hidden w-64 sm:block"
          style={{ left: `${tooltipPosition.left}px`, top: `${tooltipPosition.top}px` }}
        >
          <ItemHoverCard
            name={hoveredItem.name}
            iconUrl={hoveredItem.iconUrl || hoveredItem.cardArtUrl}
            tooltip={hoveredItem.tooltip}
          />
        </div>
      ) : null}
    </div>
  );
}

function FighterHealth({
  label,
  current,
  maximum,
  color,
}: {
  label: string;
  current: number;
  maximum: number;
  color: string;
}) {
  const percentage = Math.max(0, Math.min(100, (current / Math.max(1, maximum)) * 100));
  return (
    <div className="relative z-20 mt-2">
      <div className="mb-1 flex justify-between gap-2 text-[9px] text-[#e8dcc5]">
        <span className="truncate">{label}</span>
        <span className="tabular-nums">{Math.max(0, current)}/{maximum} HP</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-black/75">
        <div className={`h-full bg-gradient-to-r ${color} transition-[width] duration-300`} style={{ width: `${percentage}%` }} />
      </div>
    </div>
  );
}

function DamageNumber({
  event,
  className,
}: {
  event: ExpeditionCombatEvent;
  className: string;
}) {
  const label = event.outcome === "evaded"
    ? "DODGE"
    : `${event.critical ? "CRIT " : ""}-${event.damage}`;
  return (
    <span
      key={`${event.turn}-${event.actor}-${event.outcome}`}
      className={`absolute z-30 animate-bounce whitespace-nowrap font-[family-name:var(--font-display)] text-lg font-bold drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)] sm:text-2xl ${event.critical ? "text-[#ffcc7b]" : event.outcome === "evaded" ? "text-[#b9d8e8]" : "text-[#f3e9d5]"} ${className}`}
      aria-label={label}
    >
      {label}
    </span>
  );
}

function RewardBreakdown({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <div className="rounded-sm border border-[#594a36]/60 bg-black/25 px-4 py-3">
      <p className="font-[family-name:var(--font-display)] text-[9px] uppercase tracking-[0.18em] text-[#a8895a]">{label}</p>
      <p className="mt-1 text-lg font-semibold text-[#f0e6d2]">{value}</p>
      <p className="mt-1 text-[10px] leading-relaxed text-[#9f927e]">{detail}</p>
    </div>
  );
}
