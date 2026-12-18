import { NextResponse } from "next/server";
import { acknowledgeExpeditionResult, getExpeditionQueueState } from "@/lib/expeditions";
import { expeditionErrorResponse, getApiCharacter } from "../route-auth";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const auth = await getApiCharacter();
  if (!auth.ok) return auth.response;

  try {
    const rawBody = await request.text();
    let body: unknown = {};
    if (rawBody.trim()) {
      try {
        body = JSON.parse(rawBody);
      } catch {
        return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
      }
    }
    if (body === null || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Request body must be an object." }, { status: 400 });
    }
    const payload = body as Record<string, unknown>;
    if (payload.acknowledge === true) {
      if (typeof payload.expeditionId !== "string" || payload.expeditionId.length === 0) {
        return NextResponse.json({ error: "A completed expedition ID is required." }, { status: 400 });
      }
      await acknowledgeExpeditionResult(auth.character.id, payload.expeditionId);
    }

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
