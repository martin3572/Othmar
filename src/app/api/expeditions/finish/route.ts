import { NextResponse } from "next/server";
import { finishExpeditionEarly } from "@/lib/expeditions";
import { expeditionErrorResponse, getApiCharacter } from "../route-auth";

export const runtime = "nodejs";

export async function POST() {
  const auth = await getApiCharacter();
  if (!auth.ok) return auth.response;

  try {
    const data = await finishExpeditionEarly(auth.character.id);
    const { serverTime, ...queue } = data;
    return NextResponse.json(
      { ...queue, server_time: serverTime },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return expeditionErrorResponse(error);
  }
}
