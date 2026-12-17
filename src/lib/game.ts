import { prisma } from "@/lib/prisma";

export async function getCharacterOverview(characterId: string) {
  const [character, unlockedChapters, chapterCount] = await Promise.all([
    prisma.character.findUniqueOrThrow({ where: { id: characterId } }),
    prisma.characterLore.findMany({
      where: { characterId },
      include: { chapter: true },
      orderBy: { chapter: { number: "asc" } },
    }),
    prisma.storyChapter.count(),
  ]);

  return {
    character,
    unlockedChapters,
    chapterCount,
  };
}

export async function getChronicle(characterId: string) {
  const chapters = await prisma.storyChapter.findMany({
    orderBy: { number: "asc" },
  });

  const unlocked = await prisma.characterLore.findMany({
    where: { characterId },
    select: { chapterId: true, unlockedAt: true },
  });

  const unlockedByChapterId = new Map(unlocked.map((entry) => [entry.chapterId, entry.unlockedAt]));

  return chapters.map((chapter) => ({
    ...chapter,
    isUnlocked: unlockedByChapterId.has(chapter.id),
    unlockedAt: unlockedByChapterId.get(chapter.id) ?? null,
  }));
}
