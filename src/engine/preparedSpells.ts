import type { parsePreparedGrant } from "./grimoireTransfer";
import { DISPLACEMENT_FEET } from "./elementalLaws";
import type { Inscription } from "./inscription";
import { durations, evaluate } from "./evaluation";
import { spellInk } from "./ink";
import { recognizeRunes } from "./recognition";
import { loadRunes } from "./runes";
import { DEFAULT_GAME_SETTINGS, loadGameSettings } from "../settings/game";
import { castingLimits, complexityIssue, playerCastingLimits } from "./castingPolicy";

const key = "euclidia.preparedSpells.v1";

export interface PreparedSpell {
  id: string;
  name: string;
  notes?: string;
  copyOf?: string;
  inscription: Inscription;
  manifestations: string[];
  strokeColors: Record<string, Record<number, string>>;
  inkCost?: number;
  createdAt?: number;
  grantId?: string;
}

export type ActiveSpell = { id: string; name: string; duration: string };
type CastRecord = ActiveSpell & { inkCost: number; timestamp: number };

interface PreparedLibrary {
  version: 1;
  spells: PreparedSpell[];
  savedDrafts: string[];
  redeemedGrants?: string[];
  displacementFeetPerRune?: number;
  inkSpent?: number;
  activeSpells?: ActiveSpell[];
  castHistory?: CastRecord[];
}

type Store = Pick<Storage, "getItem" | "setItem">;

function readLibrary(storage: Store): PreparedLibrary {
  const raw = storage.getItem(key);
  if (raw === null) return { version: 1, spells: [], savedDrafts: [] };
  const library = JSON.parse(raw) as PreparedLibrary;
  if (library?.version !== 1 || !Array.isArray(library.spells) || !Array.isArray(library.savedDrafts)) {
    throw new Error("The prepared spell library could not be read.");
  }
  const priorDistance = library.displacementFeetPerRune ?? 10;
  if (priorDistance === DISPLACEMENT_FEET) return library;
  return {
    ...library,
    displacementFeetPerRune: DISPLACEMENT_FEET,
    spells: library.spells.map(spell => ({
      ...spell,
      manifestations: spell.manifestations.map(text => text.replace(
        /(^| ? )(Origin|Travel) ([\d,]+) ft( away)?(?= ? |$)/g,
        (_, prefix, label, distance, suffix) =>
          `${prefix}${label} ${(Number(distance.replaceAll(",", "")) * DISPLACEMENT_FEET / priorDistance).toLocaleString("en-US")} ft${suffix ?? ""}`,
      )),
    })),
  };
}

export function loadPreparedSpells(storage: Store): PreparedSpell[] {
  return readLibrary(storage).spells;
}

export function wasDraftPrepared(storage: Store, draftId: string): boolean {
  return readLibrary(storage).savedDrafts.includes(draftId);
}

export function prepareSpell(storage: Store, draftId: string, spell: PreparedSpell) {
  if (!spell.name.trim() || !spell.inscription.parts.length) throw new Error("Name and assemble a spell first.");
  const issue = complexityIssue(spell.inscription, playerCastingLimits(loadGameSettings(storage).playerConnectionStageLimit));
  if (issue) throw new Error(issue);
  const library = readLibrary(storage);
  if (library.savedDrafts.includes(draftId)) throw new Error("This drawing was already saved as a prepared spell.");
  if (library.spells.some(entry => entry.id === spell.id)) throw new Error("This prepared spell already exists.");

  storage.setItem(key, JSON.stringify({
    ...library,
    displacementFeetPerRune: DISPLACEMENT_FEET,
    spells: [...library.spells, { ...spell, createdAt: Date.now() }],
    savedDrafts: [...library.savedDrafts, draftId],
  }));
}

export function redeemPreparedGrant(storage: Store, grant: ReturnType<typeof parsePreparedGrant>, stages?: number) {
  const library = readLibrary(storage);
  if (library.redeemedGrants?.includes(grant.id)) return 0;
  const issue = complexityIssue(grant.spell.inscription, playerCastingLimits(stages));
  if (issue) throw new Error(issue);
  if (!grant.spell.inscription.parts.length || grant.spell.inscription.parts.some(part => !part.sigil.strokes.length)) {
    throw new Error("The issued inscription contains an empty sigil.");
  }
  const runes = loadRunes(storage);
  const strokeColors = Object.fromEntries(grant.spell.inscription.parts.map(({ id, sigil }) =>
    [id, recognizeRunes(sigil.strokes, runes).strokeColors]));
  const copies: PreparedSpell[] = Array.from({ length: grant.quantity }, (_, index) => ({
    id: `grant:${grant.id}:${index}`, copyOf: `grant:${grant.id}`, grantId: grant.id,
    name: grant.spell.name, inscription: grant.spell.inscription, notes: grant.spell.notes,
    manifestations: grant.spell.description ? [grant.spell.description] : [], strokeColors, createdAt: Date.now(),
  }));
  const existing = new Set(library.spells.map(spell => spell.id));
  if (copies.some(copy => existing.has(copy.id))) throw new Error("A prepared copy conflicts with this file.");
  storage.setItem(key, JSON.stringify({
    ...library, displacementFeetPerRune: DISPLACEMENT_FEET, spells: [...library.spells, ...copies],
    redeemedGrants: [...(library.redeemedGrants ?? []), grant.id],
  }));
  return copies.length;
}

const stackId = (spell: PreparedSpell) => spell.copyOf ?? spell.id;

