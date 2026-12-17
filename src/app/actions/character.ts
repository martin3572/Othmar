"use server";

import { redirect } from "next/navigation";
import { readAppearance, validateAppearance } from "@/lib/appearance";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getRace, isRaceKey } from "@/lib/races";
import { validateCharacterName } from "@/lib/validators";

export type CreateCharacterActionState = {
  error: string | null;
};

export async function createCharacterAction(
  _previous: CreateCharacterActionState,
  formData: FormData,
): Promise<CreateCharacterActionState> {
  const user = await requireUser();
  if (user.character) redirect("/game");

  const name = String(formData.get("name") ?? "").trim();
  const race = String(formData.get("race") ?? "");

  const nameError = validateCharacterName(name);
  if (nameError) return { error: nameError };
  if (!isRaceKey(race)) return { error: "Select a valid race." };

  const appearanceError = validateAppearance(formData, race);
  if (appearanceError) return { error: appearanceError };

  const nameTaken = await prisma.character.findUnique({ where: { name } });
  if (nameTaken) return { error: "Character name is already taken." };

  const appearance = readAppearance(formData, race);
  const character = await prisma.character.create({
    data: {
      name,
      race: getRace(race).key,
      ...appearance,
      userId: user.id,
    },
  });

  const defaultChapters = await prisma.storyChapter.findMany({
    where: { isUnlockedByDefault: true },
  });

  if (defaultChapters.length > 0) {
    await prisma.characterLore.createMany({
      data: defaultChapters.map((chapter) => ({
        characterId: character.id,
        chapterId: chapter.id,
      })),
    });
  }

  redirect("/game");
}
