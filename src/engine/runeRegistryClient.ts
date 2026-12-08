import type { Rune } from "./runes";
import type { ResearchAction, ResearchRecord } from "./research";
import type { RegisteredSpell } from "./spellRecognition";

export const SPELL_REGISTRY_KEY = "euclidia.spellRegistry.v1";
const permanentKeys = [SPELL_REGISTRY_KEY, "euclidia.dmWorkshopSigils.v1", "euclidia.practiceSigils.v1"];
type SavedRecord = { id: string };
type LibraryState = Record<string, { revision?: number; records: SavedRecord[] }>;
let libraries: LibraryState = {};
const legacySpellBackupKey = "euclidia.playerSpellReferences.v1";
export const RUNE_STORAGE_KEY = "euclidia.sigils.v1";
const supplementalKey = "euclidia.playerImportedRunes.v1";
type Snapshot = { runes: Rune[]; revision?: number; migrated?: boolean; spellDependents?: Record<string, string[]> };
let registry: Snapshot = { runes: [] };
let supplements: Rune[] = [];

async function request<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetch(`/api/runes${path}`, {
    method, credentials: "same-origin",
    ...(body === undefined ? {} : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
  });
  if (!response.headers.get("content-type")?.startsWith("application/json")) {
    throw new Error("Start Euclidia with its local server to access the Rune Registry.");
  }
  const data = await response.json();
  if (!response.ok) throw new Error(`${data.error ?? "The Rune Registry is unavailable."}${import.meta.env.DEV && data.detail ? ` (${method} ${path || "/"} · HTTP ${response.status} · ${data.detail})` : ""}`);
  return data as T;
}

export const unlockRuneSession = (code: string) => request<{page: "player" | "dm"}>("/session", "POST", { code });
export const closeRuneSession = () => request("/session", "DELETE");

export function clearRuneRegistry() {
  registry = { runes: [] };
  supplements = [];
  libraries = {};
}

export async function loadRuneRegistry(role: "dm" | "player", migratePlayerImports = false) {
  let next = await request<Snapshot>(role === "dm" ? "/registry" : "");
  if (role === "dm") {
    const legacy = localStorage.getItem(RUNE_STORAGE_KEY);
    if (legacy !== null) {
      next = await request<Snapshot>("/migrate", "POST", { snapshot: legacy });
      if (next.migrated === true && localStorage.getItem(RUNE_STORAGE_KEY) === legacy) {
        localStorage.removeItem(RUNE_STORAGE_KEY);
        localStorage.removeItem("witchcraft.sigils.v1");
      } else console.warn("Some browser rune records were archived for recovery and could not be imported.");
    }
  } else {
    const raw = localStorage.getItem(supplementalKey) ?? "[]";
    let records: Rune[] = [];
    try { records = JSON.parse(raw); } catch { /* The server registry is still available. */ }
    const legacy = migratePlayerImports && localStorage.getItem("euclidia.playerRuneMigration.v1") === null
      ? localStorage.getItem(RUNE_STORAGE_KEY) : null;
    let legacyRecords: Rune[] = [];
    try { legacyRecords = legacy ? JSON.parse(legacy) : []; } catch { /* Preserve the malformed original for recovery. */ }
    const candidates = new Map<string, Rune>();
    for (const list of [legacyRecords, records]) {
      if (Array.isArray(list)) for (const rune of list) if (rune?.active && rune.id) candidates.set(rune.id, rune);
    }
    supplements = candidates.size ? await approvePlayerRuneImports([...candidates.values()], false) : [];
    if (legacy !== null) {
      localStorage.setItem(supplementalKey, JSON.stringify(supplements));
      localStorage.setItem("euclidia.playerRuneMigration.v1", "complete");
    }
  }
  if (role === "dm") {
    const snapshots = Object.fromEntries(permanentKeys.flatMap(key => {
      const value = localStorage.getItem(key);
      return value === null ? [] : [[key, value]];
    }));
    if (Object.keys(snapshots).length) {
      const migrated = await request<{ migrated: Record<string, boolean>; libraries: LibraryState }>(
        "/library/migrate", "POST", { snapshots });
      libraries = migrated.libraries;
      for (const [key, done] of Object.entries(migrated.migrated)) {
        if (done && localStorage.getItem(key) === snapshots[key]) localStorage.removeItem(key);
      }
      next = await request<Snapshot>("/registry");
    } else {
      libraries = await request<LibraryState>("/library");
    }
  } else {
    libraries = await request<LibraryState>("/library/public");
  }
  registry = next;
}

let runeJSONCache: { snapshot: Snapshot; supplements: Rune[]; json: string } | undefined;

