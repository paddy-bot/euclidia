import { previousLibraryFormat } from "../settings/storageMigration";
import { inscriptionKey, MAX_CONNECTION_STAGE, type Inscription } from "./inscription";
import { inferRuneCategory, RUNE_CATEGORIES, RUNE_TIERS, ORIENTATION_MODES, RUNE_STORAGE_KEY, type Rune, type Stroke } from "./runes";
import { SPELL_REGISTRY_KEY, type RegisteredSpell, type Rule } from "./spellRecognition";
import { recognizeRunes } from "./recognition";

export type LibraryKind = "runes" | "sigils" | "spells" | "books" | "all";
export type SigilScope = "dm" | "player" | "practice";
export type Spellbook = {
  id: string; name: string; lore: string; published: boolean; revision: number;
  entries: { spellId: string; lore: string }[];
};
export const SPELLBOOK_STORAGE_KEY = "euclidia.spellbooks.v1";
type SavedSigil = {
  id: string; name: string; notes: string; diameter: number; strokes: Stroke[];
  temporalIndex: number; aperture?: number;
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
  return {
    ...identity(r, path), ...geometry,
    description: string(r.description ?? "", `${path}.description`),
    category: inferRuneCategory(geometry.strokes) ?? (storedCategory === "Modifier" ? "Modifier" : "Element"),
    orientation: choice(r.orientation ?? "Sensitive", ORIENTATION_MODES, `${path}.orientation`),
    temporalIndex: indexed(r.temporalIndex ?? 0, `${path}.temporalIndex`),
    active: active(r.active ?? false, `${path}.active`),
    ...(r.tier === undefined ? {} : { tier: choice(r.tier, RUNE_TIERS, `${path}.tier`) }),
    ...(r.intrinsicEnergy === undefined ? {} : { intrinsicEnergy: number(r.intrinsicEnergy, `${path}.intrinsicEnergy`) }),
    ...(r.canGoNegative === undefined ? {} : { canGoNegative: active(r.canGoNegative, `${path}.canGoNegative`) }),
    ...(glowColor === undefined ? {} : { glowColor }),
  };
}
function sigil(value: unknown, path: string): SavedSigil {
  const s = object(value, path);
  return {
    ...identity(s, path), ...drawing(s, path),
    notes: string(s.notes ?? "", `${path}.notes`),
    temporalIndex: indexed(s.temporalIndex ?? 0, `${path}.temporalIndex`),
    ...(s.aperture === undefined ? {} : { aperture: indexed(s.aperture, `${path}.aperture`, 30) }),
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
  if (!parts.length || parts.length > 7 || ids.size !== parts.length) invalid(`${path}.parts`);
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
  if (new Set(links.map(l => JSON.stringify([l.a.id, l.b.id, l.kind]))).size !== links.length) invalid(`${path}.links`);
  return {
    parts, links, family: choice(i.family, ["radial", "rectilinear"], `${path}.family`),
    time: indexed(i.time, `${path}.time`), angle: indexed(i.angle, `${path}.angle`, 30),
  };
}
function rule(value: unknown, path: string): Rule {
  const r = object(value, path);
  return {
    label: string(r.label, `${path}.label`), key: string(r.key, `${path}.key`),
    value: string(r.value, `${path}.value`), op: choice(r.op, ["=", ">=", "<=", ">"], `${path}.op`),
  };
}
function spell(value: unknown, path: string): RegisteredSpell {
  const s = object(value, path);
  return {
    ...identity(s, path), description: string(s.description, `${path}.description`),
    active: active(s.active, `${path}.active`), rules: array(s.rules ?? [], `${path}.rules`, rule),
    ...(s.facts === undefined ? {} : { facts: array(s.facts, `${path}.facts`, rule) }),
    ...(s.source === undefined ? {} : { source: choice(s.source, ["dm", "player"] as const, `${path}.source`) }),
    ...(s.submissionId === undefined ? {} : { submissionId: string(s.submissionId, `${path}.submissionId`, true) }),
    ...(s.inscription === undefined ? {} : { inscription: validateInscription(s.inscription, `${path}.inscription`) }),
  };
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
  return {
    id: string(record.id, `${path}.id`, true), name: string(record.name, `${path}.name`, true),
    lore: string(record.lore, `${path}.lore`), published: active(record.published, `${path}.published`), revision, entries,
  };
}

function bookSpellIds(books: readonly Spellbook[], spells: readonly RegisteredSpell[]) {
  const available = new Set(spells.filter(spell => spell.active && spell.inscription).map(spell => spell.id));
  const ids = new Set<string>();
  for (const book of books) {
    if (!book.published || !book.entries.length) throw new Error(`“${book.name}” must be published with at least one spell.`);
    for (const entry of book.entries) {
      if (!available.has(entry.spellId)) throw new Error(`“${book.name}” references a missing or inactive registered spell.`);
      ids.add(entry.spellId);
    }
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
    if (kind === "books" && sections.spells?.some(spell => !ids.has(spell.id))) invalid("books spell dependencies");
  } else if (data.books !== undefined) invalid("books");
  return file(kind, runes, sections);
}

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;
type RecordWithId = { id: string; name: string };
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

export function saveSpellbook(storage: Store, draft: Spellbook) {
  const books = loadSpellbooks(storage);
  const previous = books.find(book => book.id === draft.id);
  if ((previous?.revision ?? 0) !== draft.revision) throw new Error("This book changed. Reopen it before saving.");
  const next = book({ ...draft, name: draft.name.trim(), revision: draft.revision + 1 }, "book");
  if (next.published) {
    const spells = array(stored(storage.getItem(SPELL_REGISTRY_KEY), "Spell"), "spells", spell);
    bookSpellIds([next], spells);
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
  if (kind === "spells" || kind === "all" || kind === "books") {
    sections.spells = array(stored(storage.getItem(SPELL_REGISTRY_KEY), "Spell"), "spells", spell);
    sections.spells = sections.spells.map(withStoredAuthorship(storage));
  }
  if (kind === "books" || kind === "all") {
    const books = loadSpellbooks(storage).filter(book => book.published && (!bookId || book.id === bookId));
    if (kind === "books" && !books.length) throw new Error("Publish a spellbook before exporting it.");
    if (books.length) {
      const ids = bookSpellIds(books, sections.spells ?? []);
      sections.books = books;
      if (kind === "books") {
        sections.spells = sections.spells?.filter(spell => ids.has(spell.id));
        const runeIds = new Set<string>();
        const activeRunes = runes.filter(rune => rune.active);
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
        if (JSON.stringify(read(match, label)) !== JSON.stringify(read(entry, label))) {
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
      for (const item of keys) byConflict.add(item);
      added.push(entry);
    }
    if (added.length || updated.size) changes.push({
      key, before, after: JSON.stringify([...raw.map((item, index) => updated.get(existing[index].id) ?? item), ...added]),
    });
    summary.push({ label, added: added.length, identical, ...(updated.size ? { updated: updated.size } : {}) });
  }

  if (incoming.runes.length) append(RUNE_STORAGE_KEY, "Runes", incoming.runes, rune);
  if (incoming.sigils) {
    if (target === "player" && incoming.kind === "all") {
      const shared = new Map<string, SavedSigil>();
      for (const scope of scopes) {
        for (const entry of incoming.sigils[scope] ?? []) {
          const match = shared.get(entry.id);
          if (match && JSON.stringify(match) !== JSON.stringify(entry)) {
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
    if (JSON.stringify(previous) !== JSON.stringify({ ...next, description: previous.description })) return undefined;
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
