import { NextResponse } from "next/server";
import { beginExpeditionJourney } from "@/lib/expeditions";
import { expeditionErrorResponse, getApiCharacter } from "../route-auth";

export const runtime = "nodejs";

export async function POST() {
  const auth = await getApiCharacter();
  if (!auth.ok) return auth.response;

  try {
    const data = await beginExpeditionJourney(auth.character.id);
    const { serverTime, ...queue } = data;
    return NextResponse.json(
      { ...queue, server_time: serverTime },
      { status: 201, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return expeditionErrorResponse(error);
  }
}
