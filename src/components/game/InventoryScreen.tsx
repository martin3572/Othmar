"use client";

import { useMemo, useState, useTransition, useEffect, useLayoutEffect, useRef } from "react";
import { Panel } from "@/components/ui/Panel";
import { CharacterPortrait } from "@/components/character/CharacterPreview";
import { ItemHoverCard } from "@/components/items/ItemHoverCard";
import { equipItemAction, unequipItemAction } from "@/app/actions/inventory";
import { getRace, isRaceKey, type RaceKey } from "@/lib/races";
import {
  EQUIP_SLOTS,
  compatibleSlots,
  deriveStats,
  rarityColor,
  slotAccepts,
  type CharacterStatsDTO,
  type EquipSlotId,
  type EquipmentDTO,
  type InventoryItemDTO,
} from "@/lib/items";

type Props = {
  initialCharacter: CharacterStatsDTO;
  initialEquipment: EquipmentDTO;
  initialInventory: InventoryItemDTO[];
};

type DragPayload = { itemId: string; source: "inventory" | "equipped"; fromSlot?: EquipSlotId };

const SLOT_ICON: Record<string, string> = {
  weapon: "⚔",
  shield: "🛡",
  helmet: "⛑",
  chest: "◫",
  legs: "◰",
  boots: "👢",
  gloves: "🧤",
  special1: "✦",
  special2: "✦",
  special3: "✦",
  special4: "✦",
};

function slotLabel(id: EquipSlotId): string {
  return EQUIP_SLOTS.find((s) => s.id === id)?.label ?? id;
}