export function currentRuneJSON() {
  if (runeJSONCache?.snapshot === registry && runeJSONCache.supplements === supplements) return runeJSONCache.json;
  const known = new Set(registry.runes.map(rune => rune.id));
  const json = JSON.stringify(registry.revision === undefined
    ? [...registry.runes, ...supplements.filter(rune => !known.has(rune.id))] : registry.runes);
  runeJSONCache = { snapshot: registry, supplements, json };
  return json;
}

export async function approvePlayerRuneImports(runes: Rune[], includeKnown = true) {
  const approved = (await request<{runes: Rune[]}>("/player-import", "POST", { runes })).runes;
  const known = new Set(registry.runes.map(rune => rune.id));
  return includeKnown ? [...runes.filter(rune => rune.active && known.has(rune.id)), ...approved] : approved;
}

export async function replaceRuneRegistry(runes: Rune[]) {
  if (registry.revision === undefined) {
    const imported = await approvePlayerRuneImports(runes, false);
    localStorage.setItem(supplementalKey, JSON.stringify(imported));
    supplements = imported;
    return;
  }
  const result = await request<Snapshot & { libraries: LibraryState }>("/registry", "PUT", { runes, revision: registry.revision });
  registry = result;
  libraries = result.libraries;
}

export function spellDependents(runeId: string) {
  return registry.spellDependents?.[runeId] ?? [];
}

export function isPermanentLibrary(key: string) {
  return libraries[key]?.revision !== undefined;
}

const libraryJSON = new WeakMap<SavedRecord[], string>();

export function readSavedLibrary(key: string) {
  const shared = libraries[key];
  if (shared?.revision !== undefined) {
    const cached = libraryJSON.get(shared.records);
    if (cached !== undefined) return cached;
    const json = JSON.stringify(shared.records);
    libraryJSON.set(shared.records, json);
    return json;
  }
  if (key !== SPELL_REGISTRY_KEY) return localStorage.getItem(key);
  const raw = typeof localStorage === "undefined" ? "[]" : localStorage.getItem(legacySpellBackupKey) ?? localStorage.getItem(key) ?? "[]";
  let local: SavedRecord[] = [];
  try { local = JSON.parse(raw); } catch { /* A corrupt local import cannot hide the server library. */ }
  const ids = new Set(shared?.records.map(record => record.id));
  return JSON.stringify([...(shared?.records ?? []), ...(Array.isArray(local) ? local : []).filter(record => record && !ids.has(record.id))]);
}

export async function writeSavedLibraries(changes: { key: string; after: string }[], runes?: Rune[]) {
  const serverChanges = changes.filter(change => isPermanentLibrary(change.key)).map(change => ({
    key: change.key, revision: libraries[change.key].revision, records: JSON.parse(change.after),
  }));
  if (serverChanges.length || (runes && registry.revision !== undefined)) {
    const result = await request<{ libraries: LibraryState; registry: Snapshot }>("/library", "PUT", {
      changes: serverChanges,
      ...(runes ? { runeUpdate: { revision: registry.revision, runes } } : {}),
    });
    libraries = result.libraries;
    registry = result.registry;
  } else if (runes) {
    await replaceRuneRegistry(runes);
  }
  for (const change of changes) {
    if (isPermanentLibrary(change.key)) continue;
    browserLibraryStorage.setItem(change.key, change.after);
  }
}

export const browserLibraryStorage = {
  getItem: (key: string) => key === RUNE_STORAGE_KEY ? currentRuneJSON() : readSavedLibrary(key),
  setItem: (key: string, value: string) => {
    if (isPermanentLibrary(key)) throw new Error("Use the server to update this library.");
    if (key === SPELL_REGISTRY_KEY) {
      const shared = new Set(libraries[key]?.records.map(record => record.id));
      const records: SavedRecord[] = JSON.parse(value);
      localStorage.setItem(legacySpellBackupKey, JSON.stringify(records.filter(record => !shared.has(record.id))));
    } else localStorage.setItem(key, value);
  },
  removeItem: (key: string) => localStorage.removeItem(key === SPELL_REGISTRY_KEY ? legacySpellBackupKey : key),
};
export async function readResearch() {
  return (await request<{ records: ResearchRecord[] }>("/research")).records;
}

export async function updateResearch(action: ResearchAction) {
  const result = await request<{ records: ResearchRecord[]; libraries?: LibraryState }>("/research", "POST", action);
  if (result.libraries) libraries = result.libraries;
  return result.records;
}

export async function readPublishedDiscovery(id: string) {
  const publicLibraries = await request<LibraryState>("/library/public");
  return publicLibraries[SPELL_REGISTRY_KEY]?.records.find(record => record.id === id) as RegisteredSpell | undefined;
}
