import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";

// Resolve the extensionless TypeScript imports used by the Vite application.
const hooks = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (context.parentURL?.endsWith(".ts") && /^\.\.?\//.test(specifier) && !/\.[cm]?[jt]s$/.test(specifier)) {
      return nextResolve(`${specifier}.ts`, context);
    }
    return nextResolve(specifier, context);
  },
});
const {
  applyLibraryImport, exportLibrary, parseLibrary, planLibraryImport, sigilLibraryKey,
} = await import("../src/engine/libraryTransfer.ts");
const { inscriptionKey } = await import("../src/engine/inscription.ts");
const { RUNE_STORAGE_KEY } = await import("../src/engine/runes.ts");
const { SPELL_REGISTRY_KEY } = await import("../src/engine/spellRecognition.ts");
const { castingCircleLayout } = await import("../src/engine/castingCircleLayout.ts");
const { loadPreparedSpells, prepareSpell, consumePreparedSpell, wasDraftPrepared } = await import("../src/engine/preparedSpells.ts");
const { openRegisteredInscription, replaceRegisteredInscription } = await import("../src/engine/registeredDraft.ts");
hooks.deregister();

const makeStore = (records = {}) => {
  const data = new Map(Object.entries(records).map(([key, value]) => [key, JSON.stringify(value)]));
  return {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: key => data.delete(key),
  };
};

const drawing = { diameter: 5, strokes: [[{ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }]] };
const rune = {
  ...drawing, id: "heat", name: "Heat", description: "Thermal flow", category: "Element",
  orientation: "Independent", temporalIndex: 0, active: false, glowColor: "#ABCDEF",
};
const sigil = { ...drawing, id: "steam", name: "Steam source", notes: "Custom notes", temporalIndex: 0, aperture: 0 };
const inscription = {
  parts: [{ id: "a", sigil, x: 40, y: 80 }, { id: "b", sigil: { ...sigil, id: "other" } }],
  links: [{ a: { id: "a", target: "b" }, b: { id: "b", target: "a" }, kind: "application" }],
  angle: 60, time: 3, family: "radial",
};
const spell = {
  id: "spell-1", name: "Steam", description: "A registered spell", active: true, source: "player",
  submissionId: "submission-1", rules: [], inscription,
};
const separatePlayerSigil = { ...sigil, name: "Player copy" };

const source = () => makeStore({
  [RUNE_STORAGE_KEY]: [rune],
  [sigilLibraryKey("dm")]: [sigil],
  [sigilLibraryKey("player")]: [separatePlayerSigil],
  [SPELL_REGISTRY_KEY]: [spell],
  "witchcraft.submissions.v1": [{ id: "submission-1", name: "Steam", status: "Approved" }],
  "witchcraft.game.v1": { setting: true },
  "witchcraft.dmWorkshopSpellDraft.v1": { parts: [] },
});
const parsedExport = (store, kind, scope) => parseLibrary(JSON.stringify(exportLibrary(store, kind, scope)));
const get = (store, key) => JSON.parse(store.getItem(key));

test("combined export and clean-store import preserve library records and graph relationships", () => {
  const exported = parsedExport(source(), "all");
  assert.deepEqual(Object.keys(exported).sort(), ["coordinateSystem", "format", "kind", "runes", "schemaVersion", "sigils", "spells"]);
  const destination = makeStore({ "witchcraft.game.v1": { destination: true } });
  const plan = planLibraryImport(destination, exported);
  assert.equal(destination.getItem(RUNE_STORAGE_KEY), null);
  assert.equal(plan.summary.length, 4);
  applyLibraryImport(destination, plan);
  assert.deepEqual(get(destination, RUNE_STORAGE_KEY), [rune]);
  assert.deepEqual(get(destination, sigilLibraryKey("dm")), [sigil]);
  assert.deepEqual(get(destination, sigilLibraryKey("player")), [separatePlayerSigil]);
  assert.deepEqual(get(destination, SPELL_REGISTRY_KEY), [spell]);
  assert.equal(inscriptionKey(get(destination, SPELL_REGISTRY_KEY)[0].inscription), inscriptionKey(inscription));
  assert.deepEqual(get(destination, "witchcraft.game.v1"), { destination: true });
  assert.equal(destination.getItem("witchcraft.submissions.v1"), null);
  assert.equal(destination.getItem("witchcraft.dmWorkshopSpellDraft.v1"), null);
  assert.equal(planLibraryImport(destination, exported).changes.length, 0);
});

