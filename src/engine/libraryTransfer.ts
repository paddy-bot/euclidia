import { previousLibraryFormat } from "../settings/storageMigration";
import { connectionStage, inscriptionKey, MAX_CIRCLE_SIGILS, MAX_CONNECTION_STAGE, type Inscription } from "./inscription";
import { inferRuneCategory, GREAT_RUNE_CLASSES, migrateRuneIdentity, RUNE_CATEGORIES, RUNE_TIERS, ORIENTATION_MODES, RUNE_STORAGE_KEY, type Rune, type Stroke } from "./runes";
import { SPELL_REGISTRY_KEY, type RegisteredSpell, type Rule } from "./spellRecognition";
import { findRuneGeometryConflict, recognizeRunes } from "./recognition";
import { ELEMENT_IDS, MAGICAL_FAMILIES } from "./elementalLaws";
import { temporalModes, type TemporalMode } from "./temporal";
import { apertureModes, type ApertureConservation } from "./aperture";
import { bookBlockTypes, bookIllustrations, bookEmblems, bookReferences, illustratedMagicBook, introductoryBook, legacyIntroductoryBook, spatialTextbook, temporalTextbook, vitalityTextbook, type BookBlock, type BookChapter, type Spellbook } from "./spellbookContent";
import { fundamentalChapters } from "./fundamentalTextbook";
import { bindSpell } from "./runeDependencies";
export type { Spellbook } from "./spellbookContent";

export type LibraryKind = "runes" | "sigils" | "spells" | "books" | "all";
export type SigilScope = "dm" | "player" | "practice";
export const SPELLBOOK_STORAGE_KEY = "euclidia.spellbooks.v1";
type SavedSigil = {
  id: string; name: string; notes: string; diameter: number; strokes: Stroke[];
  temporalIndex: number; aperture?: number; apertureConservation?: ApertureConservation; temporalMode?: TemporalMode;
};
type LibraryFile = {
  format: "euclidia-magical-library"; schemaVersion: 1; coordinateSystem: "polar";
  kind: LibraryKind; runes: Rune[]; sigils?: Partial<Record<SigilScope, SavedSigil[]>>;
  spells?: RegisteredSpell[]; books?: Spellbook[];
};
type LibrarySections = Pick<LibraryFile, "sigils" | "spells" | "books">;

const scopes = ["dm", "player", "practice"] as const;
export const sigilLibraryKey = (scope: SigilScope) => scope === "practice"
  ? "euclidia.practiceSigils.v1" : `euclidia.${scope}WorkshopSigils.v1`;