export function InventoryScreen({ initialCharacter, initialEquipment, initialInventory }: Props) {
  const [character] = useState(initialCharacter);
  const [equipment, setEquipment] = useState<EquipmentDTO>(initialEquipment);
  const [inventory, setInventory] = useState<InventoryItemDTO[]>(initialInventory);
  const [dragging, setDragging] = useState<DragPayload | null>(null);
  const [hoveredItemId, setHoveredItemId] = useState<string | null>(null);
  const [mouseX, setMouseX] = useState(0);
  const [mouseY, setMouseY] = useState(0);
  const [tooltipPosition, setTooltipPosition] = useState({ left: 0, top: 0 });
  const tooltipRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setMouseX(e.clientX);
      setMouseY(e.clientY);
    };
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  useLayoutEffect(() => {
    if (!hoveredItemId || !tooltipRef.current) return;

    const bounds = tooltipRef.current.getBoundingClientRect();
    const padding = 12;
    const gap = 20;
    const right = mouseX + gap;
    const left = mouseX - bounds.width - gap;
    const hasRoomRight = right + bounds.width <= window.innerWidth - padding;
    const hasRoomLeft = left >= padding;
    const nextLeft = hasRoomRight
      ? right
      : hasRoomLeft
        ? left
        : Math.max(padding, Math.min(right, window.innerWidth - bounds.width - padding));

    const above = mouseY - bounds.height - gap;
    const below = mouseY + gap;
    const hasRoomAbove = above >= padding;
    const hasRoomBelow = below + bounds.height <= window.innerHeight - padding;
    const preferredTop = hasRoomAbove
      ? above
      : hasRoomBelow
        ? below
        : mouseY - bounds.height / 2;
    const nextTop = Math.max(
      padding,
      Math.min(preferredTop, window.innerHeight - bounds.height - padding),
    );

    setTooltipPosition({ left: nextLeft, top: nextTop });
  }, [hoveredItemId, mouseX, mouseY]);

  const [dragOverSlot, setDragOverSlot] = useState<EquipSlotId | null>(null);
  const [dragOverInventory, setDragOverInventory] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const allItemsById = useMemo(() => {
    const map = new Map<string, InventoryItemDTO>();
    for (const it of inventory) map.set(it.id, it);
    for (const it of Object.values(equipment)) {
      if (it) map.set(it.id, it);
    }
    return map;
  }, [inventory, equipment]);

  const activeItemId = dragging?.itemId ?? hoveredItemId;
  const activeItem = activeItemId ? allItemsById.get(activeItemId) ?? null : null;
  const highlightedSlots = useMemo(() => {
    if (!activeItem) return new Set<EquipSlotId>();
    return new Set(compatibleSlots(activeItem.slotType));
  }, [activeItem]);

  const stats = useMemo(() => deriveStats(character, equipment), [character, equipment]);

  function flash(msg: string) {
    setNotice(msg);
    window.setTimeout(() => setNotice((m) => (m === msg ? null : m)), 1800);
  }

  function findEquippedSlot(itemId: string): EquipSlotId | null {
    for (const [slot, it] of Object.entries(equipment) as [EquipSlotId, InventoryItemDTO | undefined][]) {
      if (it?.id === itemId) return slot;
    }
    return null;
  }

  function rollback() {
    setEquipment(initialEquipment);
    setInventory(initialInventory);
  }

  function equipLocal(itemId: string, slot: EquipSlotId) {
    const item = allItemsById.get(itemId);
    if (!item) return;
    if (!slotAccepts(slot, item.slotType)) {
      flash("That item does not fit this slot.");
      return;
    }
    const sourceSlot = findEquippedSlot(itemId);
    const occupant = equipment[slot] ?? null;

    setEquipment((prev) => {
      const next: EquipmentDTO = { ...prev };
      if (sourceSlot) delete next[sourceSlot];
      if (occupant && occupant.id !== item.id) {
        if (sourceSlot && slotAccepts(sourceSlot, occupant.slotType)) {
          next[sourceSlot] = occupant;
        } else {
          delete next[slot];
        }
      }
      next[slot] = item;
      return next;
    });

    setInventory((prev) => {
      let next = prev.filter((it) => it.id !== item.id);
      if (sourceSlot) {
        if (occupant && occupant.id !== item.id && !slotAccepts(sourceSlot, occupant.slotType)) {
          next = [...next, occupant];
        }
      } else {
        if (occupant && occupant.id !== item.id) {
          next = [...next, occupant];
        }
      }
      return next;
    });

    startTransition(async () => {
      const res = await equipItemAction({ itemId, slot });
      if (!res.ok) {
        flash(res.error);
        rollback();
      }
    });
  }

  function unequipLocal(itemId: string) {
    const sourceSlot = findEquippedSlot(itemId);
    if (!sourceSlot) return;
    const item = equipment[sourceSlot];
    if (!item) return;
    setEquipment((prev) => {
      const next = { ...prev };
      delete next[sourceSlot];
      return next;
    });
    setInventory((prev) => (prev.some((i) => i.id === item.id) ? prev : [...prev, item]));
    startTransition(async () => {
      const res = await unequipItemAction({ itemId });
      if (!res.ok) {
        flash(res.error);
        rollback();
      }
    });
  }

  function handleDoubleClickInventory(item: InventoryItemDTO) {
    const slots = compatibleSlots(item.slotType);
    const free = slots.find((s) => !equipment[s]);
    const target = (free ?? slots[0]) as EquipSlotId | undefined;
    if (!target) return;
    equipLocal(item.id, target);
  }

  function handleDoubleClickEquipped(item: InventoryItemDTO) {
    unequipLocal(item.id);
  }

  function onDragStart(e: React.DragEvent, itemId: string, source: "inventory" | "equipped", fromSlot?: EquipSlotId) {
    setDragging({ itemId, source, fromSlot });
    e.dataTransfer.setData("text/plain", itemId);
    e.dataTransfer.effectAllowed = "move";
  }

  function onDragEnd() {
    setDragging(null);
    setDragOverSlot(null);
    setDragOverInventory(false);
  }

  function onDropOnSlot(e: React.DragEvent, slot: EquipSlotId) {
    e.preventDefault();
    const itemId = e.dataTransfer.getData("text/plain") || dragging?.itemId;
    setDragOverSlot(null);
    setDragging(null);
    if (!itemId) return;
    const item = allItemsById.get(itemId);
    if (!item) return;
    if (!slotAccepts(slot, item.slotType)) {
      flash(`${item.name} cannot be placed in ${slotLabel(slot)}.`);
      return;
    }
    equipLocal(itemId, slot);
  }

  function onDropOnInventory(e: React.DragEvent) {
    e.preventDefault();
    const itemId = e.dataTransfer.getData("text/plain") || dragging?.itemId;
    setDragOverInventory(false);
    setDragging(null);
    if (!itemId) return;
    if (findEquippedSlot(itemId)) unequipLocal(itemId);
  }

  function allowDropSlot(e: React.DragEvent, slot: EquipSlotId) {
    const itemId = dragging?.itemId;
    if (!itemId) return;
    const item = allItemsById.get(itemId);
    if (item && slotAccepts(slot, item.slotType)) {
      e.preventDefault();
      e.dataTransfer.dropEffect = "move";
    }
  }

  function allowDropInventory(e: React.DragEvent) {
    if (dragging?.source === "equipped") {
      e.preventDefault();
      e.dataTransfer.dropEffect = "move";
    }
  }

  const leftSlots: EquipSlotId[] = ["helmet", "chest", "legs", "boots"];
  const rightSlots: EquipSlotId[] = ["weapon", "shield", "gloves"];
  const specialSlots: EquipSlotId[] = ["special1", "special2", "special3", "special4"];

  const raceKey: RaceKey = isRaceKey(character.race) ? character.race : "VALKOR";
  const race = getRace(raceKey);

  function renderSlot(slotId: EquipSlotId) {
    const item = equipment[slotId];
    const isHighlighted = highlightedSlots.has(slotId);
    const isOver = dragOverSlot === slotId;
    const canAccept = dragging && activeItem ? slotAccepts(slotId, activeItem.slotType) : false;

    return (
      <div
        key={slotId}
        onDragOver={(e) => {
          allowDropSlot(e, slotId);
          if (canAccept) setDragOverSlot(slotId);
        }}
        onDragLeave={() => setDragOverSlot((s) => (s === slotId ? null : s))}
        onDrop={(e) => onDropOnSlot(e, slotId)}
        onDoubleClick={() => item && handleDoubleClickEquipped(item)}
        className={[
          "group relative mx-auto flex aspect-square w-full max-w-[140px] flex-col items-center justify-center rounded-sm border border-[#746047]/60 bg-gradient-to-br from-[#231e16]/80 via-[#121720]/95 to-[#090c12] p-1 shadow-[inset_0_1px_0_rgba(236,210,157,0.08),inset_0_0_18px_rgba(0,0,0,0.45)] transition-all",
          isOver && canAccept ? "border-bronze bg-bronze/15 shadow-[0_0_0_1px_rgba(197,154,90,0.4),0_0_24px_rgba(197,154,90,0.12)]" : "",
          isHighlighted && !isOver ? "border-bronze/70 shadow-[0_0_0_1px_rgba(197,154,90,0.25),0_0_18px_rgba(197,154,90,0.10)]" : "",
          !isHighlighted && !isOver ? "hover:border-bronze/55 hover:shadow-[0_0_20px_rgba(197,154,90,0.10)]" : "",
          dragging && !canAccept ? "opacity-45" : "",
        ].join(" ")}
        title={item ? `${item.name} (double-click to unequip)` : `${slotLabel(slotId)} slot`}
      >
        <span className="pointer-events-none absolute left-2 top-1 font-[family-name:var(--font-display)] text-[9px] uppercase tracking-[0.18em] text-[#c0a26c]">
          {slotLabel(slotId)}
        </span>
        {item ? (
          <div
            draggable
            onDragStart={(e) => onDragStart(e, item.id, "equipped", slotId)}
            onDragEnd={onDragEnd}
            onMouseEnter={() => setHoveredItemId(item.id)}
            onMouseLeave={() => setHoveredItemId((id) => (id === item.id ? null : id))}
            className="mt-3 flex h-full w-full cursor-grab flex-col items-center justify-center active:cursor-grabbing"
          >
            <ItemIcon item={item} size={104} />
            <span className="mt-2 max-w-full truncate px-1 text-center font-[family-name:var(--font-display)] text-[9px] uppercase tracking-[0.12em]" style={{ color: rarityColor(item.rarity) }}>
              {item.name}
            </span>
          </div>
        ) : (
          <div className="mt-3 flex flex-col items-center text-[#a8895a]/60">
            <span className="text-3xl opacity-50">{SLOT_ICON[slotId] ?? "·"}</span>
            <span className="mt-2 font-[family-name:var(--font-display)] text-[9px] uppercase tracking-[0.14em] text-[#8d7f6a]">Empty</span>
          </div>
        )}
        {isHighlighted && !item ? (
          <span className="pointer-events-none absolute inset-0 rounded-sm ring-1 ring-inset ring-bronze/30" />
        ) : null}
      </div>
    );
  }

  function renderInventoryItem(item: InventoryItemDTO) {
    const isActive = activeItemId === item.id;
    return (
      <div
        key={item.id}
        draggable
        onDragStart={(e) => onDragStart(e, item.id, "inventory")}
        onDragEnd={onDragEnd}
        onMouseEnter={() => setHoveredItemId(item.id)}
        onMouseLeave={() => setHoveredItemId((id) => (id === item.id ? null : id))}
        onDoubleClick={() => handleDoubleClickInventory(item)}
        className={[
          "group relative flex aspect-square cursor-grab flex-col items-center justify-center rounded-sm border border-[#746047]/60 bg-gradient-to-br from-[#231e16]/80 via-[#121720]/95 to-[#090c12] p-2 shadow-[inset_0_1px_0_rgba(236,210,157,0.08),inset_0_0_18px_rgba(0,0,0,0.45)] transition-all active:cursor-grabbing",
          isActive
            ? "border-bronze/80 bg-bronze/10 shadow-[0_0_0_1px_rgba(197,154,90,0.25),0_0_18px_rgba(197,154,90,0.10)]"
            : "hover:border-bronze/55 hover:shadow-[0_0_20px_rgba(197,154,90,0.10)]",
        ].join(" ")}
        title={`${item.name} - double-click to equip`}
      >
        <ItemIcon item={item} size={104} />
        <span className="mt-2 line-clamp-2 text-center font-[family-name:var(--font-display)] text-[9px] uppercase leading-snug tracking-[0.1em]" style={{ color: rarityColor(item.rarity) }}>
          {item.name}
        </span>
      </div>
    );
  }

  const inventorySlots = Array.from({ length: 24 }, (_, i) => inventory[i] ?? null);
  const usedInventorySlots = inventory.reduce((total, item) => total + item.tooltip.inventorySlots, 0);

  return (
    <div className="space-y-6">
      <div>
        <p className="font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.3em] text-[#c0a26c]">
          The Armory
        </p>
        <h1 className="mt-2 font-[family-name:var(--font-display)] text-3xl font-semibold tracking-[0.12em] text-[#f3e9d5] drop-shadow-[0_2px_12px_rgba(197,154,90,0.18)]">
          Inventory
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#b8ab96]">
          What you carry into ruin. Drag an item to its slot, or double-click to equip it.
        </p>
      </div>

      {notice ? (
        <div className="rounded-sm border border-bronze/30 bg-bronze/10 px-4 py-2 text-sm text-[#e8dcc5]">
          {notice}
        </div>
      ) : null}

      <div className="grid gap-3 xl:grid-cols-[160px_minmax(0,1fr)_440px]">
        <div className="grid grid-cols-1 gap-2">
          {leftSlots.map(renderSlot)}
        </div>

        <Panel className="flex flex-col border-[#806746]/70 bg-[#11130f]/90 p-4 shadow-[0_20px_55px_rgba(0,0,0,0.55)]">
          <div className="text-center">
            <h2 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-wide text-[#f3e9d5]">
              {character.name}
            </h2>
            <p className="mt-1 text-sm text-[#b8ab96]">
              Level {character.level} <span className="text-[#7f7668]">·</span> {race.name}
            </p>
          </div>

          <div className="mt-2 w-full max-w-[160px] self-center rounded-sm border border-[#806746]/65 bg-[#0b0d12] p-1 shadow-[0_12px_30px_rgba(0,0,0,0.5)]">
            <CharacterPortrait
              race={raceKey}
              appearance={character.appearance}
              name={character.name}
              showAppearanceSummary={false}
            />
          </div>

          <div className="mt-2 flex items-center justify-center gap-5 font-[family-name:var(--font-display)] text-[9px] uppercase tracking-[0.14em] text-[#b8a47f]">
            <span>
              Enemies killed <strong className="ml-1 text-[#c96a5a]">0</strong>
            </span>
            <span>
              Players killed <strong className="ml-1 text-[#8f6bb5]">0</strong>
            </span>
          </div>

          <div className="my-3 h-px bg-gradient-to-r from-transparent via-[#a8895a]/65 to-transparent" />

          <div className="grid grid-cols-2 gap-2 xl:grid-cols-3">
            <StatRow label="Attack" value={`${stats.attackMin}-${stats.attackMax}`} accent="#e6c87a" />
            <StatRow label="Defense" value={stats.defense} accent="#9db7d4" />
            <StatRow label="Health" value={stats.maxHp} accent="#c96a5a" suffix="HP" />
            <StatRow label="Mana" value={stats.maxMana} accent="#7aa8d8" suffix="MP" />
            <StatRow label="Crit Chance" value={`${stats.critChance}%`} accent="#d6b07a" />
            <StatRow label="Evasion" value={`${stats.evasionChance}%`} accent="#9cc48a" />
          </div>

          <div className="my-3 h-px bg-gradient-to-r from-transparent via-[#a8895a]/65 to-transparent" />

          <p className="mb-2 font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.22em] text-[#a8895a]">
            Attributes
          </p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {(
              [
                ["STR", character.strength],
                ["AGI", character.agility],
                ["INT", character.intelligence],
                ["END", character.endurance],
                ["LCK", character.luck],
              ] as const
            ).map(([label, value]) => (
              <div key={label} className="rounded-sm border border-[#5c4d38]/65 bg-[#0b0d12]/70 px-2 py-1 text-center shadow-[inset_0_1px_0_rgba(236,210,157,0.04)]">
                <p className="font-[family-name:var(--font-display)] text-[9px] uppercase tracking-[0.18em] text-[#b8a47f]">{label}</p>
                <p className="mt-1 text-lg font-semibold text-[#efe4ce]">{value}</p>
              </div>
            ))}
          </div>

        </Panel>

        <div className="grid grid-cols-2 gap-2">
          <div className="grid grid-cols-1 gap-2">
            {rightSlots.map(renderSlot)}
            <div
              aria-disabled="true"
              className="relative mx-auto flex aspect-square w-full max-w-[140px] flex-col items-center justify-center rounded-sm border border-[#5c4d38]/50 bg-gradient-to-br from-[#1a1712]/75 to-[#0b0d12] p-1 text-[#806746] opacity-65 shadow-[inset_0_1px_0_rgba(236,210,157,0.04)]"
              title="Mount equipment is not available yet"
            >
              <span className="pointer-events-none absolute left-2 top-1 font-[family-name:var(--font-display)] text-[9px] uppercase tracking-[0.18em] text-[#9b8156]">
                Mount
              </span>
              <span className="mt-3 text-3xl opacity-40">♞</span>
              <span className="mt-2 font-[family-name:var(--font-display)] text-[9px] uppercase tracking-[0.14em] text-[#806746]">
                Coming Soon
              </span>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-2">
            {specialSlots.map(renderSlot)}
          </div>
        </div>
      </div>

      <Panel className="border-[#806746]/70 bg-[#11130f]/85 p-5 shadow-[0_18px_48px_rgba(0,0,0,0.45)] sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-4">
          <div>
            <p className="font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.3em] text-[#c0a26c]">
              Pack
            </p>
            <h2 className="mt-1 font-[family-name:var(--font-display)] text-lg font-semibold tracking-[0.1em] text-[#f0e6d2]">
              Inventory Slots
            </h2>
          </div>
          <span className="font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.2em] text-[#b8a47f]">
            {usedInventorySlots} / {inventorySlots.length} used
          </span>
        </div>

        <div
          onDragOver={allowDropInventory}
          onDragEnter={() => { if (dragging?.source === "equipped") setDragOverInventory(true); }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragOverInventory(false);
          }}
          onDrop={onDropOnInventory}
          className={[
            "grid grid-cols-4 gap-3 sm:grid-cols-6 lg:grid-cols-8",
            dragOverInventory ? "rounded-sm ring-1 ring-bronze/40 ring-offset-2 ring-offset-transparent" : "",
          ].join(" ")}
        >
          {inventorySlots.map((item, idx) =>
            item ? (
              renderInventoryItem(item)
            ) : (
              <div
                key={`empty-${idx}`}
                className="flex aspect-square items-center justify-center rounded-sm border border-[#5c4d38]/45 bg-gradient-to-br from-[#17150f]/70 to-[#0a0d12] shadow-[inset_0_1px_0_rgba(236,210,157,0.04)]"
              >
                <span className="font-[family-name:var(--font-display)] text-sm text-[#806746]/50">✦</span>
              </div>
            ),
          )}
        </div>
      </Panel>

      {hoveredItemId ? (() => {
        const hovered = allItemsById.get(hoveredItemId);
        return hovered ? (
          <div
            ref={tooltipRef}
            className="pointer-events-none fixed z-50 w-80 lg:block"
            style={{
              left: `${tooltipPosition.left}px`,
              top: `${tooltipPosition.top}px`,
            }}
          >
            <ItemHoverCard name={hovered.name} iconUrl={hovered.iconPath} tooltip={hovered.tooltip} />
          </div>
        ) : null;
      })() : null}
    </div>
  );
}

