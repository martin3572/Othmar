import type { EnemyCreature } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { type EnemyCreatureDTO, type EnemyCreatureInput, validateEnemyInput } from "@/lib/enemy-contracts";
import { isWorldLocationId } from "@/lib/world-locations";

function toDTO(enemy: EnemyCreature): EnemyCreatureDTO {
  if (!isWorldLocationId(enemy.locationId)) {
    throw new Error(`Enemy ${enemy.id} has an invalid location.`);
  }
  return {
    id: enemy.id,
    slug: enemy.slug,
    name: enemy.name,
    description: enemy.description,
    locationId: enemy.locationId,
    kind: enemy.kind === "humanoid" ? "humanoid" : "beast",
    minLevel: enemy.minLevel,
    maxLevel: enemy.maxLevel,
    hp: enemy.hp,
    damageMin: enemy.damageMin,
    damageMax: enemy.damageMax,
    armor: enemy.armor,
    critChance: enemy.critChance,
    evadeChance: enemy.evadeChance,
    imagePath: enemy.imagePath,
    weaponImagePath: enemy.weaponImagePath,
    isActive: enemy.isActive,
    createdAt: enemy.createdAt.toISOString(),
    updatedAt: enemy.updatedAt.toISOString(),
  };
}

export async function getAdminEnemies(): Promise<EnemyCreatureDTO[]> {
  const enemies = await prisma.enemyCreature.findMany({ orderBy: [{ locationId: "asc" }, { name: "asc" }] });
  return enemies.map(toDTO);
}

export async function saveEnemy(
  input: EnemyCreatureInput,
  actorId: string,
  id?: string,
): Promise<EnemyCreatureDTO> {
  const errors = validateEnemyInput(input);
  if (errors.length) throw new Error(errors.join(" | "));

  const before = id ? await prisma.enemyCreature.findUnique({ where: { id } }) : null;
  if (id && !before) throw new Error("Enemy creature not found.");
  const data = {
    slug: input.slug.trim(),
    name: input.name.trim(),
    description: input.description.trim(),
    locationId: input.locationId,
    kind: input.kind,
    minLevel: input.minLevel,
    maxLevel: input.maxLevel,
    hp: input.hp,
    damageMin: input.damageMin,
    damageMax: input.damageMax,
    armor: input.armor,
    critChance: input.critChance,
    evadeChance: input.evadeChance,
    imagePath: input.imagePath,
    weaponImagePath: input.weaponImagePath,
    isActive: input.isActive,
  };

  const saved = await prisma.$transaction(async (tx) => {
    const enemy = id
      ? await tx.enemyCreature.update({ where: { id }, data })
      : await tx.enemyCreature.create({ data });
    await tx.auditLog.create({
      data: {
        tableName: "EnemyCreature",
        recordId: enemy.id,
        action: before ? "UPDATE" : "INSERT",
        actorId,
        beforeJson: before ? JSON.stringify(before) : null,
        afterJson: JSON.stringify(enemy),
      },
    });
    return enemy;
  });

  return toDTO(saved);
}
