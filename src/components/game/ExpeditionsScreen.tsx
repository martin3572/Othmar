"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Panel } from "@/components/ui/Panel";
import { ExpeditionResultModal } from "@/components/game/ExpeditionResultModal";
import { RARITIES, RARITY_TIERS, type Rarity } from "@/lib/item-schema";
import { ashSealCostForRemainingSeconds } from "@/lib/expedition-contracts";
import type {
  ActiveExpeditionDTO,
  CompletedExpeditionDTO,
  ExpeditionOfferDTO,
  ExpeditionPageData,
  PlannedExpeditionDTO,
  RarityWeights,
} from "@/lib/expedition-contracts";
import type { DerivedStats } from "@/lib/items";

type Props = {
  initialData: ExpeditionPageData;
  initialShowOffers: boolean;
  travelBlocked: boolean;
};

type QueueResponse = {
  active: ActiveExpeditionDTO | null;
  planned: PlannedExpeditionDTO[];
  completedExpeditions: CompletedExpeditionDTO[];
  queueCount: number;
  availableQueueSlots: number;
  ashSeals: number;
  server_time: string;
};

type OffersResponse = QueueResponse & {
  offers: ExpeditionOfferDTO[];
  player_stats: DerivedStats;
  current_location_name: string;
  level_bracket: { minLevel: number; maxLevel: number } | null;
  effective_level: number | null;
  is_quest_hub: boolean;
};

const DIFFICULTY_STYLE = {
  easy: { label: "Easy · Quick", color: "text-[#b8c89b]", border: "border-[#71835e]/60", panel: "bg-[#71835e]/10" },
  normal: { label: "Normal", color: "text-[#d6b07a]", border: "border-bronze/60", panel: "bg-bronze/10" },
  hard: { label: "Hard", color: "text-[#d69870]", border: "border-[#a96443]/65", panel: "bg-[#9a4a32]/10" },
  dangerous: { label: "Dangerous · High Risk", color: "text-[#d68178]", border: "border-rust/70", panel: "bg-rust/15" },
} as const;

const RISK_STYLE: Record<string, string> = {
  Favorable: "border-[#71835e]/60 bg-[#71835e]/10 text-[#c5d5a5]",
  Even: "border-bronze/60 bg-bronze/10 text-[#e2c58f]",
  "High Risk": "border-[#a96443]/65 bg-[#9a4a32]/10 text-[#dfa17f]",
  Dire: "border-rust/70 bg-rust/15 text-[#e2a19a]",
};

function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remaining = seconds % 60;
  return [hours, minutes, remaining].map((part) => String(part).padStart(2, "0")).join(":");
}

function formatRange(range: { min: number; max: number }, suffix = ""): string {
  return `${range.min}–${range.max}${suffix}`;
}

function raritySummary(weights: RarityWeights): { rarity: Rarity; weight: number }[] {
  return RARITIES
    .map((rarity) => ({ rarity, weight: weights[rarity] ?? 0 }))
    .filter((entry) => entry.weight > 0)
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 3);
}

function Readiness({ stats }: { stats: DerivedStats }) {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-y border-[#6e593e]/50 py-3 text-xs text-[#b8ab96]">
      <span className="font-[family-name:var(--font-display)] text-[9px] uppercase tracking-[0.2em] text-[#c0a26c]">
        Your readiness
      </span>
      <span>Health <strong className="ml-1 text-[#e8dcc5]">{stats.maxHp}</strong></span>
      <span>Attack <strong className="ml-1 text-[#e8dcc5]">{stats.attack}</strong></span>
      <span>Defense <strong className="ml-1 text-[#e8dcc5]">{stats.defense}</strong></span>
      <span>Crit <strong className="ml-1 text-[#e8dcc5]">{stats.critChance}%</strong></span>
      <span>Evasion <strong className="ml-1 text-[#e8dcc5]">{stats.evasionChance}%</strong></span>
    </div>
  );
}

