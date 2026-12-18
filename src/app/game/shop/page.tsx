import { redirect } from "next/navigation";
import { requireCharacter } from "@/lib/auth";
import { getExpeditionQueueState } from "@/lib/expeditions";

export default async function ShopPage() {
  const { character } = await requireCharacter();
  const expeditionState = await getExpeditionQueueState(character.id);
  if (expeditionState.active) redirect("/game/expeditions");
  redirect("/game/vesperfall/smithy");
}
