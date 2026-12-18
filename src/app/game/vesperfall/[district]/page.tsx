import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ExpeditionsScreen } from "@/components/game/ExpeditionsScreen";
import { RustyAnvilShopScreen } from "@/components/game/RustyAnvilShopScreen";
import { Panel } from "@/components/ui/Panel";
import { travelToLocationAction } from "@/app/actions/world";
import { requireCharacter } from "@/lib/auth";
import { getExpeditionPageData, getExpeditionQueueState } from "@/lib/expeditions";
import { getVesperfallDistrict } from "@/lib/vesperfall-districts";
import { getRustyAnvilShopData } from "@/lib/shop";
import { WORLD_LOCATIONS } from "@/lib/world-locations";

export default async function VesperfallDistrictPage({
  params,
}: {
  params: Promise<{ district: string }>;
}) {
  const [{ district: districtId }, { character }] = await Promise.all([
    params,
    requireCharacter(),
  ]);
  const district = getVesperfallDistrict(districtId);
  if (!district) notFound();

  const queueState = await getExpeditionQueueState(character.id);
  if (queueState.active) redirect("/game/expeditions");

  const isAtVesperfall = character.currentLocationId === district.locationId;
  const expeditionData = isAtVesperfall && district.type === "quest_hub"
    ? await getExpeditionPageData(character.id)
    : null;
  const shopData = isAtVesperfall && district.type === "vendor_smithy"
    ? await getRustyAnvilShopData(character.id)
    : null;
  const questBoardReady = Boolean(
    expeditionData?.isQuestHub &&
      expeditionData.levelBracket?.minLevel === district.minLevel &&
      expeditionData.levelBracket.maxLevel === district.maxLevel,
  );
  const locationName = WORLD_LOCATIONS[district.locationId].name;
  const locationRouteId = WORLD_LOCATIONS[district.locationId].tier;

  return (
    <main className="relative isolate min-h-[calc(100dvh-7rem)] w-full overflow-hidden bg-[#090b10]">
      <Image
        src="/assets/world/Gemini_Generated_Image_low_res.jpeg"
        alt=""
        fill
        priority
        sizes="100vw"
        className="object-cover opacity-65"
      />
      <div className="absolute inset-0 bg-[linear-gradient(to_top,rgba(5,7,10,0.96)_0%,rgba(7,9,13,0.76)_55%,rgba(7,9,13,0.36)_100%)]" />
      <div className="relative z-10 mx-auto w-full max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.28em] text-[#c0a26c]">
              Vesperfall · Levels {district.minLevel}–{district.maxLevel}
            </p>
            <h1 className="mt-2 font-[family-name:var(--font-display)] text-3xl font-semibold tracking-wide text-[#f3e9d5] sm:text-4xl">
              {district.name}
            </h1>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[#d1c5b2]">
              {district.loreNote}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href={`/game/${locationRouteId}`} className="btn-secondary px-4 py-2">
              Back to {locationName}
            </Link>
            <Link href="/game/map" className="btn-secondary px-4 py-2">
              Open World Map
            </Link>
          </div>
        </div>

        {!isAtVesperfall ? (
          <Panel className="max-w-2xl border-[#806746]/75 bg-[#0b0d12]/90 p-6">
            <p className="text-sm leading-relaxed text-[#c8baa3]">
              This district is within Vesperfall. Travel there before visiting.
            </p>
            <form action={travelToLocationAction} className="mt-4">
              <input type="hidden" name="locationRouteId" value={locationRouteId} />
              <input type="hidden" name="afterTravelDistrict" value={district.id} />
              <button type="submit" className="btn-primary px-5 py-2.5">
                Travel to Vesperfall
              </button>
            </form>
          </Panel>
        ) : district.type === "quest_hub" ? (
          questBoardReady && expeditionData ? (
            <ExpeditionsScreen
              mode="offers"
              initialData={expeditionData}
              initialOfferData={expeditionData}
              travelBlocked={false}
            />
          ) : (
            <Panel className="max-w-2xl border-rust/50 bg-[#160c0c]/90 p-6 text-sm text-[#efc2b7]">
              The Watchpost Board is not currently configured for Vesperfall’s level bracket.
            </Panel>
          )
        ) : district.type === "vendor_smithy" && shopData ? (
          <RustyAnvilShopScreen initialData={shopData} />
        ) : (
          <Panel className="max-w-2xl border-[#806746]/75 bg-[#0b0d12]/90 p-6">
            <p className="font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.2em] text-[#c0a26c]">
              {district.type === "storage" ? "Slot-based storage" : district.currency ? `Future trade · ${district.currency}` : "Vesperfall district"}
            </p>
            <p className="mt-3 text-sm leading-relaxed text-[#c8baa3]">
              {district.type === "storage"
                ? "Storage will use inventory slots only; no weight or encumbrance system will be introduced."
                : "This location is reserved for its future shop interface. No currency or items are exchanged yet."}
            </p>
            <button type="button" disabled className="btn-secondary mt-5 cursor-not-allowed px-5 py-2.5 opacity-60">
              {district.type === "storage" ? "Storage UI coming soon" : "Shop UI coming soon"}
            </button>
          </Panel>
        )}
      </div>
    </main>
  );
}