test("individual sigil and spell files include rune dependencies and retain embedded sigils", () => {
  const destination = makeStore();
  const sigils = parsedExport(source(), "sigils", "dm");
  applyLibraryImport(destination, planLibraryImport(destination, sigils, "player"));
  assert.deepEqual(get(destination, RUNE_STORAGE_KEY), [rune]);
  assert.deepEqual(get(destination, sigilLibraryKey("player")), [sigil]);
  assert.equal(destination.getItem(sigilLibraryKey("dm")), null);

  const spells = parsedExport(source(), "spells");
  assert.equal(spells.sigils, undefined);
  assert.deepEqual(spells.runes, [rune]);
  applyLibraryImport(destination, planLibraryImport(destination, spells));
  assert.deepEqual(get(destination, SPELL_REGISTRY_KEY), [spell]);
});

test("old rune downloads and legacy authorship can be imported", () => {
  const legacy = parseLibrary(JSON.stringify({
    schemaVersion: 1, coordinateSystem: "polar", runes: [{ ...rune, resolvedGlowColor: "#ABCDEF" }],
  }));
  assert.deepEqual(legacy.runes, [rune]);

  const old = makeStore({
    [SPELL_REGISTRY_KEY]: [{ ...spell, source: undefined }],
    "witchcraft.submissions.v1": [{ name: spell.name, status: "Approved" }],
  });
  const exported = parsedExport(old, "spells");
  assert.equal(exported.spells[0].source, "player");
  assert.equal(planLibraryImport(old, exported).changes.length, 0);
});

test("merge appends new records and rejects duplicate IDs and conflicting saved records", () => {
  const destination = makeStore({ [RUNE_STORAGE_KEY]: [{ ...rune, id: "different" }] });
  const library = parsedExport(source(), "runes");
  applyLibraryImport(destination, planLibraryImport(destination, library));
  assert.deepEqual(get(destination, RUNE_STORAGE_KEY).map(item => item.id), ["different", rune.id]);
  assert.throws(() => planLibraryImport(destination, { ...library, runes: [rune, rune] }), /duplicate ID/);
  assert.throws(() => planLibraryImport(destination, { ...library, runes: [{ ...rune, active: true }] }), /ID conflict/);
  assert.deepEqual(get(destination, RUNE_STORAGE_KEY).map(item => item.active), [false, false]);
});

test("rejects conflicting spell names or canonical inscriptions before writing dependencies", () => {
  const exported = parsedExport(source(), "spells");
  const named = makeStore({ [SPELL_REGISTRY_KEY]: [{ ...spell, id: "another", inscription: undefined }] });
  const drawn = makeStore({ [SPELL_REGISTRY_KEY]: [{ ...spell, id: "another", name: "Different" }] });
  for (const destination of [named, drawn]) {
    assert.throws(() => planLibraryImport(destination, exported), /name or inscription/);
    assert.equal(destination.getItem(RUNE_STORAGE_KEY), null);
  }
});

test("rejects unsupported versions, malformed geometry, and dangling directional connections", () => {
  const exported = exportLibrary(source(), "all");
  for (const bad of [
    { ...exported, schemaVersion: 2 },
    { ...exported, coordinateSystem: "cartesian" },
    { ...exported, runes: [{ ...rune, strokes: [[{ x: "zero", y: 0 }]] }] },
    { ...exported, spells: [{ ...spell, inscription: { ...inscription, angle: 20 } }] },
    { ...exported, spells: [{ ...spell, inscription: { ...inscription, links: [{ a: { id: "a" }, b: { id: "missing" }, kind: "application" }] } }] },
  ]) assert.throws(() => parseLibrary(JSON.stringify(bad)));
});

test("stale preview cannot overwrite concurrent changes, including changed rune dependencies", () => {
  const destination = makeStore({ [RUNE_STORAGE_KEY]: [rune] });
  const plan = planLibraryImport(destination, parsedExport(source(), "all"));
  destination.setItem(RUNE_STORAGE_KEY, JSON.stringify([{ ...rune, description: "Edited while reviewing" }]));
  assert.throws(() => applyLibraryImport(destination, plan), /changed after the preview/);
  assert.equal(destination.getItem(SPELL_REGISTRY_KEY), null);
  assert.equal(get(destination, RUNE_STORAGE_KEY)[0].description, "Edited while reviewing");
});

test("a failed write rolls back earlier writes", () => {
  const storage = makeStore({ [RUNE_STORAGE_KEY]: [{ ...rune, id: "existing" }] });
  const destination = {
    ...storage,
    setItem(key, value) {
      if (key === SPELL_REGISTRY_KEY) throw new Error("Quota exceeded");
      storage.setItem(key, value);
    },
  };
  const plan = planLibraryImport(destination, parsedExport(source(), "all"));
  assert.throws(() => applyLibraryImport(destination, plan), /merge was reverted/);
  assert.deepEqual(get(destination, RUNE_STORAGE_KEY), [{ ...rune, id: "existing" }]);
  assert.equal(destination.getItem(sigilLibraryKey("dm")), null);
  assert.equal(destination.getItem(sigilLibraryKey("player")), null);
});

