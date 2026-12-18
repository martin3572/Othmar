import { redirect } from "next/navigation";
import { PlaceholderPanel } from "@/components/game/PlaceholderPanel";
import { requireCharacter } from "@/lib/auth";
import { getExpeditionQueueState } from "@/lib/expeditions";

export default async function ShopPage() {
  const { character } = await requireCharacter();
  const expeditionState = await getExpeditionQueueState(character.id);
  if (expeditionState.active) redirect("/game/expeditions");

  return <PlaceholderPanel title="Shop" />;
}
