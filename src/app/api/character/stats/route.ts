import { NextResponse } from "next/server";
import { getApiCharacter } from "@/app/api/expeditions/route-auth";
import { isCharacterStatKey, MAX_CHARACTER_LEVEL, type CharacterStatKey } from "@/lib/progression";
import { prisma } from "@/lib/prisma";
import { applyAllocationPoint, canAllocatePoint, normalizeAllocation, unspentPoints } from "@/lib/game";

export const runtime = "nodejs";

const ALLOC_FIELDS: Record<CharacterStatKey, string> = {
  strength: "strengthAlloc",
  agility: "agilityAlloc",
  intelligence: "intelligenceAlloc",
  endurance: "enduranceAlloc",
  luck: "luckAlloc",
} as const;

async function readCharacter(characterId: string) {
  return prisma.character.findUniqueOrThrow({
    where: { id: characterId },
    select: {
      id: true,
      level: true,
      strength: true, agility: true, intelligence: true, endurance: true, luck: true,
      strengthAlloc: true, agilityAlloc: true, intelligenceAlloc: true, enduranceAlloc: true, luckAlloc: true,
      unspentStatPoints: true,
    },
  });
}

function allocationFromRow(row: Awaited<ReturnType<typeof readCharacter>>) {
  return normalizeAllocation({
    strength: row.strengthAlloc,
    agility: row.agilityAlloc,
    intelligence: row.intelligenceAlloc,
    endurance: row.enduranceAlloc,
    luck: row.luckAlloc,
  });
}

function dto(row: Awaited<ReturnType<typeof readCharacter>>) {
  const alloc = allocationFromRow(row);
  return {
    level: row.level,
    strength: row.strength, agility: row.agility, intelligence: row.intelligence, endurance: row.endurance, luck: row.luck,
    strengthAlloc: alloc.strength, agilityAlloc: alloc.agility, intelligenceAlloc: alloc.intelligence, enduranceAlloc: alloc.endurance, luckAlloc: alloc.luck,
    unspentStatPoints: unspentPoints(row.level, alloc),
    maxLevel: MAX_CHARACTER_LEVEL,
  };
}

export async function POST(request: Request) {
  const auth = await getApiCharacter();
  if (!auth.ok) return auth.response;

  let body: { stat?: unknown; action?: unknown };
  try { body = (await request.json()) as typeof body; }
  catch { return NextResponse.json({ error: "invalid JSON body" }, { status: 400 }); }

  const character = await readCharacter(auth.character.id);
  if (body.action === "respec") {
    await prisma.character.update({
      where: { id: character.id },
      data: {
        strength: 10, agility: 10, intelligence: 10, endurance: 10, luck: 10,
        strengthAlloc: 0, agilityAlloc: 0, intelligenceAlloc: 0, enduranceAlloc: 0, luckAlloc: 0,
        unspentStatPoints: unspentPoints(character.level, normalizeAllocation({})),
      },
    });
    const updated = await readCharacter(character.id);
    await prisma.auditLog.create({
      data: { tableName: "character_stats", recordId: character.id, action: "RESPEC", beforeJson: JSON.stringify(dto(character)), afterJson: JSON.stringify(dto(updated)) },
    });
    return NextResponse.json({ character: dto(updated) }, { headers: { "Cache-Control": "no-store" } });
  }

  if (!isCharacterStatKey(body.stat)) {
    return NextResponse.json({ error: "a valid character stat is required" }, { status: 400 });
  }

  const alloc = allocationFromRow(character);
  const check = canAllocatePoint(alloc, character.level, body.stat);
  if (!check.ok) return NextResponse.json({ error: check.error }, { status: 409 });

  const next = applyAllocationPoint(alloc, body.stat);
  const updated = await prisma.character.update({
    where: { id: character.id },
    data: {
      [body.stat]: { increment: 1 },
      [ALLOC_FIELDS[body.stat]]: { increment: 1 },
      unspentStatPoints: unspentPoints(character.level, next),
    },
  });
  const refreshed = await readCharacter(updated.id);
  await prisma.auditLog.create({
    data: {
      tableName: "character_stats",
      recordId: character.id,
      action: "ALLOCATE",
      beforeJson: JSON.stringify(dto(character)),
      afterJson: JSON.stringify(dto(refreshed)),
    },
  });
  return NextResponse.json({ character: dto(refreshed) }, { headers: { "Cache-Control": "no-store" } });
}
