import { NextResponse } from "next/server";
import { restoreRustyAnvilStock, ShopError } from "@/lib/shop";
import { getApiCharacter } from "../../expeditions/route-auth";

export const runtime = "nodejs";

function shopErrorResponse(error: unknown): NextResponse {
  if (!(error instanceof ShopError)) throw error;
  return NextResponse.json(
    { error: error.message, code: error.code },
    { status: error.status },
  );
}

export async function POST() {
  const auth = await getApiCharacter();
  if (!auth.ok) return auth.response;

  try {
    const result = await restoreRustyAnvilStock(auth.character.id);
    return NextResponse.json({
      data: result.data,
      message: `The Rusty Anvil has been restocked for ${result.cost} Ash Seal${result.cost === 1 ? "" : "s"}.`,
    });
  } catch (error) {
    return shopErrorResponse(error);
  }
}
