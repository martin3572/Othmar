"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { Panel } from "@/components/ui/Panel";
import type { InventoryItemDTO } from "@/lib/items";
import type { RustyAnvilShopData, RustyAnvilShopOffer } from "@/lib/shop";

type Props = {
  initialData: RustyAnvilShopData;
};

type MutationResponse = {
  data?: RustyAnvilShopData;
  message?: string;
  error?: string;
};

const INVENTORY_PAGE_SIZE = 8;

function formatCountdown(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remaining = seconds % 60;
  return [hours, minutes, remaining].map((part) => String(part).padStart(2, "0")).join(":");
}

function rarityColor(rarity: string): string {
  switch (rarity) {
    case "uncommon":
      return "#7fb069";
    case "rare":
      return "#6aa8d8";
    case "epic":
      return "#b07ad6";
    case "legendary":
      return "#d6a04a";
    default:
      return "#b8ab96";
  }
}

function ItemArtwork({ item, size = "large" }: { item: InventoryItemDTO; size?: "small" | "large" }) {
  const iconPath = item.iconPath || "/assets/weapons/basic_battle_axe.png";
  const sizeClass = size === "large" ? "h-24 w-24" : "h-12 w-12";

  return (
    <div className={`relative shrink-0 ${sizeClass}`}>
      <Image
        src={iconPath}
        alt=""
        fill
        sizes={size === "large" ? "96px" : "48px"}
        className="object-contain drop-shadow-[0_4px_8px_rgba(0,0,0,0.65)]"
      />
    </div>
  );
}

function InventoryEntry({ item }: { item: InventoryItemDTO }) {
  return (
    <div
      className="flex min-h-[68px] items-center gap-3 rounded-sm border border-[#746047]/60 bg-gradient-to-r from-[#231e16]/85 via-[#121720]/95 to-[#090c12] px-3 py-2 shadow-[inset_0_1px_0_rgba(236,210,157,0.08)]"
      title={`${item.name} · ${item.tooltip.primaryStat.label}: ${item.tooltip.primaryStat.value}`}
    >
      <ItemArtwork item={item} size="small" />
      <div className="min-w-0">
        <p
          className="truncate font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.1em]"
          style={{ color: rarityColor(item.rarity) }}
        >
          {item.name}
        </p>
        <p className="mt-1 truncate text-xs text-[#b8ab96]">
          {item.tooltip.primaryStat.label}: {item.tooltip.primaryStat.value}
        </p>
      </div>
    </div>
  );
}

function OfferCard({
  offer,
  characterLevel,
  gold,
  inventorySlotsUsed,
  inventorySlotCapacity,
  busy,
  onBuy,
}: {
  offer: RustyAnvilShopOffer;
  characterLevel: number;
  gold: number;
  inventorySlotsUsed: number;
  inventorySlotCapacity: number;
  busy: boolean;
  onBuy: (slot: number) => void;
}) {
  const requiredLevel = offer.item.tooltip.requiredLevel;
  const slotCost = offer.item.tooltip.inventorySlots;
  const canBuy =
    offer.quantity > 0 &&
    characterLevel >= requiredLevel &&
    gold >= offer.priceMinor &&
    inventorySlotsUsed + slotCost <= inventorySlotCapacity &&
    !busy;

  let disabledReason = "";
  if (offer.quantity < 1) disabledReason = "Sold out";
  else if (characterLevel < requiredLevel) disabledReason = `Requires level ${requiredLevel}`;
  else if (gold < offer.priceMinor) disabledReason = "Not enough Coins";
  else if (inventorySlotsUsed + slotCost > inventorySlotCapacity) disabledReason = "Not enough pack space";

  return (
    <article className="group flex min-h-[285px] flex-col rounded-sm border border-[#746047]/60 bg-gradient-to-br from-[#231e16]/85 via-[#121720]/95 to-[#090c12] p-3 shadow-[inset_0_1px_0_rgba(236,210,157,0.08),inset_0_0_18px_rgba(0,0,0,0.35)] transition-colors hover:border-bronze/55">
      <div className="relative mb-2 flex aspect-square items-center justify-center overflow-hidden rounded-sm border border-[#5c4d38]/55 bg-[#090c12]/75">
        <ItemArtwork item={offer.item} />
        <span className="absolute right-2 top-2 border border-[#806746]/60 bg-black/70 px-2 py-1 font-mono text-[10px] text-[#c8baa3]">
          {offer.quantity > 0 ? `${offer.quantity} in stock` : "Sold out"}
        </span>
      </div>
      <div className="flex-1">
        <h3
          className="line-clamp-2 min-h-8 font-[family-name:var(--font-display)] text-[10px] uppercase leading-snug tracking-[0.1em]"
          style={{ color: rarityColor(offer.item.rarity) }}
        >
          {offer.item.name}
        </h3>
        <p className="mt-1 text-[11px] text-[#b8ab96]">
          {offer.item.tooltip.primaryStat.label}: {offer.item.tooltip.primaryStat.value}
        </p>
        <p className="mt-1 text-[10px] text-[#8d7f6a]">
          Level {requiredLevel} · {slotCost} pack {slotCost === 1 ? "slot" : "slots"}
        </p>
      </div>
      <div className="mt-3 border-t border-[#5c4d38]/55 pt-3">
        <p className="mb-2 text-center font-[family-name:var(--font-display)] text-xs font-semibold tracking-wide text-[#e2c17e]">
          {offer.priceMinor.toLocaleString()} Coins
        </p>
        <button
          type="button"
          disabled={!canBuy}
          onClick={() => onBuy(offer.slot)}
          title={disabledReason || `Buy ${offer.item.name}`}
          className="w-full rounded-sm border border-[#a8895a]/55 bg-[#a8895a]/15 px-3 py-2 font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.16em] text-[#f0d9a8] transition-colors hover:bg-[#a8895a]/25 disabled:cursor-not-allowed disabled:border-[#5c4d38]/45 disabled:bg-black/20 disabled:text-[#766b5b]"
        >
          {canBuy ? "Buy" : disabledReason || "Unavailable"}
        </button>
      </div>
    </article>
  );
}

