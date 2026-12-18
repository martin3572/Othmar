import { requireCharacter } from "@/lib/auth";
import { getInventory } from "@/lib/inventory";
import { InventoryScreen } from "@/components/game/InventoryScreen";
import { GamePageFrame } from "@/components/game/GamePageFrame";

export default async function InventoryPage() {
  const { character } = await requireCharacter();
  const data = await getInventory(character.id);

  return (
    <GamePageFrame>
      <InventoryScreen
        initialCharacter={data.character}
        initialEquipment={data.equipment}
        initialInventory={data.inventory}
      />
    </GamePageFrame>
  );
}
