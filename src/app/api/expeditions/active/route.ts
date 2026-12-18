import { NextResponse } from "next/server";
import { getExpeditionQueueState } from "@/lib/expeditions";
import { expeditionErrorResponse, getApiCharacter } from "../route-auth";

export const runtime = "nodejs";

export async function GET() {
  const auth = await getApiCharacter();
  if (!auth.ok) return auth.response;

  try {
    const state = await getExpeditionQueueState(auth.character.id);
    const { serverTime, ...queue } = state;
    return NextResponse.json(
      { ...queue, server_time: serverTime },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return expeditionErrorResponse(error);
  }
}