function StatRow({ label, value, accent, suffix = "" }: { label: string; value: number | string; accent: string; suffix?: string }) {
  return (
    <div className="min-w-0 rounded-sm border border-[#5c4d38]/70 bg-[#0b0d12]/75 px-3 py-2.5 shadow-[inset_0_1px_0_rgba(236,210,157,0.05)]">
      <p className="font-[family-name:var(--font-display)] text-[9px] uppercase tracking-[0.16em] text-[#8d7f6a]">
        {label}
      </p>
      <p className="mt-1 font-[family-name:var(--font-display)] text-base font-semibold leading-tight tracking-[0.04em] [overflow-wrap:anywhere]" style={{ color: accent }}>
        {value}
        {suffix ? <span className="ml-1 text-[10px] font-medium tracking-[0.08em] text-[#a89b88]">{suffix}</span> : null}
      </p>
    </div>
  );
}

function ItemIcon({ item, size }: { item: InventoryItemDTO; size: number }) {
  if (item.iconPath) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={item.iconPath}
        alt={item.name}
        width={size}
        height={size}
        className="object-contain drop-shadow-[0_6px_10px_rgba(0,0,0,0.6)]"
        style={{ width: size, height: size }}
        draggable={false}
      />
    );
  }
  const glyph =
    item.slotType === "weapon" ? "⚔" :
    item.slotType === "shield" ? "🛡" :
    item.slotType === "helmet" ? "⛑" :
    item.slotType === "chest" ? "◫" :
    item.slotType === "legs" ? "◰" :
    item.slotType === "boots" ? "👢" :
    item.slotType === "gloves" ? "🧤" :
    "✦";
  return (
    <div
      className="flex items-center justify-center rounded-sm border border-line/50 bg-[#151b24] text-2xl"
      style={{ width: size, height: size, color: rarityColor(item.rarity) }}
    >
      {glyph}
    </div>
  );
}