export function groupPreparedSpells(spells: PreparedSpell[]) {
  const stacks = new Map<string, { id: string; spell: PreparedSpell; quantity: number }>();
  for (const spell of spells) {
    const id = stackId(spell);
    const stack = stacks.get(id);
    if (stack) stack.quantity++;
    else stacks.set(id, { id, spell, quantity: 1 });
  }
  return [...stacks.values()];
}

export function changePreparedQuantity(storage: Store, id: string, change: 1 | -1, allowed: boolean) {
  if (!allowed) throw new Error("Spell duplication is disabled.");
  const library = readLibrary(storage);
  const copies = library.spells.filter(spell => stackId(spell) === id);
  if (!copies.length) throw new Error("This prepared spell is no longer available.");
  if (change === 1) {
    if (copies[0].grantId) throw new Error("GM-issued copies cannot be duplicated.");
    const issue = complexityIssue(copies[0].inscription, playerCastingLimits(loadGameSettings(storage).playerConnectionStageLimit));
    if (issue) throw new Error(issue);
  }
  if (change === -1 && copies.length === 1) return;
  const spells = change === 1
    ? [...library.spells, { ...copies[0], id: crypto.randomUUID(), copyOf: id, createdAt: Date.now() }]
    : library.spells.filter(spell => spell.id !== copies[copies.length - 1].id);
  storage.setItem(key, JSON.stringify({ ...library, spells }));
}

export function preparedSpellInk(storage: Store, spell: PreparedSpell): number {
  if (spell.grantId) return 0;
  if (typeof spell.inkCost === "number" && Number.isFinite(spell.inkCost) && spell.inkCost > 0) {
    return Math.round(spell.inkCost * 100) / 100;
  }
  const runes = loadRunes(storage);
  const costs = spell.inscription.parts.map(({ sigil }) => {
    const recognition = recognizeRunes(sigil.strokes, runes);
    return evaluate(recognition, sigil.strokes, 0, sigil.diameter, DEFAULT_GAME_SETTINGS.feetPerUnit).ink;
  });
  return Math.round(spellInk(spell.inscription, costs) * 100) / 100;
}

export function remainingInk(storage: Store, maxInk: number): number {
  return Math.max(0, maxInk - (readLibrary(storage).inkSpent ?? 0) / 100);
}

export function refillInk(storage: Store) {
  const library = readLibrary(storage);
  storage.setItem(key, JSON.stringify({ ...library, inkSpent: 0 }));
}

export function loadActiveSpells(storage: Store): ActiveSpell[] {
  return readLibrary(storage).activeSpells ?? [];
}

export function loadCastHistory(storage: Store): CastRecord[] {
  return readLibrary(storage).castHistory ?? [];
}

export function addActiveSpell(storage: Store, name: string, duration: string) {
  if (!name.trim()) throw new Error("Enter a spell name.");
  const library = readLibrary(storage);
  const spell = { id: crypto.randomUUID(), name: name.trim(), duration: duration.trim() };
  storage.setItem(key, JSON.stringify({ ...library, activeSpells: [...(library.activeSpells ?? []), spell] }));
}

export function endActiveSpell(storage: Store, id: string) {
  const library = readLibrary(storage);
  storage.setItem(key, JSON.stringify({ ...library, activeSpells: (library.activeSpells ?? []).filter(spell => spell.id !== id) }));
}

export function consumePreparedSpell(storage: Store, id: string, maxInk = DEFAULT_GAME_SETTINGS.maxInk): PreparedSpell {
  const library = readLibrary(storage);
  const spell = library.spells.find(entry => entry.id === id);
  if (!spell) throw new Error("This prepared spell is no longer available.");
  const issue = complexityIssue(spell.inscription, playerCastingLimits(loadGameSettings(storage).playerConnectionStageLimit));
  if (issue) throw new Error(issue);
  recordCast(storage, library, spell, maxInk, library.spells.filter(entry => entry.id !== id));
  return spell;
}

export function castInstantSpell(storage: Store, spell: PreparedSpell, maxInk: number, instantSigils: number, stages: number) {
  const issue = complexityIssue(spell.inscription, castingLimits("player", "instant", instantSigils, stages));
  if (issue) throw new Error(issue);
  if (!spell.inscription.parts.length || spell.inscription.parts.some(({ sigil }) => !sigil.strokes.length)) {
    throw new Error("Complete each sigil before casting.");
  }
  const library = readLibrary(storage);
  recordCast(storage, library, spell, maxInk, library.spells);
}

function recordCast(storage: Store, library: PreparedLibrary, spell: PreparedSpell, maxInk: number, spells: PreparedSpell[]) {
  const cost = Math.round(preparedSpellInk(storage, spell) * 100);
  const inkSpent = (library.inkSpent ?? 0) + cost;
  if (inkSpent > maxInk * 100) throw new Error(`Not enough ink to cast ${spell.name}. This spell costs ${cost / 100} ink.`);
  const duration = durations[spell.inscription.time];
  const activeSpells = spell.inscription.time > 0 && duration
    ? [...(library.activeSpells ?? []), { id: spell.id, name: spell.name, duration }]
    : library.activeSpells;
  const record = { id: spell.id, name: spell.name, duration, inkCost: cost / 100, timestamp: Date.now() };
  storage.setItem(key, JSON.stringify({
    ...library, inkSpent, activeSpells,
    spells,
    castHistory: [record, ...(library.castHistory ?? [])].slice(0, 50),
  }));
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
