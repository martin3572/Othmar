import { NextResponse } from "next/server";
import { getRustyAnvilShopData, ShopError } from "@/lib/shop";
import { getApiCharacter } from "../expeditions/route-auth";

export const runtime = "nodejs";

function shopErrorResponse(error: unknown): NextResponse {
  if (!(error instanceof ShopError)) throw error;
  return NextResponse.json(
    { error: error.message, code: error.code },
    { status: error.status },
  );
}

export async function GET() {
  const auth = await getApiCharacter();
  if (!auth.ok) return auth.response;

  try {
    const data = await getRustyAnvilShopData(auth.character.id);
    return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return shopErrorResponse(error);
  }
}
