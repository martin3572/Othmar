import { NextResponse } from "next/server";
import { buyRustyAnvilItem, ShopError } from "@/lib/shop";
import { getApiCharacter } from "../../expeditions/route-auth";

export const runtime = "nodejs";

function shopErrorResponse(error: unknown): NextResponse {
  if (!(error instanceof ShopError)) throw error;
  return NextResponse.json(
    { error: error.message, code: error.code },
    { status: error.status },
  );
}

export async function POST(request: Request) {
  const auth = await getApiCharacter();
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON body" }, { status: 400 });
  }
  if (body === null || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "request body must be an object" }, { status: 400 });
  }

  const slot = (body as Record<string, unknown>).slot;
  if (typeof slot !== "number" || !Number.isInteger(slot)) {
    return NextResponse.json({ error: "slot must be an integer" }, { status: 400 });
  }

  try {
    const result = await buyRustyAnvilItem(auth.character.id, slot);
    return NextResponse.json({
      data: result.data,
      message: `Purchased ${result.itemName} for ${result.priceMinor.toLocaleString()} Coins.`,
    });
  } catch (error) {
    return shopErrorResponse(error);
  }
}
