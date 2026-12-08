type InventoryItem = { id: string; name: string; quantity: number };
export type Character = { name: string; health: number; maxHealth: number; inventory: InventoryItem[]; notes?: string; portrait?: string };
export const characterKey = "euclidia.character.v1";
const startingHealth = 24;

export function loadCharacter(): Character {
  try {
    const saved = JSON.parse(localStorage.getItem(characterKey) ?? "null");
    if (saved && typeof saved.name === "string" && Number.isSafeInteger(saved.health) &&
        Number.isSafeInteger(saved.maxHealth) && Array.isArray(saved.inventory)) return saved;
  } catch {
    // An unavailable sheet can still be opened with the starting values.
  }
  return { name: "", health: startingHealth, maxHealth: startingHealth, inventory: [] };
}
