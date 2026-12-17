import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const chapters = [
  {
    number: 1,
    title: "The Silent Warning",
    summary:
      "At the edge of the conflict, ordinary contracts turn into traces. Someone has been systematically stealing ancient magical anchors and seals from the ruins.",
    isUnlockedByDefault: true,
  },
  {
    number: 2,
    title: "Foreign Traces",
    summary:
      "The rivalry no longer looks like a simple clash between two races. Signs of a third, hidden force - or a manipulator behind them - begin to surface.",
    isUnlockedByDefault: false,
  },
  {
    number: 3,
    title: "Echoes of the Past",
    summary:
      "Old fragments and contradictory records emerge. The ancient rupture and the roots of the conflict have been obscured or deliberately distorted.",
    isUnlockedByDefault: false,
  },
  {
    number: 4,
    title: "Awakening the Depths",
    summary:
      "The threat escalates, the depths grow harder, and the fight turns to key relics. A power capable of breaching the world's borders - or reviving an old danger - takes shape.",
    isUnlockedByDefault: false,
  },
  {
    number: 5,
    title: "The Price of Power",
    summary:
      "The central mystery reaches its climax. The consequences of earlier choices collide, revealing why the past was erased and what its return demands.",
    isUnlockedByDefault: false,
  },
];

async function main() {
  for (const chapter of chapters) {
    await prisma.storyChapter.upsert({
      where: { number: chapter.number },
      update: chapter,
      create: chapter,
    });
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
