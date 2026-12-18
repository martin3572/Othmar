import { ExpeditionsScreen } from "@/components/game/ExpeditionsScreen";
import { requireCharacter } from "@/lib/auth";
import { getExpeditionPageData } from "@/lib/expeditions";

export default async function ExpeditionsPage({
  searchParams,
}: {
  searchParams: Promise<{ travelBlocked?: string; offers?: string }>;
}) {
  const { character } = await requireCharacter();
  const [initialData, params] = await Promise.all([
    getExpeditionPageData(character.id),
    searchParams,
  ]);

  return (
    <ExpeditionsScreen
      initialData={initialData}
      initialShowOffers={params.offers === "1" && initialData.active === null}
      travelBlocked={params.travelBlocked === "1"}
    />
  );
}
