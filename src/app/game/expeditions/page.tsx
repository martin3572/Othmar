import { ExpeditionsScreen } from "@/components/game/ExpeditionsScreen";
import { requireCharacter } from "@/lib/auth";
import { getExpeditionQueueState } from "@/lib/expeditions";

export default async function ExpeditionsPage({
  searchParams,
}: {
  searchParams: Promise<{ travelBlocked?: string }>;
}) {
  const { character } = await requireCharacter();
  const [initialData, params] = await Promise.all([
    getExpeditionQueueState(character.id),
    searchParams,
  ]);

  return (
    <ExpeditionsScreen
      initialData={initialData}
      mode="queue"
      travelBlocked={params.travelBlocked === "1"}
    />
  );
}
