import { NextResponse } from "next/server";
import { getExpeditionOffers } from "@/lib/expeditions";
import { expeditionErrorResponse, getApiCharacter } from "../route-auth";

export const runtime = "nodejs";

export async function GET() {
  const auth = await getApiCharacter();
  if (!auth.ok) return auth.response;

  try {
    const data = await getExpeditionOffers(auth.character.id);
    const {
      serverTime,
      playerStats,
      currentLocationName,
      levelBracket,
      effectiveLevel,
      isQuestHub,
      ...queue
    } = data;
    return NextResponse.json(
      {
        ...queue,
        player_stats: playerStats,
        current_location_name: currentLocationName,
        level_bracket: levelBracket,
        effective_level: effectiveLevel,
        is_quest_hub: isQuestHub,
        server_time: serverTime,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return expeditionErrorResponse(error);
  }
}
