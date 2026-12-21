import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function fixWeaponImages() {
  console.log("Fixing weapon images...");

  const weapons = await prisma.item.findMany({
    where: { category: "weapon" },
    select: { id: true, type: true, name: true }
  });

  let swordCount = 0;
  let axeCount = 1; // axes start at 1
  let bowCount = 1;
  let staffCount = 1;

  for (const weapon of weapons) {
    let newIconUrl = "";
    if (weapon.type === "sword") {
      newIconUrl = `/assets/weapons/sword${swordCount}.png`;
      swordCount++;
    } else if (weapon.type === "axe") {
      newIconUrl = `/assets/weapons/axe${axeCount}.png`;
      axeCount++;
    } else if (weapon.type === "bow") {
      newIconUrl = `/assets/weapons/bow${bowCount}.png`;
      bowCount++;
    } else if (weapon.type === "staff") {
      newIconUrl = `/assets/weapons/staff${staffCount}.png`;
      staffCount++;
    }

    if (newIconUrl) {
      await prisma.item.update({
        where: { id: weapon.id },
        data: { iconUrl: newIconUrl },
      });
      console.log(`Updated ${weapon.name} to ${newIconUrl}`);
    }
  }

  console.log("All weapons updated successfully.");
}

fixWeaponImages().then(async () => {
  await prisma.$disconnect();
}).catch(async (err) => {
  console.error(err);
  process.exit(1);
});
