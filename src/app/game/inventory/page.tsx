import { requireCharacter } from "@/lib/auth";
import { getInventory } from "@/lib/inventory";
import { InventoryScreen } from "@/components/game/InventoryScreen";

export default async function InventoryPage() {
  const { character } = await requireCharacter();
  const data = await getInventory(character.id);

  return (
    <InventoryScreen
      initialCharacter={data.character}
      initialEquipment={data.equipment}
      initialInventory={data.inventory}
    />
  );
}
