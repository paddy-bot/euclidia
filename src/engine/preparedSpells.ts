import { COMMON_INK, isArchivedInscriptionMaterial, loadInscriptionMaterials, materialConsumption, materialDiagnostics } from "./inscriptionMaterials";
import { activateMagic, advanceCampaign, LOCAL_WITCH_ID, newCampaignClock, type ActiveMagic, type CampaignClock, type TimeSpan } from "./campaignTime";
import type { ContinuationPlan, ResolvedManifestation } from "./manifestationState";
import type { parsePreparedGrant } from "./grimoireTransfer";
import { DISPLACEMENT_FEET } from "./elementalLaws";
import type { Inscription } from "./inscription";
import { durations, evaluate } from "./evaluation";
import { fmtInk, spellInk } from "./ink";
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
type CastRecord = ActiveSpell & { inkCost: number; timestamp: number; material?: ActiveMagic["material"] };

interface PreparedLibrary {
  version: 1;
  spells: PreparedSpell[];
  savedDrafts: string[];
  redeemedGrants?: string[];
  displacementFeetPerRune?: number;
  inkSpent?: number;
  materialSpent?: Record<string, number>;
  materialOwned?: Record<string, number>;
  activeSpells?: ActiveSpell[];
  campaignClock?: CampaignClock;
  activeMagic?: ActiveMagic[];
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
  const settings = loadGameSettings(storage);
  const runes = loadRunes(storage);
  const costs = spell.inscription.parts.map(({ sigil }) => {
    const recognition = recognizeRunes(sigil.strokes, runes);
    return evaluate(recognition, sigil.strokes, 0, sigil.diameter, settings.feetPerUnit).ink;
  });
  return spellInk(spell.inscription, costs, settings);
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

export function loadActiveMagic(storage: Store) {
  const library = readLibrary(storage);
  return { clock: library.campaignClock ?? newCampaignClock(), instances: library.activeMagic ?? [] };
}

export function setCampaignPaused(storage: Store, paused: boolean) {
  const library = readLibrary(storage);
  const clock = library.campaignClock ?? newCampaignClock();
  storage.setItem(key, JSON.stringify({ ...library, campaignClock: { ...clock, paused } }));
}

export function advanceCampaignTime(storage: Store, interval: TimeSpan) {
  const library = readLibrary(storage);
  const next = advanceCampaign(library.campaignClock ?? newCampaignClock(), library.activeMagic ?? [], interval);
  storage.setItem(key, JSON.stringify({ ...library, campaignClock: next.clock, activeMagic: next.instances }));
}

export function remainingMaterial(storage: Store, materialId: string, maxInk: number) {
  if (materialId === COMMON_INK) return remainingInk(storage, maxInk);
  const material = loadInscriptionMaterials(storage).find(item => item.id === materialId);
  if (!material) return undefined;
  const library = readLibrary(storage);
  const owned = library.materialOwned?.[materialId] ?? material.quantity;
  return owned === undefined ? undefined : Math.max(0, owned - (library.materialSpent?.[materialId] ?? 0));
}

export function setRemainingMaterial(storage: Store, materialId: string, available: number) {
  if (materialId === COMMON_INK || !Number.isFinite(available) || available < 0) throw new Error("Enter a valid material quantity.");
  const library = readLibrary(storage);
  const owned = available + (library.materialSpent?.[materialId] ?? 0);
  if (!Number.isFinite(owned)) throw new Error("The material quantity is too large.");
  storage.setItem(key, JSON.stringify({
    ...library, materialOwned: { ...library.materialOwned, [materialId]: owned },
  }));
}

type CastTiming = { continuation?: ContinuationPlan; materialId?: string; castingSeconds: number; witch: string; plannedState: ResolvedManifestation[] };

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

export function consumePreparedSpell(storage: Store, id: string, maxInk = DEFAULT_GAME_SETTINGS.maxInk, timing?: CastTiming): PreparedSpell {
  const library = readLibrary(storage);
  const spell = library.spells.find(entry => entry.id === id);
  if (!spell) throw new Error("This prepared spell is no longer available.");
  const issue = complexityIssue(spell.inscription, playerCastingLimits(loadGameSettings(storage).playerConnectionStageLimit));
  if (issue) throw new Error(issue);
  recordCast(storage, library, spell, maxInk, library.spells.filter(entry => entry.id !== id), timing);
  return spell;
}

export function castInstantSpell(storage: Store, spell: PreparedSpell, maxInk: number, instantSigils: number, stages: number, timing?: CastTiming) {
  const issue = complexityIssue(spell.inscription, castingLimits("player", "instant", instantSigils, stages));
  if (issue) throw new Error(issue);
  if (!spell.inscription.parts.length || spell.inscription.parts.some(({ sigil }) => !sigil.strokes.length)) {
    throw new Error("Complete each sigil before casting.");
  }
  const library = readLibrary(storage);
  recordCast(storage, library, spell, maxInk, library.spells, timing);
}

function recordCast(storage: Store, library: PreparedLibrary, spell: PreparedSpell, maxInk: number, spells: PreparedSpell[], timing?: CastTiming) {
  const materialId = timing?.materialId ?? spell.inscription.materialId ?? COMMON_INK;
  const material = loadInscriptionMaterials(storage).find(item => item.id === materialId);
  if (!material || isArchivedInscriptionMaterial(material) || !material.active || material.gmOnly) throw new Error("Select an available inscription material.");
  const baseCost = preparedSpellInk(storage, spell);
  const { total: cost } = materialConsumption(baseCost, material);
  if (!Number.isFinite(cost) || cost < 0) throw new Error("The material consumption rate is invalid.");
  const available = remainingMaterial(storage, materialId, maxInk);
  if (cost > 0 && materialId !== COMMON_INK && available === undefined) {
    throw new Error("The material's available quantity must be configured before casting.");
  }
  const runes = loadRunes(storage);
  const sigils = spell.inscription.parts.map(({ id, sigil }) => {
    const recognition = recognizeRunes(sigil.strokes, runes);
    return { id, modifiers: evaluate(recognition, sigil.strokes, 0, sigil.diameter, 5).saturation.modifiers,
      greatRunes: recognition.matches.map(match => match.rune).filter(rune => rune.tier === "Great") };
  });
  const issues = materialDiagnostics(material, sigils, baseCost, materialId === COMMON_INK ? undefined : available);
  const blocking = issues.find(issue => issue.severity === "blocking");
  if (blocking) throw new Error(blocking.message);
  if (issues.length) throw new Error(`Casting beyond stable capacity requires GM adjudication. ${issues[0].message}`);
  const inkSpent = (library.inkSpent ?? 0) + (materialId === COMMON_INK ? (cost * 100) : 0);
  if (materialId === COMMON_INK && cost > 0 && inkSpent > maxInk * 100 + 1e-7) {
    throw new Error(`Not enough ink to cast ${spell.name}. This spell costs ${fmtInk(cost)} ink.`);
  }
  const materialSpent = { ...library.materialSpent };
  if (materialId !== COMMON_INK && cost > 0) materialSpent[materialId] = (materialSpent[materialId] ?? 0) + cost;
  const materialSnapshot = { id: material.id, name: material.name, unit: material.unit, reliability: material.reliability };
  const duration = durations[spell.inscription.time];
  const clock = library.campaignClock ?? newCampaignClock();
  const instance = activateMagic({
    spellId: spell.id, name: spell.name, witch: timing?.witch ?? "", witchId: LOCAL_WITCH_ID,
    inscription: { ...spell.inscription, materialId }, continuation: timing?.continuation, plannedState: timing?.plannedState ?? [], inkSpent: cost, material: materialSnapshot,
  }, clock, timing?.castingSeconds ?? 0);
  const record = { id: spell.id, name: spell.name, duration, inkCost: cost, material: materialSnapshot, timestamp: Date.now() };
  storage.setItem(key, JSON.stringify({
    ...library, inkSpent, materialSpent, campaignClock: clock, activeMagic: [...(library.activeMagic ?? []), instance],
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
