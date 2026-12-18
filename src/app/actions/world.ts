"use server";

import { redirect } from "next/navigation";
import { requireCharacter } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getVesperfallDistrict } from "@/lib/vesperfall-districts";
import { locationFromRouteId } from "@/lib/world-locations";

export async function travelToLocationAction(formData: FormData) {
  const { character } = await requireCharacter();
  const routeId = String(formData.get("locationRouteId") ?? "");
  const locationId = locationFromRouteId(routeId);
  if (!locationId) throw new Error("Invalid destination.");
  const districtId = String(formData.get("afterTravelDistrict") ?? "");
  const district = districtId ? getVesperfallDistrict(districtId) : null;
  if (districtId && (!district || district.locationId !== locationId)) {
    throw new Error("Invalid destination district.");
  }

  const canTravel = await prisma.$transaction(async (tx) => {
    const active = await tx.activeExpedition.findUnique({
      where: { openCharacterId: character.id },
      select: { id: true },
    });
    if (active) return false;

    await tx.character.update({
      where: { id: character.id },
      data: { currentLocationId: locationId },
    });
    return true;
  });

  if (!canTravel) redirect("/game/expeditions?travelBlocked=1");
  if (district) redirect(`/game/vesperfall/${district.id}`);
  redirect(`/game/${routeId}`);
}
