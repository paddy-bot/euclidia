import type { Inscription } from "./inscription";

const key = "witchcraft.preparedSpells.v1";

export interface PreparedSpell {
  id: string;
  name: string;
  inscription: Inscription;
  manifestations: string[];
  strokeColors: Record<string, Record<number, string>>;
}

interface PreparedLibrary {
  version: 1;
  spells: PreparedSpell[];
  savedDrafts: string[];
}

type Store = Pick<Storage, "getItem" | "setItem">;

function readLibrary(storage: Store): PreparedLibrary {
  const raw = storage.getItem(key);
  if (raw === null) return { version: 1, spells: [], savedDrafts: [] };
  const library = JSON.parse(raw) as PreparedLibrary;
  if (library?.version !== 1 || !Array.isArray(library.spells) || !Array.isArray(library.savedDrafts)) {
    throw new Error("The prepared spell library could not be read.");
  }
  return library;
}

export function loadPreparedSpells(storage: Store): PreparedSpell[] {
  return readLibrary(storage).spells;
}

export function wasDraftPrepared(storage: Store, draftId: string): boolean {
  return readLibrary(storage).savedDrafts.includes(draftId);
}

export function prepareSpell(storage: Store, draftId: string, spell: PreparedSpell) {
  if (!spell.name.trim() || !spell.inscription.parts.length) throw new Error("Name and assemble a spell first.");
  const library = readLibrary(storage);
  if (library.savedDrafts.includes(draftId)) throw new Error("This drawing was already saved as a prepared spell.");
  if (library.spells.some(entry => entry.id === spell.id)) throw new Error("This prepared spell already exists.");

  storage.setItem(key, JSON.stringify({
    version: library.version,
    spells: [...library.spells, spell],
    savedDrafts: [...library.savedDrafts, draftId],
  }));
}

export function consumePreparedSpell(storage: Store, id: string): PreparedSpell {
  const library = readLibrary(storage);
  const spell = library.spells.find(entry => entry.id === id);
  if (!spell) throw new Error("This prepared spell is no longer available.");
  storage.setItem(key, JSON.stringify({ ...library, spells: library.spells.filter(entry => entry.id !== id) }));
  return spell;
}

export async function withPreparedSpellLock<T>(write: () => T): Promise<T> {
  if (typeof navigator !== "undefined" && navigator.locks) {
    return navigator.locks.request(key, { ifAvailable: true }, lock => {
      if (!lock) throw new Error("Another tab is changing the Grimoire. Try again.");
      return write();
    });
  }
  return write();
}