function OfferCard({
  offer,
  busy,
  queueFull,
  activeRun,
  onStart,
}: {
  offer: ExpeditionOfferDTO;
  busy: boolean;
  queueFull: boolean;
  activeRun: boolean;
  onStart: (offer: ExpeditionOfferDTO) => void;
}) {
  const style = DIFFICULTY_STYLE[offer.difficulty];
  const riskStyle = RISK_STYLE[offer.riskLabel] ?? RISK_STYLE.Even;

  return (
    <Panel className="flex h-full flex-col border-[#6e593e]/70 bg-gradient-to-br from-[#171710]/95 via-[#10141b]/95 to-[#0b0d12] p-5 shadow-[0_18px_48px_rgba(0,0,0,0.42)]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-[family-name:var(--font-display)] text-[9px] uppercase tracking-[0.24em] text-[#8d7f6a]">
            {offer.locationName} · Level {offer.effectiveLevel} · Expedition
          </p>
          <h2 className="mt-2 font-[family-name:var(--font-display)] text-lg font-semibold tracking-wide text-[#f0e6d2]">
            {offer.title}
          </h2>
        </div>
        <span className={`chip shrink-0 ${style.border} ${style.panel} ${style.color}`}>
          {style.label}
        </span>
      </div>

      <p className="mt-3 min-h-12 text-sm italic leading-relaxed text-[#b8ab96]">{offer.description}</p>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-y border-[#594a36]/55 py-2 text-[10px] uppercase tracking-[0.16em] text-[#9f927e]">
        <span>Duration <strong className="ml-1 text-[#e8dcc5]">{formatDuration(offer.durationSec)}</strong></span>
        <span className={`chip ${riskStyle}`}>{offer.riskLabel} · {offer.riskRatio.toFixed(2)}×</span>
      </div>

      <div className="mt-4">
        <p className="mb-2 font-[family-name:var(--font-display)] text-[9px] uppercase tracking-[0.22em] text-[#c0a26c]">
          Enemy estimate · No name recorded
        </p>
        <div className="grid grid-cols-2 gap-2 text-xs">
          {[
            ["Damage", formatRange(offer.enemyStatRanges.damage)],
            ["Health", formatRange(offer.enemyStatRanges.hp)],
            ["Armor", formatRange(offer.enemyStatRanges.armor)],
            ["Crit", formatRange(offer.enemyStatRanges.crit, "%")],
            ["Evade", formatRange(offer.enemyStatRanges.evade, "%")],
          ].map(([label, value]) => (
            <div key={label} className="flex items-center justify-between rounded-sm border border-[#4e4435]/55 bg-black/25 px-2.5 py-2">
              <span className="font-[family-name:var(--font-display)] text-[9px] uppercase tracking-[0.12em] text-[#8d7f6a]">{label}</span>
              <span className="text-[#e5d7bd]">{value}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2">
        <RewardCell label="Gold" value={formatRange(offer.rewardPreview.gold)} />
        <RewardCell label="XP" value={formatRange(offer.rewardPreview.xp)} />
        <RewardCell label="Item chance" value={`${Math.round(offer.rewardPreview.itemDropChance * 100)}%`} />
      </div>

      <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[9px] uppercase tracking-[0.12em] text-[#90836e]">
        <span className="text-[#a8895a]">Rarity weights</span>
        {raritySummary(offer.rewardPreview.rarityWeights).map(({ rarity, weight }) => (
          <span key={rarity} style={{ color: RARITY_TIERS[rarity].color }}>
            {rarity} {weight.toFixed(1)}%
          </span>
        ))}
      </div>

      <button
        className="btn-primary mt-5 w-full px-4 py-2.5"
        disabled={busy || offer.scheduled || queueFull}
        onClick={() => onStart(offer)}
        type="button"
      >
        {busy ? "Sealing the route…" : offer.scheduled ? "Already Scheduled" : activeRun ? "Schedule Expedition" : "Begin Expedition"}
      </button>
    </Panel>
  );
}

function RewardCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-sm border border-[#5c4d38]/65 bg-[#0b0d12]/70 px-2 py-2 text-center shadow-[inset_0_1px_0_rgba(236,210,157,0.04)]">
      <p className="font-[family-name:var(--font-display)] text-[8px] uppercase tracking-[0.14em] text-[#8d7f6a]">{label}</p>
      <p className="mt-1 text-xs font-semibold text-[#e8dcc5]">{value}</p>
    </div>
  );
}

function PlannedExpeditions({
  planned,
  serverNow,
}: {
  planned: PlannedExpeditionDTO[];
  serverNow: number;
}) {
  if (planned.length === 0) return null;

  return (
    <Panel className="border-[#6e593e]/65 bg-[#10141b]/90 p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="font-[family-name:var(--font-display)] text-sm uppercase tracking-[0.2em] text-[#e8dcc5]">
          Planned Expeditions
        </h2>
        <span className="text-[10px] uppercase tracking-[0.15em] text-[#9f927e]">
          {planned.length} scheduled
        </span>
      </div>
      <ol className="grid gap-3 md:grid-cols-2">
        {planned.map((expedition) => {
          const startsIn = Math.max(0, Math.ceil((Date.parse(expedition.startsAt) - serverNow) / 1000));
          return (
            <li
              key={expedition.id}
              className="rounded-sm border border-[#594a36]/60 bg-black/25 p-4"
            >
              <p className="text-[9px] uppercase tracking-[0.18em] text-[#a8895a]">
                Queue {expedition.queuePosition} · {expedition.locationName} · {DIFFICULTY_STYLE[expedition.difficulty].label}
              </p>
              <h3 className="mt-2 font-[family-name:var(--font-display)] text-base text-[#e8dcc5]">
                {expedition.title}
              </h3>
              <p className="mt-1 text-xs text-[#9f927e]">
                Begins in {formatDuration(startsIn)} · Runs for {formatDuration(expedition.durationSec)}
              </p>
            </li>
          );
        })}
      </ol>
    </Panel>
  );
}

function OfferSelection({
  offers,
  locationName,
  levelBracket,
  effectiveLevel,
  isQuestHub,
  busy,
  activeRun,
  queueFull,
  onStart,
}: {
  offers: ExpeditionOfferDTO[];
  locationName: string;
  levelBracket: { minLevel: number; maxLevel: number } | null;
  effectiveLevel: number | null;
  isQuestHub: boolean;
  busy: boolean;
  activeRun: boolean;
  queueFull: boolean;
  onStart: (offer: ExpeditionOfferDTO) => void;
}) {
  return (
    <section className="space-y-4">
      <div>
        <p className="font-[family-name:var(--font-display)] text-[9px] uppercase tracking-[0.25em] text-[#a8895a]">
          {locationName} · Available expeditions
        </p>
        {levelBracket && effectiveLevel !== null ? (
          <p className="mt-1 text-xs text-[#9f927e]">
            Location bracket {levelBracket.minLevel}–{levelBracket.maxLevel} · This set scales to level {effectiveLevel}
          </p>
        ) : null}
      </div>

      {!isQuestHub ? (
        <div role="status" className="rounded-sm border border-[#594a36]/70 bg-[#10141b]/80 px-4 py-3 text-sm text-[#b8ab96]">
          No expedition board is open at this location.
        </div>
      ) : queueFull ? (
        <div role="status" className="rounded-sm border border-bronze/50 bg-bronze/10 px-4 py-3 text-sm text-[#e8dcc5]">
          Your three expedition slots are full. A new offer can be scheduled when a run completes.
        </div>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2 2xl:grid-cols-4">
          {offers.map((offer) => (
            <OfferCard
              key={offer.id}
              offer={offer}
              busy={busy}
              queueFull={queueFull}
              activeRun={activeRun}
              onStart={onStart}
            />
          ))}
        </div>
      )}
    </section>
  );
}

function ActiveRun({
  active,
  serverNow,
  busy,
  queueCount,
  availableQueueSlots,
  ashSeals,
  onShowOffers,
  onFinish,
  error,
}: {
  active: ActiveExpeditionDTO;
  serverNow: number;
  busy: boolean;
  queueCount: number;
  availableQueueSlots: number;
  ashSeals: number;
  onShowOffers: () => void;
  onFinish: () => void;
  error: string | null;
}) {
  const startedAt = Date.parse(active.startedAt);
  const endsAt = Date.parse(active.endsAt);
  const remainingSeconds = Math.max(0, Math.ceil((endsAt - serverNow) / 1000));
  const elapsed = Math.min(active.durationSec, Math.max(0, (serverNow - startedAt) / 1000));
  const progress = Math.min(100, (elapsed / active.durationSec) * 100);
  const finishCost = ashSealCostForRemainingSeconds(remainingSeconds);
  const canAffordFinish = ashSeals >= finishCost;
  const style = DIFFICULTY_STYLE[active.difficulty];
  const rewards = active.rewardPreview;

  return (
    <section className="relative isolate min-h-[calc(100vh-7rem)] w-full overflow-hidden bg-[#090b10]">
      <Image
        src="/assets/enemies/wolf.jpeg"
        alt=""
        fill
        priority
        sizes="100vw"
        className="object-cover opacity-60"
      />
      <div className="absolute inset-0 z-0 bg-[linear-gradient(to_top,rgba(5,7,10,0.96)_0%,rgba(7,9,13,0.82)_34%,rgba(7,9,13,0.16)_76%,rgba(7,9,13,0.06)_100%)]" />
      <div className="absolute inset-0 z-0 bg-[radial-gradient(ellipse_75%_70%_at_70%_40%,rgba(120,76,36,0.13),transparent_72%)]" />

      <div className="relative z-10 mx-auto flex min-h-[calc(100vh-7rem)] w-full max-w-6xl flex-col justify-end px-5 py-10 sm:px-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <p className="font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.28em] text-[#c0a26c]">
            {active.locationName} · Expedition in progress
          </p>
          <span className={`chip ${style.border} ${style.panel} ${style.color}`}>{style.label}</span>
        </div>

        {error ? (
          <div role="alert" className="mb-4 rounded-sm border border-rust/55 bg-[#160c0c]/90 px-4 py-3 text-sm text-[#efc2b7]">
            {error}
          </div>
        ) : null}

        <Panel className="max-w-3xl border-[#806746]/75 bg-[#0b0d12]/82 p-5 shadow-[0_24px_70px_rgba(0,0,0,0.65)] backdrop-blur-md sm:p-8">
          <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-wide text-[#f3e9d5] sm:text-3xl">
            {active.title}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#b8ab96]">{active.description}</p>

          <div className="mt-6 flex flex-wrap items-end justify-between gap-5">
            <div>
              <p className="font-[family-name:var(--font-display)] text-[9px] uppercase tracking-[0.24em] text-[#a8895a]">
                Time until the road returns
              </p>
              <p className="mt-2 font-[family-name:var(--font-display)] text-4xl font-semibold tabular-nums tracking-[0.12em] text-[#f0e6d2] sm:text-5xl">
                {formatDuration(remainingSeconds)}
              </p>
            </div>
            <p className="text-xs uppercase tracking-[0.16em] text-[#9f927e]">
              {remainingSeconds === 0 ? "Resolving expedition and advancing the queue" : "The outcome remains sealed"}
            </p>
          </div>

          <div
            className="mt-4 h-2 overflow-hidden rounded-sm border border-[#5c4d38]/70 bg-black/60"
            role="progressbar"
            aria-label="Expedition progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress)}
          >
            <div
              className="h-full bg-gradient-to-r from-[#76522f] via-[#bb8a4c] to-[#dfbd7d] shadow-[0_0_16px_rgba(197,154,90,0.45)] transition-[width] duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>

          <div className="mt-6 grid gap-5 border-t border-[#594a36]/60 pt-5 sm:grid-cols-2">
            <div>
              <p className="mb-2 font-[family-name:var(--font-display)] text-[9px] uppercase tracking-[0.22em] text-[#c0a26c]">
                Estimated threat
              </p>
              <EnemyRanges ranges={active.enemyStatRanges} />
            </div>
            <div>
              <p className="mb-2 font-[family-name:var(--font-display)] text-[9px] uppercase tracking-[0.22em] text-[#c0a26c]">
                Possible spoils
              </p>
              <p className="text-sm leading-7 text-[#c2b6a1]">
                {formatRange(rewards.gold)} gold · {formatRange(rewards.xp)} XP
                <br />
                Item chance {Math.round(rewards.itemDropChance * 100)}%
              </p>
              <RarityList weights={rewards.rarityWeights} />
            </div>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              className="btn-primary px-5 py-3"
              disabled={busy || !canAffordFinish}
              onClick={onFinish}
              type="button"
            >
              {busy
                ? "Resolving the fight…"
                : remainingSeconds === 0
                  ? "Resolve Expedition"
                  : canAffordFinish
                    ? `End now · ${finishCost} Ash Seal${finishCost === 1 ? "" : "s"}`
                    : `Need ${finishCost} Ash Seals`}
            </button>
            <button
              className="btn-secondary px-5 py-3"
              disabled={availableQueueSlots === 0 || busy}
              onClick={onShowOffers}
              type="button"
            >
              {availableQueueSlots === 0 ? "Expedition Queue Full · 3/3" : "Available Quests / Expeditions"}
            </button>
            <span className="text-[10px] uppercase tracking-[0.15em] text-[#9f927e]">
              {queueCount}/3 expeditions scheduled
            </span>
            <span className="text-[10px] uppercase tracking-[0.15em] text-[#c0a26c]">
              {ashSeals} Ash Seals · 1 per started 5 min remaining
            </span>
          </div>
        </Panel>
      </div>
    </section>
  );
}

function EnemyRanges({ ranges }: { ranges: ActiveExpeditionDTO["enemyStatRanges"] }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs text-[#c2b6a1]">
      <span>Damage <strong className="ml-1 text-[#e5d7bd]">{formatRange(ranges.damage)}</strong></span>
      <span>Health <strong className="ml-1 text-[#e5d7bd]">{formatRange(ranges.hp)}</strong></span>
      <span>Armor <strong className="ml-1 text-[#e5d7bd]">{formatRange(ranges.armor)}</strong></span>
      <span>Crit <strong className="ml-1 text-[#e5d7bd]">{formatRange(ranges.crit, "%")}</strong></span>
      <span>Evade <strong className="ml-1 text-[#e5d7bd]">{formatRange(ranges.evade, "%")}</strong></span>
    </div>
  );
}

function RarityList({ weights }: { weights: RarityWeights }) {
  return (
    <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[9px] uppercase tracking-[0.12em]">
      {raritySummary(weights).map(({ rarity, weight }) => (
        <span key={rarity} style={{ color: RARITY_TIERS[rarity].color }}>
          {rarity} {weight.toFixed(1)}%
        </span>
      ))}
    </div>
  );
}

export function ExpeditionsScreen({
  initialData,
  initialShowOffers,
  travelBlocked,
}: Props) {
  const router = useRouter();
  const [offers, setOffers] = useState(initialData.offers);
  const [playerStats, setPlayerStats] = useState(initialData.playerStats);
  const [active, setActive] = useState(initialData.active);
  const [planned, setPlanned] = useState(initialData.planned);
  const [completedExpeditions, setCompletedExpeditions] = useState(initialData.completedExpeditions);
  const [queueCount, setQueueCount] = useState(initialData.queueCount);
  const [availableQueueSlots, setAvailableQueueSlots] = useState(initialData.availableQueueSlots);
  const [ashSeals, setAshSeals] = useState(initialData.ashSeals);
  const [currentLocationName, setCurrentLocationName] = useState(initialData.currentLocationName);
  const [levelBracket, setLevelBracket] = useState(initialData.levelBracket);
  const [effectiveLevel, setEffectiveLevel] = useState(initialData.effectiveLevel);
  const [isQuestHub, setIsQuestHub] = useState(initialData.isQuestHub);
  const [serverOffset, setServerOffset] = useState(0);
  const [clientNow, setClientNow] = useState(Date.parse(initialData.serverTime));
  const [busy, setBusy] = useState(false);
  const [loadingOffers, setLoadingOffers] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showOffers, setShowOffers] = useState(initialShowOffers);
  const [showTravelNotice, setShowTravelNotice] = useState(travelBlocked);
  const activeRef = useRef(active);
  const showOffersRef = useRef(showOffers);

  useEffect(() => {
    activeRef.current = active;
    showOffersRef.current = showOffers;
  }, [active, showOffers]);

  useEffect(() => {
    const syncClock = () => {
      setServerOffset(Date.parse(initialData.serverTime) - Date.now());
      setClientNow(Date.now());
    };
    syncClock();
    const timer = window.setInterval(() => setClientNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [initialData.serverTime]);

  useEffect(() => {
    if (!travelBlocked) return;
    const timer = window.setTimeout(() => setShowTravelNotice(false), 6000);
    return () => window.clearTimeout(timer);
  }, [travelBlocked]);

  useEffect(() => {
    let disposed = false;
    const refreshActive = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const response = await fetch("/api/expeditions/claim", { method: "POST", cache: "no-store" });
        const payload = (await response.json()) as QueueResponse & { error?: string };
        if (!response.ok) throw new Error(payload.error ?? "Could not refresh expedition status.");
        if (disposed) return;
        const hadActiveRun = activeRef.current !== null;
        activeRef.current = payload.active;
        setServerOffset(Date.parse(payload.server_time) - Date.now());
        setClientNow(Date.now());
        setActive(payload.active);
        setPlanned(payload.planned);
        setQueueCount(payload.queueCount);
        setAvailableQueueSlots(payload.availableQueueSlots);
        setAshSeals(payload.ashSeals);
        setCompletedExpeditions(payload.completedExpeditions);
        setError(null);
        if (!payload.active && hadActiveRun && showOffersRef.current) {
          await refreshOffers();
        }
      } catch (requestError) {
        if (!disposed) {
          setError(requestError instanceof Error ? requestError.message : "Could not refresh expedition status.");
        }
      }
    };
    const timer = window.setInterval(() => void refreshActive(), 15_000);
    return () => {
      disposed = true;
      window.clearInterval(timer);
    };
  }, []);

  const estimatedServerNow = clientNow + serverOffset;

  async function refreshOffers() {
    const response = await fetch("/api/expeditions/offers", { cache: "no-store" });
    const payload = (await response.json()) as OffersResponse & { error?: string };
    if (!response.ok) throw new Error(payload.error ?? "Could not refresh expedition offers.");
    setOffers(payload.offers);
    setPlayerStats(payload.player_stats);
    activeRef.current = payload.active;
    setActive(payload.active);
    setPlanned(payload.planned);
    setQueueCount(payload.queueCount);
    setAvailableQueueSlots(payload.availableQueueSlots);
    setAshSeals(payload.ashSeals);
    setCompletedExpeditions(payload.completedExpeditions);
    setCurrentLocationName(payload.current_location_name);
    setLevelBracket(payload.level_bracket);
    setEffectiveLevel(payload.effective_level);
    setIsQuestHub(payload.is_quest_hub);
    setServerOffset(Date.parse(payload.server_time) - Date.now());
    setClientNow(Date.now());
  }

  async function showAvailableOffers() {
    setLoadingOffers(true);
    setError(null);
    try {
      await refreshOffers();
      setShowOffers(true);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not load expedition offers.");
    } finally {
      setLoadingOffers(false);
    }
  }

  async function queueExpedition(offer: ExpeditionOfferDTO) {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/expeditions/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ offerId: offer.id }),
      });
      const payload = (await response.json()) as QueueResponse & { error?: string };
      if (!response.ok || !payload.server_time) {
        throw new Error(payload.error ?? "Could not schedule the expedition.");
      }
      setActive(payload.active);
      setPlanned(payload.planned);
      setQueueCount(payload.queueCount);
      setAvailableQueueSlots(payload.availableQueueSlots);
      setAshSeals(payload.ashSeals);
      setCompletedExpeditions(payload.completedExpeditions);
      setServerOffset(Date.parse(payload.server_time) - Date.now());
      setClientNow(Date.now());
      setShowOffers(true);
      try {
        await refreshOffers();
      } catch (refreshError) {
        setError(refreshError instanceof Error ? refreshError.message : "The expedition was scheduled, but offers could not be refreshed.");
      }
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not schedule the expedition.");
    } finally {
      setBusy(false);
    }
  }

  async function finishExpedition() {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/expeditions/finish", { method: "POST" });
      const payload = (await response.json()) as QueueResponse & { error?: string; code?: string };
      if (!response.ok || !payload.server_time) {
        throw new Error(payload.error ?? "Could not finish the expedition.");
      }
      setActive(payload.active);
      setPlanned(payload.planned);
      setQueueCount(payload.queueCount);
      setAvailableQueueSlots(payload.availableQueueSlots);
      setAshSeals(payload.ashSeals);
      setCompletedExpeditions(payload.completedExpeditions);
      setServerOffset(Date.parse(payload.server_time) - Date.now());
      setClientNow(Date.now());
      router.refresh();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not finish the expedition.");
    } finally {
      setBusy(false);
    }
  }

  async function acknowledgeCompletedExpedition(expeditionId: string) {
    const response = await fetch("/api/expeditions/claim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ expeditionId, acknowledge: true }),
    });
    const payload = (await response.json()) as QueueResponse & { error?: string };
    if (!response.ok || !payload.server_time) {
      throw new Error(payload.error ?? "Could not confirm these expedition rewards.");
    }

    activeRef.current = payload.active;
    setActive(payload.active);
    setPlanned(payload.planned);
    setQueueCount(payload.queueCount);
    setAvailableQueueSlots(payload.availableQueueSlots);
    setAshSeals(payload.ashSeals);
    setCompletedExpeditions(payload.completedExpeditions);
    setServerOffset(Date.parse(payload.server_time) - Date.now());
    setClientNow(Date.now());
  }

  const notice = showTravelNotice ? (
    <div role="status" className="rounded-sm border border-bronze/50 bg-bronze/10 px-4 py-3 text-sm text-[#e8dcc5]">
      An expedition is already in progress. Travel is sealed until your planned runs are complete.
    </div>
  ) : null;
  const errorNotice = error ? (
    <div role="alert" className="rounded-sm border border-rust/55 bg-rust/10 px-4 py-3 text-sm text-[#efc2b7]">
      {error}
    </div>
  ) : null;
  const offerPanel = showOffers ? (
    <OfferSelection
      offers={offers}
      locationName={currentLocationName}
      levelBracket={levelBracket}
      effectiveLevel={effectiveLevel}
      isQuestHub={isQuestHub}
      busy={busy}
      activeRun={active !== null}
      queueFull={availableQueueSlots === 0}
      onStart={queueExpedition}
    />
  ) : null;

  return (
    <>
      {active ? (
        <>
          <ActiveRun
            active={active}
            serverNow={estimatedServerNow}
            busy={busy || loadingOffers}
            queueCount={queueCount}
            availableQueueSlots={availableQueueSlots}
            ashSeals={ashSeals}
            onShowOffers={() => void showAvailableOffers()}
            onFinish={() => void finishExpedition()}
            error={error}
          />
          <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
            {notice}
            <PlannedExpeditions planned={planned} serverNow={estimatedServerNow} />
            {offerPanel}
          </div>
        </>
      ) : (
        <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
          <header className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.3em] text-[#c0a26c]">
                The Borderlands · Timed Quests
              </p>
              <h1 className="mt-2 font-[family-name:var(--font-display)] text-3xl font-semibold tracking-[0.12em] text-[#f3e9d5]">
                Expeditions
              </h1>
              <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#b8ab96]">
                The Century of Silence left broken seals and unfinished patrols across Othmar. Choose a trail by its signs, not by the enemy waiting at its end.
              </p>
            </div>
            <button
              className="btn-primary px-5 py-3"
              disabled={availableQueueSlots === 0 || loadingOffers}
              onClick={() => void showAvailableOffers()}
              type="button"
            >
              {loadingOffers ? "Opening the expedition board…" : "Available Quests / Expeditions"}
            </button>
          </header>

          {notice}
          {errorNotice}
          <Readiness stats={playerStats} />
          {queueCount === 0 ? (
            <Panel className="border-[#594a36]/60 bg-[#10141b]/80 p-5 text-sm text-[#b8ab96]">
              No current or planned expeditions. Choose an offer to begin a run.
            </Panel>
          ) : null}
          <PlannedExpeditions planned={planned} serverNow={estimatedServerNow} />
          {offerPanel}
        </div>
      )}
      {completedExpeditions[0] ? (
        <ExpeditionResultModal
          expedition={completedExpeditions[0]}
          onAcknowledge={acknowledgeCompletedExpedition}
        />
      ) : null}
    </>
  );
}
