import { previousLibraryFormat } from "../settings/storageMigration";
import { inscriptionKey, type Inscription } from "./inscription";
import { parseLibrary, validateInscription } from "./libraryTransfer";
import { complexityIssue, playerCastingLimits } from "./castingPolicy";
import type { PreparedSpell } from "./preparedSpells";

export type GrimoireReference = {
  id: string;
  name: string;
  inscription: Inscription;
  notes?: string;
  description: string;
};

export const GRIMOIRE_REFERENCE_KEY = "euclidia.grimoireReferences.v1";
const format = "euclidia-grimoire-spells";

export function exportGrimoireSpells(prepared: PreparedSpell[], references: GrimoireReference[]) {
  const spells = new Map(references.map(spell => [spell.id, spell]));
  for (const spell of prepared) {
    const id = spell.copyOf ?? spell.id;
    spells.set(id, { id, name: spell.name, inscription: spell.inscription, notes: spell.notes,
      description: spell.manifestations.join("\n") });
  }
  return { format, schemaVersion: 1, coordinateSystem: "polar", spells: [...spells.values()] };
}

export function parseGrimoireSpells(json: string): GrimoireReference[] {
  const data = JSON.parse(json);
  if (data?.format !== format && data?.format !== previousLibraryFormat("grimoire-spells")) {
    const borrowed = parseLibrary(json).spells?.flatMap(spell => spell.inscription ?
      [{ id: spell.id, name: spell.name, description: spell.description, inscription: spell.inscription }] : []) ?? [];
    if (!borrowed.length) throw new Error("Choose a spell library with casting circles.");
    return borrowed;
  }
  if (data.schemaVersion !== 1 || data.coordinateSystem !== "polar" || !Array.isArray(data.spells)) {
    throw new Error("Unsupported Grimoire spell file.");
  }
  return data.spells.map((spell: GrimoireReference, index: number) => {
    if (!spell || typeof spell.id !== "string" || !spell.id.trim() || typeof spell.name !== "string" || !spell.name.trim() ||
      typeof spell.description !== "string" || (spell.notes !== undefined && typeof spell.notes !== "string")) {
      throw new Error(`Invalid spell record at entry ${index + 1}.`);
    }
    return { id: spell.id, name: spell.name, description: spell.description,
      ...(spell.notes === undefined ? {} : { notes: spell.notes }),
      inscription: validateInscription(spell.inscription, `spells[${index}].inscription`) };
  });
}

export function mergeGrimoireReferences(storage: Pick<Storage, "getItem" | "setItem">, incoming: GrimoireReference[]) {
  const existing = JSON.parse(storage.getItem(GRIMOIRE_REFERENCE_KEY) ?? "[]") as GrimoireReference[];
  const byId = new Map(existing.map(spell => [spell.id, spell]));
  const incomingIds = new Set<string>();
  let added = 0;
  for (const spell of incoming) {
    if (incomingIds.has(spell.id)) throw new Error(`Duplicate spell identifier in the file: ${spell.name}.`);
    incomingIds.add(spell.id);
    const prior = byId.get(spell.id);
    if (prior) {
      if (prior.name !== spell.name || prior.description !== spell.description || (prior.notes ?? "") !== (spell.notes ?? "") ||
        inscriptionKey(prior.inscription) !== inscriptionKey(spell.inscription)) {
        throw new Error(`The file conflicts with the saved reference for ${prior.name}.`);
      }
      continue;
    }
    byId.set(spell.id, spell);
    added++;
  }
  if (added) storage.setItem(GRIMOIRE_REFERENCE_KEY, JSON.stringify([...byId.values()]));
  return added;
}

const grantFormat = "euclidia-prepared-grant";
export const MAX_PREPARED_GRANT_QUANTITY = 100;

function validQuantity(quantity: unknown): quantity is number {
  return typeof quantity === "number" && Number.isInteger(quantity) && quantity >= 1 && quantity <= MAX_PREPARED_GRANT_QUANTITY;
}

export function issuePreparedGrant(spell: GrimoireReference, quantity: number) {
  if (!validQuantity(quantity)) throw new Error(`Enter a quantity between 1 and ${MAX_PREPARED_GRANT_QUANTITY}.`);
  const inscription = validateInscription(spell.inscription, "spell.inscription");
  const issue = complexityIssue(inscription, playerCastingLimits());
  if (issue) throw new Error(issue);
  return {
    format: grantFormat, schemaVersion: 1, coordinateSystem: "polar",
    id: crypto.randomUUID(), quantity, spell: { ...spell, inscription },
  };
}

export function parsePreparedGrant(json: string) {
  const data = JSON.parse(json);
  if (data?.format !== grantFormat) {
    throw new Error("Choose a prepared-copy file issued from the GM Spell Registry.");
  }
  if (data.schemaVersion !== 1 || data.coordinateSystem !== "polar" ||
    typeof data.id !== "string" || !/^[0-9a-f-]{36}$/i.test(data.id) || !validQuantity(data.quantity)) {
    throw new Error("Invalid or unsupported prepared-copy file.");
  }
  const [spell] = parseGrimoireSpells(JSON.stringify({ format, schemaVersion: 1, coordinateSystem: "polar", spells: [data.spell] }));
  return { id: data.id as string, quantity: data.quantity, spell };
}
