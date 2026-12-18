import { NextResponse } from "next/server";
import { scheduleExpedition } from "@/lib/expeditions";
import { expeditionErrorResponse, getApiCharacter } from "../route-auth";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const auth = await getApiCharacter();
  if (!auth.ok) return auth.response;

  let body: { offerId?: unknown };
  try {
    body = (await request.json()) as { offerId?: unknown };
  } catch {
    return NextResponse.json({ error: "invalid JSON body" }, { status: 400 });
  }
  if (typeof body.offerId !== "string" || !body.offerId.trim()) {
    return NextResponse.json({ error: "offerId is required" }, { status: 400 });
  }

  try {
    const data = await scheduleExpedition(auth.character.id, body.offerId);
    const { serverTime, ...queue } = data;
    return NextResponse.json(
      { ...queue, server_time: serverTime },
      { status: 201, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return expeditionErrorResponse(error);
  }
}