export function RustyAnvilShopScreen({ initialData }: Props) {
  const [data, setData] = useState(initialData);
  const [inventoryPage, setInventoryPage] = useState(0);
  const [busy, setBusy] = useState<string | null>(null);
  const [confirmRestock, setConfirmRestock] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now());
  const [serverOffset, setServerOffset] = useState(
    Date.parse(initialData.serverTime) - Date.now(),
  );

  const inventoryPageCount = Math.max(1, Math.ceil(data.inventory.length / INVENTORY_PAGE_SIZE));
  const inventoryPageItems = useMemo(
    () => data.inventory.slice(
      inventoryPage * INVENTORY_PAGE_SIZE,
      (inventoryPage + 1) * INVENTORY_PAGE_SIZE,
    ),
    [data.inventory, inventoryPage],
  );

  useEffect(() => {
    const clock = window.setInterval(() => setNow(Date.now()), 1000);
    let disposed = false;

    async function refreshShop() {
      if (document.visibilityState !== "visible") return;
      try {
        const response = await fetch("/api/shop", { cache: "no-store" });
        const payload = (await response.json()) as RustyAnvilShopData & { error?: string };
        if (!response.ok) throw new Error(payload.error ?? "Could not refresh Rusty Anvil stock.");
        if (disposed) return;
        setData(payload);
        setServerOffset(Date.parse(payload.serverTime) - Date.now());
        setInventoryPage((page) => Math.min(page, Math.max(0, Math.ceil(payload.inventory.length / INVENTORY_PAGE_SIZE) - 1)));
        setLoadError(null);
      } catch (error) {
        if (!disposed) {
          setLoadError(error instanceof Error ? error.message : "Could not refresh Rusty Anvil stock.");
        }
      }
    }

    const poll = window.setInterval(() => void refreshShop(), 15_000);
    return () => {
      disposed = true;
      window.clearInterval(clock);
      window.clearInterval(poll);
    };
  }, []);

  const secondsUntilRestock = Math.max(
    0,
    Math.ceil((Date.parse(data.nextRestockAt) - (now + serverOffset)) / 1000),
  );

  async function submitMutation(endpoint: string, key: string, body?: { slot: number }) {
    setBusy(key);
    setNotice(null);
    setLoadError(null);
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
      const payload = (await response.json()) as MutationResponse;
      if (!response.ok || !payload.data) {
        throw new Error(payload.error ?? "The shop transaction could not be completed.");
      }
      const updatedData = payload.data;
      setData(updatedData);
      setServerOffset(Date.parse(updatedData.serverTime) - Date.now());
      setNotice(payload.message ?? "The shop has been updated.");
      setConfirmRestock(false);
      setInventoryPage((page) => Math.min(page, Math.max(0, Math.ceil(updatedData.inventory.length / INVENTORY_PAGE_SIZE) - 1)));
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "The shop transaction could not be completed.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="grid gap-4 xl:grid-cols-[300px_minmax(0,1fr)]">
      <Panel className="border-[#806746]/70 bg-[#11130f]/90 p-4 shadow-[0_18px_48px_rgba(0,0,0,0.5)]">
        <div className="mb-4 flex items-start justify-between gap-2">
          <div>
            <p className="font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.24em] text-[#a8895a]">
              Your Pack
            </p>
            <h2 className="mt-1 font-[family-name:var(--font-display)] text-lg font-semibold tracking-wide text-[#f0e6d2]">
              Inventory
            </h2>
          </div>
          <span className="pt-1 font-mono text-[10px] text-[#b8a47f]">
            {data.inventorySlotsUsed}/{data.inventorySlotCapacity}
          </span>
        </div>

        <div className="min-h-[560px] space-y-2">
          {inventoryPageItems.length > 0 ? inventoryPageItems.map((item) => (
            <InventoryEntry key={item.id} item={item} />
          )) : (
            <div className="flex min-h-[180px] items-center justify-center rounded-sm border border-dashed border-[#5c4d38]/60 px-5 text-center text-sm text-[#8d7f6a]">
              Your pack is empty.
            </div>
          )}
        </div>

        {inventoryPageCount > 1 ? (
          <div className="mt-4 flex items-center justify-between border-t border-[#5c4d38]/55 pt-3">
            <button
              type="button"
              onClick={() => setInventoryPage((page) => Math.max(0, page - 1))}
              disabled={inventoryPage === 0}
              aria-label="Previous inventory page"
              className="rounded-sm border border-[#806746]/50 px-3 py-1.5 text-lg text-[#d6b07a] hover:bg-black/30 disabled:cursor-not-allowed disabled:opacity-35"
            >
              ‹
            </button>
            <span className="font-mono text-[10px] tracking-wider text-[#b8ab96]">
              Pack {inventoryPage + 1} / {inventoryPageCount}
            </span>
            <button
              type="button"
              onClick={() => setInventoryPage((page) => Math.min(inventoryPageCount - 1, page + 1))}
              disabled={inventoryPage >= inventoryPageCount - 1}
              aria-label="Next inventory page"
              className="rounded-sm border border-[#806746]/50 px-3 py-1.5 text-lg text-[#d6b07a] hover:bg-black/30 disabled:cursor-not-allowed disabled:opacity-35"
            >
              ›
            </button>
          </div>
        ) : null}
      </Panel>

      <Panel className="border-[#806746]/70 bg-[#11130f]/90 p-4 shadow-[0_18px_48px_rgba(0,0,0,0.5)] sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#5c4d38]/55 pb-4">
          <div>
            <p className="font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.24em] text-[#a8895a]">
              Iron, Ash & Old Debts
            </p>
            <h2 className="mt-1 font-[family-name:var(--font-display)] text-xl font-semibold tracking-wide text-[#f3e9d5]">
              Weapons for Sale
            </h2>
            <p className="mt-1 text-xs text-[#b8ab96]">
              {data.gold.toLocaleString()} Coins · {data.ashSeals} Ash Seals
            </p>
          </div>

          <div className="flex flex-col items-start gap-2 sm:items-end">
            <p className="font-mono text-xs tabular-nums text-[#d2bb8a]" role="timer" aria-live="off">
              Restocks in {formatCountdown(secondsUntilRestock)}
            </p>
            {confirmRestock ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] text-[#c8baa3]">
                  Spend {data.restockCost} Ash Seal to rotate stock?
                </span>
                <button
                  type="button"
                  disabled={busy !== null || data.ashSeals < data.restockCost}
                  onClick={() => void submitMutation("/api/shop/refresh", "refresh")}
                  className="rounded-sm border border-[#a8895a]/65 bg-[#a8895a]/20 px-3 py-1.5 font-[family-name:var(--font-display)] text-[9px] uppercase tracking-[0.12em] text-[#f0d9a8] hover:bg-[#a8895a]/30 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {busy === "refresh" ? "Restocking..." : "Confirm"}
                </button>
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() => setConfirmRestock(false)}
                  className="rounded-sm border border-[#5c4d38]/70 px-3 py-1.5 text-[10px] text-[#b8ab96] hover:bg-black/20 disabled:opacity-40"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={busy !== null || data.ashSeals < data.restockCost}
                onClick={() => setConfirmRestock(true)}
                title={data.ashSeals < data.restockCost ? "Not enough Ash Seals" : "Spend Ash Seals to rotate stock now"}
                className="rounded-sm border border-[#806746]/60 bg-black/25 px-3 py-1.5 font-[family-name:var(--font-display)] text-[9px] uppercase tracking-[0.12em] text-[#cdb78a] hover:bg-black/40 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Restore stock · {data.restockCost} Ash Seal
              </button>
            )}
          </div>
        </div>

        {notice ? (
          <p className="mt-3 rounded-sm border border-[#806746]/45 bg-[#a8895a]/10 px-3 py-2 text-xs text-[#e2d2b5]" role="status">
            {notice}
          </p>
        ) : null}
        {loadError ? (
          <p className="mt-3 rounded-sm border border-rust/50 bg-rust/10 px-3 py-2 text-xs text-[#efc2b7]" role="alert">
            {loadError}
          </p>
        ) : null}

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-4">
          {data.stock.map((offer) => (
            <OfferCard
              key={offer.slot}
              offer={offer}
              characterLevel={data.characterLevel}
              gold={data.gold}
              inventorySlotsUsed={data.inventorySlotsUsed}
              inventorySlotCapacity={data.inventorySlotCapacity}
              busy={busy !== null}
              onBuy={(slot) => void submitMutation("/api/shop/buy", `buy-${slot}`, { slot })}
            />
          ))}
        </div>
      </Panel>
    </div>
  );
}
