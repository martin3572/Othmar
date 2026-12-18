import { NextResponse } from "next/server";
import type { Character } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { ExpeditionError } from "@/lib/expeditions";

type ApiCharacterResult =
  | { ok: true; character: Character }
  | { ok: false; response: NextResponse };

export async function getApiCharacter(): Promise<ApiCharacterResult> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      ok: false,
      response: NextResponse.json({ error: "authentication required" }, { status: 401 }),
    };
  }
  if (!user.character) {
    return {
      ok: false,
      response: NextResponse.json({ error: "character required" }, { status: 409 }),
    };
  }
  return { ok: true, character: user.character };
}

export function expeditionErrorResponse(error: unknown): NextResponse {
  if (!(error instanceof ExpeditionError)) throw error;
  return NextResponse.json(
    { error: error.message, code: error.code },
    { status: error.status },
  );
}
