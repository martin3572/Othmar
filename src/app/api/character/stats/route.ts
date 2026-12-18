import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { getApiCharacter } from "@/app/api/expeditions/route-auth";
import { isCharacterStatKey } from "@/lib/progression";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const auth = await getApiCharacter();
  if (!auth.ok) return auth.response;

  let body: { stat?: unknown };
  try {
    body = (await request.json()) as { stat?: unknown };
  } catch {
    return NextResponse.json({ error: "invalid JSON body" }, { status: 400 });
  }
  if (!isCharacterStatKey(body.stat)) {
    return NextResponse.json({ error: "a valid character stat is required" }, { status: 400 });
  }

  const data: Prisma.CharacterUpdateManyMutationInput = {
    [body.stat]: { increment: 1 },
    unspentStatPoints: { decrement: 1 },
  };
  const update = await prisma.character.updateMany({
    where: { id: auth.character.id, unspentStatPoints: { gt: 0 } },
    data,
  });
  if (update.count !== 1) {
    return NextResponse.json({ error: "no unspent stat points are available" }, { status: 409 });
  }

  const character = await prisma.character.findUniqueOrThrow({
    where: { id: auth.character.id },
    select: {
      strength: true,
      agility: true,
      intelligence: true,
      endurance: true,
      luck: true,
      unspentStatPoints: true,
    },
  });
  return NextResponse.json(
    { character },
    { headers: { "Cache-Control": "no-store" } },
  );
}