test("saved spell previews route adjacent sigils as arcs and center links as straight segments", () => {
  const routeBetween = (layout, from, to) => layout.route({ id: from, target: to }, { id: to, target: from });
  const two = castingCircleLayout([{ id: "force" }, { id: "heat" }]);
  const fireBolt = routeBetween(two, "force", "heat");
  assert.equal((fireBolt.path.match(/ A/g) ?? []).length, 2);
  assert.equal(fireBolt.length, routeBetween(two, "heat", "force").length);

  const seven = castingCircleLayout(Array.from({ length: 7 }, (_, index) => ({ id: String(index) })));
  assert.match(routeBetween(seven, "0", "1").path, / A/);
  assert.match(routeBetween(seven, "0", "6").path, / L/);
  assert.doesNotMatch(routeBetween(seven, "0", "6").path, / A/);
});

test("prepared copies are separate and casting consumes only the selected copy", () => {
  const storage = source();
  const first = { id: "prepared-1", name: "Steam", inscription, manifestations: ["Steam"], strokeColors: {} };
  const second = { ...first, id: "prepared-2" };
  prepareSpell(storage, "draft-1", first);
  assert.throws(() => prepareSpell(storage, "draft-1", second), /already saved/);
  prepareSpell(storage, "draft-2", second);
  assert.deepEqual(loadPreparedSpells(storage), [first, second]);
  assert.deepEqual(consumePreparedSpell(storage, first.id), first);
  assert.deepEqual(loadPreparedSpells(storage), [second]);
  assert.throws(() => consumePreparedSpell(storage, first.id), /no longer available/);
  assert.equal(wasDraftPrepared(storage, "draft-1"), true);
  assert.throws(() => prepareSpell(storage, "draft-1", first), /already saved/);
  assert.deepEqual(get(storage, SPELL_REGISTRY_KEY), [spell]);
});

test("a failed prepare or cast write leaves the prepared library unchanged", () => {
  const storage = makeStore();
  const prepared = { id: "prepared-1", name: "Steam", inscription, manifestations: [], strokeColors: {} };
  const blocked = { ...storage, setItem() { throw new Error("Storage is full"); } };
  assert.throws(() => prepareSpell(blocked, "draft-1", prepared), /Storage is full/);
  assert.equal(wasDraftPrepared(storage, "draft-1"), false);
  prepareSpell(storage, "draft-1", prepared);
  assert.throws(() => consumePreparedSpell(blocked, prepared.id), /Storage is full/);
  assert.deepEqual(loadPreparedSpells(storage), [prepared]);
});

test("opening a registered spell restores embedded drawings, links, geometry and timing", () => {
  const draft = openRegisteredInscription(inscription);
  assert.equal(inscriptionKey(draft), inscriptionKey(inscription));
  assert.deepEqual(draft.parts.map(part => part.id), ["a", "b"]);
  assert.deepEqual(draft.parts[0].sigil.strokes, inscription.parts[0].sigil.strokes);
  assert.equal(draft.links[0].a.target, "b");
  assert.equal(draft.links[0].b.target, "a");
  assert.equal(draft.angle, 60);
  assert.equal(draft.time, 3);
});

test("updating a registered inscription preserves its identity and current metadata", () => {
  const original = { ...spell, active: false, description: "Updated description" };
  const draft = openRegisteredInscription(inscription);
  const replacement = {
    ...draft.parts[0].sigil, id: "new-heat", strokes: [[{ x: 0, y: 0 }, { x: 0, y: -1 }]],
  };
  const edited = { ...draft, parts: [{ ...draft.parts[0], sigil: replacement }, draft.parts[1]] };
  const facts = [{ label: "Elements", key: "elements", value: "heat + water", op: "=" }];
  const [updated] = replaceRegisteredInscription([original], spell.id, inscriptionKey(inscription), edited, facts);
  assert.equal(updated.id, spell.id);
  assert.equal(updated.description, "Updated description");
  assert.equal(updated.active, false);
  assert.equal(updated.source, spell.source);
  assert.equal(updated.submissionId, spell.submissionId);
  assert.deepEqual(updated.inscription.links, draft.links);
  assert.deepEqual(updated.facts, facts);
  assert.notEqual(inscriptionKey(updated.inscription), inscriptionKey(inscription));
  assert.throws(() => replaceRegisteredInscription([updated], spell.id, inscriptionKey(inscription), edited, facts), /changed/);
  assert.throws(() => replaceRegisteredInscription([original, { ...updated, id: "another" }],
    spell.id, inscriptionKey(inscription), edited, facts), /another registered spell/);
});