function invalid(path: string): never {
  throw new Error(`Invalid library data at ${path}.`);
}
function object(value: unknown, path: string): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) invalid(path);
  return value as Record<string, unknown>;
}
function array<T>(value: unknown, path: string, read: (item: unknown, path: string) => T): T[] {
  if (!Array.isArray(value)) invalid(path);
  return value.map((item, index) => read(item, `${path}[${index + 1}]`));
}
function string(value: unknown, path: string, required = false): string {
  if (typeof value !== "string" || (required && !value.trim())) invalid(path);
  return value;
}
function number(value: unknown, path: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) invalid(path);
  return value;
}
function choice<T extends string>(value: unknown, values: readonly T[], path: string): T {
  const match = values.find(item => item === value);
  return match ?? invalid(path);
}
function indexed(value: unknown, path: string, step = 1): number {
  const n = number(value, path);
  if (n < 0 || n > 12 * step || n % step !== 0) invalid(path);
  return n;
}
function active(value: unknown, path: string): boolean {
  if (typeof value !== "boolean") invalid(path);
  return value;
}
function drawing(value: Record<string, unknown>, path: string) {
  const diameter = number(value.diameter, `${path}.diameter`);
  if (diameter <= 0) invalid(`${path}.diameter`);
  const strokes = array(value.strokes, `${path}.strokes`, (stroke, at) => {
    const points = array(stroke, at, (point, where) => {
      const p = object(point, where);
      return { x: number(p.x, `${where}.x`), y: number(p.y, `${where}.y`) };
    });
    if (points.length < 2) invalid(at);
    return points;
  });
  if (!strokes.length) invalid(`${path}.strokes`);
  return { diameter, strokes };
}
function identity(value: Record<string, unknown>, path: string) {
  return { id: string(value.id, `${path}.id`, true), name: string(value.name, `${path}.name`, true) };
}
function rune(value: unknown, path: string): Rune {
  const r = object(value, path);
  const glowColor = r.glowColor === undefined ? undefined : string(r.glowColor, `${path}.glowColor`);
  if (glowColor !== undefined && !/^#[0-9a-f]{6}$/i.test(glowColor)) invalid(`${path}.glowColor`);
  const geometry = drawing(r, path);
  const storedCategory = choice(r.category, [...RUNE_CATEGORIES, "Structural", "Advanced"] as const, `${path}.category`);
  const rune = {
    ...identity(r, path), ...geometry,
    description: string(r.description ?? "", `${path}.description`),
    category: inferRuneCategory(geometry.strokes) ?? (storedCategory === "Modifier" ? "Modifier" : "Element"),
    orientation: choice(r.orientation ?? "Sensitive", ORIENTATION_MODES, `${path}.orientation`),
    temporalIndex: indexed(r.temporalIndex ?? 0, `${path}.temporalIndex`),
    active: active(r.active ?? false, `${path}.active`),
    ...(r.tier === undefined ? {} : { tier: choice(r.tier, RUNE_TIERS, `${path}.tier`) }),
    ...(r.elementId === undefined ? {} : { elementId: choice(r.elementId, ELEMENT_IDS, `${path}.elementId`) }),
    ...(r.magicalFamily === undefined ? {} : { magicalFamily: choice(r.magicalFamily, MAGICAL_FAMILIES, `${path}.magicalFamily`) }),
    ...(r.greatClass === undefined ? {} : { greatClass: choice(r.greatClass, GREAT_RUNE_CLASSES, `${path}.greatClass`) }),
    ...(r.compatibleMaterialIds === undefined ? {} : { compatibleMaterialIds: array(r.compatibleMaterialIds, `${path}.compatibleMaterialIds`, (id, at) => string(id, at, true)) }),
    ...(r.intrinsicEnergy === undefined ? {} : { intrinsicEnergy: number(r.intrinsicEnergy, `${path}.intrinsicEnergy`) }),
    ...(glowColor === undefined ? {} : { glowColor }),
  };
  return migrateRuneIdentity(rune);
}
export function validateSavedSigil(value: unknown, path: string): SavedSigil {
  const s = object(value, path);
  return {
    ...identity(s, path), ...drawing(s, path),
    notes: string(s.notes ?? "", `${path}.notes`),
    temporalIndex: indexed(s.temporalIndex ?? 0, `${path}.temporalIndex`),
    ...(s.aperture === undefined ? {} : { aperture: indexed(s.aperture, `${path}.aperture`, 30) }),
    ...(s.apertureConservation === undefined ? {} : { apertureConservation: choice(s.apertureConservation, apertureModes, `${path}.apertureConservation`) }),
    ...(s.temporalMode === undefined ? {} : { temporalMode: choice(s.temporalMode, temporalModes, `${path}.temporalMode`) }),
  };
}
export function validateInscription(value: unknown, path: string): Inscription {
  const i = object(value, path);
  const parts = array(i.parts, `${path}.parts`, (item, at) => {
    const p = object(item, at);
    const embedded = object(p.sigil, `${at}.sigil`);
    return {
      id: string(p.id, `${at}.id`, true),
      sigil: embedded.id === undefined ? drawing(embedded, `${at}.sigil`) : sigil(embedded, `${at}.sigil`),
      ...(p.x === undefined ? {} : { x: number(p.x, `${at}.x`) }),
      ...(p.y === undefined ? {} : { y: number(p.y, `${at}.y`) }),
    };
  });
  const ids = new Set(parts.map(p => p.id));
  if (!parts.length || parts.length > MAX_CIRCLE_SIGILS || ids.size !== parts.length) invalid(`${path}.parts`);
  const links = array(i.links, `${path}.links`, (item, at) => {
    const edge = object(item, at);
    function endpoint(value: unknown, where: string) {
      const port = object(value, where);
      const id = string(port.id, `${where}.id`, true);
      if (!ids.has(id)) invalid(`${where}.id`);
      return { id, ...(port.target === undefined ? {} : { target: string(port.target, `${where}.target`, true) }) };
    }
    const a = endpoint(edge.a, `${at}.a`);
    const b = endpoint(edge.b, `${at}.b`);
    if (a.id === b.id || (a.target !== undefined && a.target !== b.id) ||
      (b.target !== undefined && b.target !== a.id)) invalid(at);
    const stage = edge.stage;
    if (stage !== undefined && (typeof stage !== "number" || !Number.isInteger(stage) || stage < 0 || stage > MAX_CONNECTION_STAGE)) invalid(`${at}.stage`);
    return { a, b, kind: choice(edge.kind, ["application", "synthesis"], `${at}.kind`), ...(stage === undefined ? {} : { stage }) };
  });
  if (new Set(links.map(link => JSON.stringify([link.kind, connectionStage(link),
    ...(link.kind === "synthesis" ? [link.a.id, link.b.id].sort() : [link.a.id, link.b.id])]))).size !== links.length) invalid(`${path}.links`);
  return {
    parts, links, family: choice(i.family, ["radial", "rectilinear"], `${path}.family`),
    time: indexed(i.time, `${path}.time`), angle: indexed(i.angle, `${path}.angle`, 30),
    ...(i.materialId === undefined ? {} : { materialId: string(i.materialId, `${path}.materialId`, true) }),
    ...(i.temporalMode === undefined ? {} : { temporalMode: choice(i.temporalMode, temporalModes, `${path}.temporalMode`) }),
    ...(i.apertureConservation === undefined ? {} : { apertureConservation: choice(i.apertureConservation, apertureModes, `${path}.apertureConservation`) }),
  };
}
const sigil = validateSavedSigil;

function rule(value: unknown, path: string): Rule {
  const r = object(value, path);
  return {
    label: string(r.label, `${path}.label`), key: string(r.key, `${path}.key`),
    value: string(r.value, `${path}.value`), op: choice(r.op, ["=", ">=", "<=", ">"], `${path}.op`),
  };
}
export function validateRegisteredSpell(value: unknown, path: string): RegisteredSpell {
  const s = object(value, path);
  const discovery = s.discovery === undefined ? undefined : object(s.discovery, `${path}.discovery`);
  return {
    ...identity(s, path), description: string(s.description, `${path}.description`),
    active: active(s.active, `${path}.active`), rules: array(s.rules ?? [], `${path}.rules`, rule),
    ...(s.facts === undefined ? {} : { facts: array(s.facts, `${path}.facts`, rule) }),
    ...(s.source === undefined ? {} : { source: choice(s.source, ["dm", "player"] as const, `${path}.source`) }),
    ...(s.private === undefined ? {} : { private: active(s.private, `${path}.private`) }),
    ...(s.submissionId === undefined ? {} : { submissionId: string(s.submissionId, `${path}.submissionId`, true) }),
    ...(discovery && { discovery: {
      proposalId: string(discovery.proposalId, `${path}.discovery.proposalId`, true),
      discoverers: array(discovery.discoverers, `${path}.discovery.discoverers`, (name, field) => string(name, field, true)),
      date: string(discovery.date, `${path}.discovery.date`, true),
      interpretation: string(discovery.interpretation, `${path}.discovery.interpretation`, true),
    } }),
    ...(s.inscription === undefined ? {} : { inscription: validateInscription(s.inscription, `${path}.inscription`) }),
  };
}

const spell = validateRegisteredSpell;

function bookBlock(value: unknown, path: string): BookBlock {
  const record = object(value, path);
  const id = string(record.id, `${path}.id`, true);
  const type = choice(record.type, bookBlockTypes, `${path}.type`);
  if (type === "divider") return { id, type };
  const text = string(record.text ?? "", `${path}.text`);
  if (type === "illustration") return { id, type, text, illustration: choice(record.illustration, bookIllustrations, `${path}.illustration`) };
  if (type === "rune" || type === "spell") {
    return { id, type, text, referenceId: string(record.referenceId, `${path}.referenceId`, true) };
  }
  return { id, type, text };
}

function bookChapter(value: unknown, path: string): BookChapter {
  const record = object(value, path);
  const blocks = array(record.blocks, `${path}.blocks`, bookBlock);
  if (blocks.length !== new Set(blocks.map(block => block.id)).size) invalid(`${path}.blocks`);
  return { id: string(record.id, `${path}.id`, true), title: string(record.title, `${path}.title`, true), blocks };
}

function book(value: unknown, path: string): Spellbook {
  const record = object(value, path);
  const revision = number(record.revision, `${path}.revision`);
  if (!Number.isSafeInteger(revision) || revision < 1) invalid(`${path}.revision`);
  const entries = array(record.entries, `${path}.entries`, (value, path) => {
    const entry = object(value, path);
    return { spellId: string(entry.spellId, `${path}.spellId`, true), lore: string(entry.lore, `${path}.lore`) };
  });
  if (entries.length !== new Set(entries.map(entry => entry.spellId)).size) invalid(`${path}.entries`);
  const chapters = record.chapters === undefined ? undefined : array(record.chapters, `${path}.chapters`, bookChapter);
  if (chapters && chapters.length !== new Set(chapters.map(chapter => chapter.id)).size) invalid(`${path}.chapters`);
  const volume = record.volume === undefined ? undefined : number(record.volume, `${path}.volume`);
  if (volume !== undefined && (!Number.isSafeInteger(volume) || volume < 1)) invalid(`${path}.volume`);
  const cover = record.cover === undefined ? undefined : object(record.cover, `${path}.cover`);
  const color = cover ? string(cover.color, `${path}.cover.color`) : undefined;
  if (color !== undefined && !/^#[\da-f]{6}$/i.test(color)) invalid(`${path}.cover.color`);
  return {
    id: string(record.id, `${path}.id`, true), name: string(record.name, `${path}.name`, true),
    lore: string(record.lore, `${path}.lore`), published: active(record.published, `${path}.published`), revision, entries,
    ...(record.subtitle === undefined ? {} : { subtitle: string(record.subtitle, `${path}.subtitle`) }),
    ...((record.edition === "fundamental-laws" || record.edition === "euclid-treatise" || record.edition === "physical-manifestations" || record.edition === "matter-and-ink" || record.edition === "elemental-interpreter" || record.edition === "fundamental-scholarship" || record.edition === "ward-surface") ? { edition: record.edition } : {}),
    ...(record.author === undefined ? {} : { author: string(record.author, `${path}.author`) }),
    ...(volume === undefined ? {} : { volume }),
    ...(cover && color ? { cover: { color, emblem: choice(cover.emblem, bookEmblems, `${path}.cover.emblem`) } } : {}),
    ...(chapters === undefined ? {} : { chapters }),
  };
}

function bookSpellIds(books: readonly Spellbook[], spells: readonly RegisteredSpell[]) {
  const available = new Set(spells.filter(spell => spell.active && spell.inscription).map(spell => spell.id));
  const ids = new Set<string>();
  for (const book of books) {
    if (!book.published || (!book.entries.length && !book.chapters?.length)) {
      throw new Error(`“${book.name}” must be published with at least one chapter or spell.`);
    }
    for (const id of bookReferences(book, "spell")) {
      if (!available.has(id)) throw new Error(`“${book.name}” references a missing or inactive registered spell.`);
      ids.add(id);
    }
  }
  return ids;
}

function bookRuneIds(books: readonly Spellbook[], runes: readonly Rune[]) {
  const available = new Set(runes.map(rune => rune.id));
  const ids = new Set<string>();
  for (const book of books) for (const id of bookReferences(book, "rune")) {
    if (!available.has(id)) throw new Error(`“${book.name}” references a missing registered rune.`);
    ids.add(id);
  }
  return ids;
}

function file(kind: LibraryKind, runes: Rune[], sections: LibrarySections = {}): LibraryFile {
  return { format: "euclidia-magical-library", schemaVersion: 1, coordinateSystem: "polar", kind, runes, ...sections };
}

export function parseLibrary(json: string): LibraryFile {
  let value: unknown;
  try { value = JSON.parse(json); } catch { throw new Error("Choose a valid JSON library file."); }
  const data = object(value, "file");
  if (data.schemaVersion !== 1 || data.coordinateSystem !== "polar") {
    throw new Error("This library version or coordinate system is unsupported.");
  }
  // The original Rune Library download used the same version and coordinate marker.
  if (data.format === undefined && data.kind === undefined && data.sigils === undefined && data.spells === undefined) {
    return file("runes", array(data.runes, "runes", rune));
  }
  if (data.format !== "euclidia-magical-library" && data.format !== previousLibraryFormat("magical-library")) invalid("format");
  const kind = choice(data.kind, ["runes", "sigils", "spells", "books", "all"] as const, "kind");
  const runes = array(data.runes, "runes", rune);
  const sections: LibrarySections = {};
  if (kind === "sigils" || kind === "all") {
    const groups = object(data.sigils, "sigils");
    const keys = Object.keys(groups);
    if ((kind === "sigils" && keys.length !== 1) ||
      (kind === "all" && (!Object.hasOwn(groups, "dm") || !Object.hasOwn(groups, "player")))) invalid("sigils");
    sections.sigils = {};
    for (const key of keys) {
      const scope = choice(key, scopes, "sigils scope");
      sections.sigils[scope] = array(groups[scope], `sigils.${scope}`, sigil);
    }
  } else if (data.sigils !== undefined) invalid("sigils");
  if (kind === "spells" || kind === "all" || kind === "books") sections.spells = array(data.spells, "spells", spell);
  else if (data.spells !== undefined) invalid("spells");
  if (kind === "books" || (kind === "all" && data.books !== undefined)) {
    sections.books = array(data.books, "books", book);
    const ids = bookSpellIds(sections.books, sections.spells ?? []);
    bookRuneIds(sections.books, runes);
    if (kind === "books" && sections.spells?.some(spell => !ids.has(spell.id))) invalid("books spell dependencies");
  } else if (data.books !== undefined) invalid("books");
  return file(kind, runes, sections);
}

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;
type RecordWithId = { id: string; name: string };
function comparableLibraryRecord(record: object) {
  return JSON.stringify(record, (key, value) => key === "apertureConservation" && value === "area" || key === "temporalMode" && value === "persistence" ? undefined : value);
}

function stored(raw: string | null, label: string): unknown[] {
  if (raw === null) return [];
  try {
    const value: unknown = JSON.parse(raw);
    if (Array.isArray(value)) return value;
  } catch { /* Report the affected library below. */ }
  throw new Error(`The existing ${label} library could not be read.`);
}

function withStoredAuthorship(storage: Store) {
  // Older approved spells were classified by the registry using the submission name.
  let approved: Set<string>;
  try {
    approved = new Set(stored(storage.getItem("euclidia.submissions.v1"), "Submission").flatMap(value => {
      const row = object(value, "submission");
      return row.status === "Approved" && typeof row.name === "string" ? [row.name] : [];
    }));
  } catch {
    approved = new Set();
  }
  return (spell: RegisteredSpell): RegisteredSpell =>
    !spell.source && approved.has(spell.name) ? { ...spell, source: "player" } : spell;
}

export function loadSpellbooks(storage: Pick<Store, "getItem"> = localStorage) {
  return array(stored(storage.getItem(SPELLBOOK_STORAGE_KEY), "Spellbook"), "books", book);
}

export function seedIntroductoryBook(storage: Store = localStorage) {
  const seed = introductoryBook();
  const previousSeed = legacyIntroductoryBook();
  const demonstrationSeed = illustratedMagicBook();
  const raw = stored(storage.getItem(SPELLBOOK_STORAGE_KEY), "Spellbook");
  const books = array(raw, "books", book);
  const existing = books.find(entry => entry.id === seed.id);
  if (existing?.edition === seed.edition) return;
  const demonstration = books.find(entry => entry.id === demonstrationSeed.id);
  function authoredChapters(saved: Spellbook | undefined, original: Spellbook) {
    return saved?.chapters?.filter(chapter => {
      const previous = original.chapters?.find(entry => entry.id === chapter.id);
      return !previous || JSON.stringify(chapter) !== JSON.stringify(bookChapter(previous, "stock chapter"));
    }) ?? [];
  }
  const chapters = [...(seed.chapters ?? [])];
  const append = (chapter: BookChapter) => {
    let id = chapter.id;
    while (chapters.some(entry => entry.id === id)) id += "-authored";
    chapters.push({ ...chapter, id });
  };
  const previousEdition = existing?.edition === "fundamental-laws" || existing?.edition === "euclid-treatise" ||
    existing?.edition === "physical-manifestations" || existing?.edition === "matter-and-ink" ||
    existing?.edition === "elemental-interpreter" || existing?.edition === "fundamental-scholarship";
  if (previousEdition) {
    const scholarshipEdition = existing.edition === "fundamental-scholarship";
    const interpreterEdition = existing.edition === "elemental-interpreter" || scholarshipEdition;
    const matterEdition = existing.edition === "matter-and-ink" || interpreterEdition;
    const originalChapters = fundamentalChapters(existing.edition !== "fundamental-laws",
      existing.edition === "physical-manifestations" || matterEdition, matterEdition, interpreterEdition, scholarshipEdition, false);
    const revisedChapters = new Map(chapters.map(chapter => [chapter.id, chapter]));
    // Preserve authored changes, chapter order, and removals from the previous edition.
    chapters.splice(0, chapters.length, ...((existing.chapters ?? []).map(chapter => {
      const original = originalChapters.find(entry => entry.id === chapter.id);
      const revision = revisedChapters.get(chapter.id);
      if (!original || !revision) return chapter;
      if (JSON.stringify(chapter) === JSON.stringify(bookChapter(original, "stock chapter"))) return revision;
      const used = new Set([...chapter.blocks, ...original.blocks].map(block => block.id));
      const priorBlocks = new Map(bookChapter(original, "stock chapter").blocks.map(block => [block.id, block]));
      const revisedBlocks = new Map(bookChapter(revision, "revised chapter").blocks.map(block => [block.id, block]));
      const upgradedBlocks = matterEdition ? chapter.blocks.flatMap(block => {
        if (JSON.stringify(block) !== JSON.stringify(priorBlocks.get(block.id))) return [block];
        const replacement = revisedBlocks.get(block.id);
        return replacement ? [replacement] : [];
      }) : chapter.blocks;
      return { ...chapter, title: matterEdition && chapter.title === original.title ? revision.title : chapter.title,
        blocks: [...upgradedBlocks, ...revision.blocks.filter(block =>
        !used.has(block.id) && !block.id.startsWith("section-"))] };
    })));
  } else {
    authoredChapters(existing, previousSeed).forEach(append);
    authoredChapters(demonstration, demonstrationSeed).forEach(append);
  }
  if (!previousEdition && (demonstration?.lore || demonstration?.entries.length)) {
    append({ id: "demonstration-notes", title: "Notes from Illustrations of Magic", blocks: [
      ...(demonstration.lore ? [{ id: "notes", type: "paragraph" as const, text: demonstration.lore }] : []),
      ...demonstration.entries.map(entry => ({ id: `spell-${entry.spellId}`, type: "spell" as const,
        referenceId: entry.spellId, text: entry.lore })),
    ] });
  }
  const merged = book({
    ...seed, ...existing, name: seed.name, edition: seed.edition, chapters,
    subtitle: existing?.subtitle === previousSeed.subtitle ? seed.subtitle : existing?.subtitle ?? seed.subtitle,
    author: existing?.author === previousSeed.author ? seed.author : existing?.author ?? seed.author,
    revision: (existing?.revision ?? 0) + 1,
  }, "book");
  const updated = existing ? raw.map((entry, index) => books[index].id === existing.id ? merged : entry) : [...raw, merged];
  storage.setItem(SPELLBOOK_STORAGE_KEY, JSON.stringify(updated));
}

export function seedVitalityTextbook(storage: Store = localStorage) {
  seedScholarlyDraft(vitalityTextbook(), storage);
}

export function seedSpaceTextbook(storage: Store = localStorage) {
  const draft = spatialTextbook();
  seedScholarlyDraft(draft, storage);
  const original = spatialTextbook(true);
  const raw = stored(storage.getItem(SPELLBOOK_STORAGE_KEY), "Spellbook");
  const existing = array(raw, "books", book).find(entry => entry.id === draft.id);
  if (!existing) return;
  let changed = false;
  const chapters = existing.chapters?.map(chapter => ({
    ...chapter, blocks: chapter.blocks.map(block => {
      const before = original.chapters?.find(entry => entry.id === chapter.id)?.blocks.find(entry => entry.id === block.id);
      const after = draft.chapters?.find(entry => entry.id === chapter.id)?.blocks.find(entry => entry.id === block.id);
      if (!before || !after || JSON.stringify(before) === JSON.stringify(after)
        || JSON.stringify(bookBlock(before, "stock passage")) !== JSON.stringify(block)) return block;
      changed = true;
      return after;
    }),
  }));
  if (changed) storage.setItem(SPELLBOOK_STORAGE_KEY, JSON.stringify(raw.map(entry =>
    object(entry, "book").id === existing.id ? { ...existing, chapters, revision: existing.revision + 1 } : entry)));
}

export function seedTimeTextbook(storage: Store = localStorage) {
  seedScholarlyDraft(temporalTextbook(), storage);
}
function seedScholarlyDraft(draft: Spellbook, storage: Store) {
  const raw = stored(storage.getItem(SPELLBOOK_STORAGE_KEY), "Spellbook");
  const books = array(raw, "books", book);
  if (books.some(entry => entry.id === draft.id || entry.name.toLowerCase() === draft.name.toLowerCase())) return;
  storage.setItem(SPELLBOOK_STORAGE_KEY, JSON.stringify([...raw, book({ ...draft, revision: 1 }, draft.name)]));
}

export function isOrdinaryLibraryBook(entry: Spellbook) {
  return entry.id !== "euclidia-illustrations-of-magic";
}

export function saveSpellbook(storage: Store, draft: Spellbook) {
  const books = loadSpellbooks(storage);
  const previous = books.find(book => book.id === draft.id);
  if ((previous?.revision ?? 0) !== draft.revision) throw new Error("This book changed. Reopen it before saving.");
  const next = book({ ...draft, name: draft.name.trim(), revision: draft.revision + 1 }, "book");
  if (next.published) {
    const spells = bookReferences(next, "spell").length
      ? array(stored(storage.getItem(SPELL_REGISTRY_KEY), "Spell"), "spells", spell) : [];
    bookSpellIds([next], spells.filter(spell => !spell.private));
    if (bookReferences(next, "rune").length) {
      bookRuneIds([next], array(stored(storage.getItem(RUNE_STORAGE_KEY), "Rune"), "runes", rune));
    }
  }
  storage.setItem(SPELLBOOK_STORAGE_KEY, JSON.stringify(previous
    ? books.map(book => book.id === next.id ? next : book) : [...books, next]));
  return next;
}

export function exportLibrary(storage: Store, kind: LibraryKind, scope: SigilScope = "dm", bookId?: string): LibraryFile {
  const runes = array(stored(storage.getItem(RUNE_STORAGE_KEY), "Rune"), "runes", rune);
  const sections: LibrarySections = {};
  if (kind === "sigils" || kind === "all") {
    sections.sigils = {};
    for (const group of kind === "all" ? (["dm", "player"] as const) : [scope]) {
      sections.sigils[group] = array(stored(storage.getItem(sigilLibraryKey(group)), "Sigil"), `sigils.${group}`, sigil);
    }
  }
  const privateIds = new Set<string>();
  const reviewIds = new Set<string>();
  if (kind === "spells" || kind === "all" || kind === "books") {
    const records = stored(storage.getItem(SPELL_REGISTRY_KEY), "Spell");
    sections.spells = array(records, "spells", (value, path) => {
      const entry = spell(value, path);
      if (object(value, path).dependencyReview) reviewIds.add(entry.id);
      return entry;
    });
    for (const spell of sections.spells) if (spell.private) privateIds.add(spell.id);
    sections.spells = sections.spells.filter(spell => !spell.private).map(withStoredAuthorship(storage));
  }
  if (kind === "books" || kind === "all") {
    const books = loadSpellbooks(storage).filter(book => book.published && isOrdinaryLibraryBook(book) && (!bookId || book.id === bookId) && !bookReferences(book, "spell").some(id => privateIds.has(id)));
    if (kind === "books" && !books.length) throw new Error("Publish a spellbook before exporting it.");
    if (books.length) {
      const ids = bookSpellIds(books, sections.spells ?? []);
      const runeIds = bookRuneIds(books, runes);
      sections.books = books;
      if (kind === "books") {
        sections.spells = sections.spells?.filter(spell => ids.has(spell.id));
        const activeRunes = runes.filter(rune => rune.active);
        const activeIds = new Set(activeRunes.map(rune => rune.id));
        if ([...runeIds].some(id => !activeIds.has(id))) {
          throw new Error("A selected spellbook references an inactive rune. Remove that reference before sharing it.");
        }
        if (sections.spells?.some(spell => {
          if (reviewIds.has(spell.id)) return true;
          return Object.values(bindSpell(spell, runes).parts).some(part =>
            part.placements.some(placement => !activeIds.has(placement.runeId)));
        })) {
          throw new Error("A selected spellbook references a spell whose runes are unavailable to players.");
        }
        for (const spell of sections.spells ?? []) {
          for (const part of spell.inscription?.parts ?? []) {
            const recognized = recognizeRunes(part.sigil.strokes, activeRunes);
            for (const match of recognized.matches) runeIds.add(match.rune.id);
          }
        }
        return file(kind, runes.filter(rune => runeIds.has(rune.id)), sections);
      }
    }
  }
  return file(kind, runes, sections);
}

type Change = { key: string; before: string | null; after: string };
type Summary = { label: string; added: number; identical: number; updated?: number };
export function planLibraryImport(storage: Store, incoming: LibraryFile, target: SigilScope = "dm") {
  const changes: Change[] = [];
  const snapshots = new Map<string, string | null>();
  const summary: Summary[] = [];

  function append<T extends RecordWithId>(
    key: string, label: string, entries: T[], read: (value: unknown, path: string) => T,
    conflictKeys: (item: T) => string[] = () => [],
    isNewer?: (entry: T, previous: T) => boolean,
    findConflict?: (entry: T, existing: readonly T[]) => T | undefined,
  ) {
    const before = storage.getItem(key);
    snapshots.set(key, before);
    const raw = stored(before, label);
    const existing = array(raw, label, read);
    const byId = new Map<string, T>();
    const byConflict = new Set(existing.flatMap(conflictKeys));
    for (const item of existing) {
      if (byId.has(item.id)) throw new Error(`${label} already contains duplicate ID ${item.id}.`);
      byId.set(item.id, item);
    }
    const seen = new Set<string>();
    const added: T[] = [];
    const updated = new Map<string, T>();
    let identical = 0;
    for (const entry of entries) {
      if (seen.has(entry.id)) throw new Error(`${label} file contains duplicate ID ${entry.id}.`);
      seen.add(entry.id);
      const match = byId.get(entry.id);
      if (match) {
        if (comparableLibraryRecord(read(match, label)) !== comparableLibraryRecord(read(entry, label))) {
          if (isNewer?.(entry, match)) {
            updated.set(entry.id, entry);
            continue;
          }
          throw new Error(`${label} ID conflict for “${entry.name}” (${entry.id}).`);
        }
        identical++;
        continue;
      }
      const keys = conflictKeys(entry);
      if (keys.some(item => byConflict.has(item))) {
        throw new Error(`${label} already contains the name or inscription of “${entry.name}” under another ID.`);
      }
      if (findConflict) {
        const conflict = findConflict(entry, [...existing, ...added]);
        if (conflict) throw new Error(`${label} geometry for “${entry.name}” already recognizes as “${conflict.name}”.`);
      }
      for (const item of keys) byConflict.add(item);
      added.push(entry);
    }
    if (added.length || updated.size) changes.push({
      key, before, after: JSON.stringify([...raw.map((item, index) => updated.get(existing[index].id) ?? item), ...added]),
    });
    summary.push({ label, added: added.length, identical, ...(updated.size ? { updated: updated.size } : {}) });
  }

  if (incoming.runes.length) append(RUNE_STORAGE_KEY, "Runes", incoming.runes, rune, undefined, undefined, findRuneGeometryConflict);
  if (incoming.sigils) {
    if (target === "player" && incoming.kind === "all") {
      const shared = new Map<string, SavedSigil>();
      for (const scope of scopes) {
        for (const entry of incoming.sigils[scope] ?? []) {
          const match = shared.get(entry.id);
          if (match && comparableLibraryRecord(match) !== comparableLibraryRecord(entry)) {
            throw new Error(`Player sigil ID conflict for ${entry.name} (${entry.id}).`);
          }
          shared.set(entry.id, entry);
        }
      }
      if (shared.size) append(sigilLibraryKey("player"), "Player sigils", [...shared.values()], sigil);
    } else {
      for (const scope of scopes) {
        const entries = incoming.sigils[scope];
        if (!entries?.length) continue;
        const destination = incoming.kind === "sigils" ? target : scope;
        const label = destination === "dm" ? "GM sigils" : destination === "player" ? "Player sigils" : "Practice sigils";
        append(sigilLibraryKey(destination), label, entries, sigil);
      }
    }
  }
  if (incoming.spells?.length) {
    const preserveAuthorship = withStoredAuthorship(storage);
    append(SPELL_REGISTRY_KEY, "Spells", incoming.spells, (value, path) => preserveAuthorship(spell(value, path)), entry => [
      `name:${entry.name.trim().toLowerCase()}`,
      ...(entry.inscription ? [`inscription:${inscriptionKey(entry.inscription)}`] : []),
    ]);
  }
  if (incoming.books?.length) {
    bookSpellIds(incoming.books, incoming.spells ?? []);
    bookRuneIds(incoming.books, incoming.runes);
    append(SPELLBOOK_STORAGE_KEY, "Spellbooks", incoming.books, book, undefined, (next, previous) => next.revision > previous.revision);
  }
  return { changes, snapshots, summary };
}

export function planSpellDescriptionUpdate(storage: Store, incoming: LibraryFile) {
  if (incoming.kind !== "spells" || !incoming.spells?.length) return undefined;
  const before = storage.getItem(SPELL_REGISTRY_KEY);
  const raw = stored(before, "Spells");
  const existing = array(raw, "Spells", spell);
  const byId = new Map(existing.map(entry => [entry.id, entry]));
  const preserveAuthorship = withStoredAuthorship(storage);
  const updates = new Map<string, { name: string; description: string }>();
  const seen = new Set<string>();
  for (const entry of incoming.spells) {
    const match = byId.get(entry.id);
    if (!match || seen.has(entry.id) || byId.size !== existing.length) return undefined;
    seen.add(entry.id);
    const previous = preserveAuthorship(match);
    const next = preserveAuthorship(entry);
    if (comparableLibraryRecord(previous) !== comparableLibraryRecord({ ...next, description: previous.description })) return undefined;
    if (previous.description !== next.description) {
      updates.set(entry.id, { name: match.name, description: next.description });
    }
  }
  if (!updates.size) return undefined;
  const updated = raw.map((record, index) => {
    const update = updates.get(existing[index].id);
    return update ? { ...(record as object), description: update.description } : record;
  });
  return {
    changes: [{ key: SPELL_REGISTRY_KEY, before, after: JSON.stringify(updated) }],
    snapshots: new Map([[SPELL_REGISTRY_KEY, before]]),
    summary: [],
    descriptions: [...updates.values()],
  };
}

export function applyLibraryImport(storage: Store, plan: ReturnType<typeof planLibraryImport>) {
  if ([...plan.snapshots].some(([key, before]) => storage.getItem(key) !== before)) {
    throw new Error("A library changed after the preview. Select the file again to review the merge.");
  }
  const written: Change[] = [];
  try {
    for (const change of plan.changes) {
      storage.setItem(change.key, change.after);
      written.push(change);
    }
  } catch {
    let restored = true;
    for (const change of written.reverse()) {
      try {
        if (change.before === null) storage.removeItem(change.key);
        else storage.setItem(change.key, change.before);
      } catch { restored = false; }
    }
    throw new Error(restored ? "The browser could not save the import. The merge was reverted."
      : "The browser could not finish or fully revert the import. Review the libraries before retrying.");
  }
}
