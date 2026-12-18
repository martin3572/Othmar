"use server";

import { redirect } from "next/navigation";
import { requireCharacter } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { locationFromRouteId } from "@/lib/world-locations";

export async function travelToLocationAction(formData: FormData) {
  const { character } = await requireCharacter();
  const routeId = String(formData.get("locationRouteId") ?? "");
  const locationId = locationFromRouteId(routeId);
  if (!locationId) throw new Error("Invalid destination.");

  const canTravel = await prisma.$transaction(async (tx) => {
    const [active, plannedCount] = await Promise.all([
      tx.activeExpedition.findUnique({
        where: { openCharacterId: character.id },
        select: { id: true },
      }),
      tx.expeditionQueueEntry.count({ where: { characterId: character.id } }),
    ]);
    if (active || plannedCount > 0) return false;

    await tx.character.update({
      where: { id: character.id },
      data: { currentLocationId: locationId },
    });
    return true;
  });

  if (!canTravel) redirect("/game/expeditions?travelBlocked=1");
  redirect(`/game/${routeId}`);
}
