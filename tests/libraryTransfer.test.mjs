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
  applyLibraryImport, exportLibrary, loadSpellbooks, parseLibrary, planLibraryImport, saveSpellbook, sigilLibraryKey,
} = await import("../src/engine/libraryTransfer.ts");
const { inscriptionKey } = await import("../src/engine/inscription.ts");
const { RUNE_STORAGE_KEY } = await import("../src/engine/runes.ts");
const { SPELL_REGISTRY_KEY } = await import("../src/engine/spellRecognition.ts");
const { castingCircleLayout } = await import("../src/engine/castingCircleLayout.ts");
const { addActiveSpell, changePreparedQuantity, endActiveSpell, groupPreparedSpells, loadActiveSpells, loadCastHistory, loadPreparedSpells, prepareSpell, redeemPreparedGrant, castInstantSpell, consumePreparedSpell, refillInk, remainingInk, wasDraftPrepared } = await import("../src/engine/preparedSpells.ts");
const { openRegisteredInscription, replaceRegisteredInscription } = await import("../src/engine/registeredDraft.ts");
const { castingLimits, complexityIssue } = await import("../src/engine/castingPolicy.ts");
const { exportGrimoireSpells, issuePreparedGrant, parsePreparedGrant, parseGrimoireSpells, mergeGrimoireReferences, GRIMOIRE_REFERENCE_KEY } = await import("../src/engine/grimoireTransfer.ts");
const { migratePreviousStorage, previousLibraryFormat } = await import("../src/settings/storageMigration.ts");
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
  "euclidia.submissions.v1": [{ id: "submission-1", name: "Steam", status: "Approved" }],
  "euclidia.game.v1": { setting: true },
  "euclidia.dmWorkshopSpellDraft.v1": { parts: [] },
});
const parsedExport = (store, kind, scope) => parseLibrary(JSON.stringify(exportLibrary(store, kind, scope)));
const get = (store, key) => JSON.parse(store.getItem(key));

test("combined export and clean-store import preserve library records and graph relationships", () => {
  const exported = parsedExport(source(), "all");
  assert.deepEqual(Object.keys(exported).sort(), ["coordinateSystem", "format", "kind", "runes", "schemaVersion", "sigils", "spells"]);
  const destination = makeStore({ "euclidia.game.v1": { destination: true } });
  const plan = planLibraryImport(destination, exported);
  assert.equal(destination.getItem(RUNE_STORAGE_KEY), null);
  assert.equal(plan.summary.length, 4);
  applyLibraryImport(destination, plan);
  assert.deepEqual(get(destination, RUNE_STORAGE_KEY), [rune]);
  assert.deepEqual(get(destination, sigilLibraryKey("dm")), [sigil]);
  assert.deepEqual(get(destination, sigilLibraryKey("player")), [separatePlayerSigil]);
  assert.deepEqual(get(destination, SPELL_REGISTRY_KEY), [spell]);
  assert.equal(inscriptionKey(get(destination, SPELL_REGISTRY_KEY)[0].inscription), inscriptionKey(inscription));
  assert.deepEqual(get(destination, "euclidia.game.v1"), { destination: true });
  assert.equal(destination.getItem("euclidia.submissions.v1"), null);
  assert.equal(destination.getItem("euclidia.dmWorkshopSpellDraft.v1"), null);
  assert.equal(planLibraryImport(destination, exported).changes.length, 0);
});

test("published books share only their referenced spells and preserve book and entry lore", () => {
  const gm = source();
  gm.setItem(SPELL_REGISTRY_KEY, JSON.stringify([spell, { ...spell, id: "unrelated", name: "Private Spell" }]));
  const draft = {
    id: "book-1", name: "The Steam Atlas", lore: "Collected experiments from the foundry.", revision: 0, published: false,
    entries: [{ spellId: spell.id, lore: "Invented to signal across the harbor." }],
  };
  const saved = saveSpellbook(gm, draft);
  assert.throws(() => exportLibrary(gm, "books"), /Publish a spellbook/);
  const published = saveSpellbook(gm, { ...saved, published: true });
  saveSpellbook(gm, { ...draft, id: "draft-only", name: "Private Book" });
  const exported = parsedExport(gm, "books");
  assert.deepEqual(exported.books, [published]);
  assert.deepEqual(exported.spells, [spell]);
  assert.deepEqual(exported.runes, []);
  assert.equal(exported.sigils, undefined);
  assert.deepEqual(parsedExport(gm, "all").books, [published]);
  const player = makeStore();
  applyLibraryImport(player, planLibraryImport(player, exported, "player"));
  assert.deepEqual(loadSpellbooks(player), [published]);
  assert.deepEqual(get(player, SPELL_REGISTRY_KEY), [spell]);
  assert.equal(planLibraryImport(player, exported, "player").changes.length, 0);

  const edition = saveSpellbook(gm, { ...published, lore: "Revised introduction." });
  const update = planLibraryImport(player, parsedExport(gm, "books"), "player");
  assert.equal(update.summary.find(row => row.label === "Spellbooks").updated, 1);
  applyLibraryImport(player, update);
  assert.deepEqual(loadSpellbooks(player), [edition]);
  assert.throws(() => planLibraryImport(player, exported, "player"), /Spellbooks ID conflict/);
});

test("books reject unavailable spell references and a stale editor cannot overwrite saved lore", () => {
  const gm = source();
  const draft = { id: "book-2", name: "Foundry Recipes", lore: "", revision: 0, published: true,
    entries: [{ spellId: spell.id, lore: "" }] };
  assert.throws(() => saveSpellbook(gm, { ...draft, entries: [{ spellId: "unknown", lore: "" }] }), /missing or inactive/);
  const saved = saveSpellbook(gm, draft);
  assert.throws(() => saveSpellbook(gm, draft), /book changed/);
  assert.deepEqual(loadSpellbooks(gm), [saved]);
  const exported = parsedExport(gm, "books");
  assert.throws(() => parseLibrary(JSON.stringify({ ...exported, spells: [] })), /missing or inactive/);
});

test("player imports place shared sigils in the player Lab and reject conflicting copies", () => {
  const exported = parsedExport(source(), "all");
  const destination = makeStore();
  assert.throws(() => planLibraryImport(destination, exported, "player"), /Player sigil ID conflict/);
  assert.equal(destination.getItem(RUNE_STORAGE_KEY), null);

  exported.sigils.player = [exported.sigils.dm[0], { ...exported.sigils.player[0], id: "player-steam" }];
  applyLibraryImport(destination, planLibraryImport(destination, exported, "player"));
  assert.deepEqual(get(destination, sigilLibraryKey("player")).map(item => item.id), ["steam", "player-steam"]);
  assert.equal(destination.getItem(sigilLibraryKey("dm")), null);
  assert.deepEqual(get(destination, SPELL_REGISTRY_KEY), [spell]);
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
    "euclidia.submissions.v1": [{ name: spell.name, status: "Approved" }],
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

  const six = castingCircleLayout(Array.from({ length: 6 }, (_, index) => ({ id: String(index) })));
  const crowded = six.route({ id: "1", target: "5" }, { id: "5", target: "1" }, 3);
  const arrowheads = crowded.arrowPath.trim().split(/\s*M/).filter(Boolean);
  assert.equal(arrowheads.length, 3);
  for (const head of arrowheads) {
    const points = head.split("L").map(point => point.trim().split(" ").map(Number));
    const [[leftX, leftY], [tipX, tipY]] = points;
    assert.ok(Math.abs(Math.hypot(leftX - tipX, leftY - tipY) - Math.hypot(5, 4)) < 1e-6);
    for (const [x, y] of points) {
      assert.ok(six.positioned.every(sigil => Math.hypot(x - sigil.x, y - sigil.y) > six.radius));
    }
  }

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
  const copies = loadPreparedSpells(storage);
  assert.deepEqual(copies, [first, second].map((item, index) => ({ ...item, createdAt: copies[index].createdAt })));
  assert.ok(copies.every(copy => Number.isFinite(copy.createdAt)));
  assert.deepEqual(consumePreparedSpell(storage, first.id), copies[0]);
  assert.deepEqual(loadPreparedSpells(storage), [copies[1]]);
  assert.throws(() => consumePreparedSpell(storage, first.id), /no longer available/);
  assert.equal(wasDraftPrepared(storage, "draft-1"), true);
  assert.throws(() => prepareSpell(storage, "draft-1", first), /already saved/);
  assert.deepEqual(get(storage, SPELL_REGISTRY_KEY), [spell]);
});

test("ink is spent only when a prepared spell is successfully cast", () => {
  const storage = makeStore();
  const copy = { id: "copy-1", name: "Steam", inscription, manifestations: [], strokeColors: {}, inkCost: 150.25 };
  prepareSpell(storage, "draft-1", copy);
  assert.equal(remainingInk(storage, 300), 300);
  consumePreparedSpell(storage, copy.id, 300);
  assert.equal(remainingInk(storage, 300), 149.75);
  assert.equal(loadPreparedSpells(storage).length, 0);

  prepareSpell(storage, "draft-2", { ...copy, id: "copy-2" });
  assert.equal(remainingInk(storage, 300), 149.75);
  assert.throws(() => consumePreparedSpell(storage, "copy-2", 300), /Not enough ink/);
  assert.equal(remainingInk(storage, 300), 149.75);
  assert.equal(loadPreparedSpells(storage).length, 1);
});

test("the character sheet shares cast ink and tracks lasting spells without tracking instant casts", () => {
  const storage = makeStore();
  const copy = { id: "ward", name: "Ward", inscription: { ...inscription, time: 1 }, manifestations: [], strokeColors: {}, inkCost: 80 };
  prepareSpell(storage, "ward-draft", copy);
  prepareSpell(storage, "blink-draft", { ...copy, id: "blink", name: "Blink", inscription: { ...inscription, time: 0 } });
  consumePreparedSpell(storage, "ward", 200);
  consumePreparedSpell(storage, "blink", 200);
  assert.equal(remainingInk(storage, 200), 40);
  assert.deepEqual(loadActiveSpells(storage), [{ id: "ward", name: "Ward", duration: "1 round" }]);
  addActiveSpell(storage, "Invisibility", "1 hour");
  endActiveSpell(storage, "ward");
  refillInk(storage);
  assert.equal(remainingInk(storage, 200), 200);
  assert.deepEqual(loadActiveSpells(storage).map(spell => spell.name), ["Invisibility"]);
});

test("a failed prepare or cast write leaves the prepared library unchanged", () => {
  const storage = makeStore();
  const prepared = { id: "prepared-1", name: "Steam", inscription, manifestations: [], strokeColors: {} };
  const blocked = { ...storage, setItem() { throw new Error("Storage is full"); } };
  assert.throws(() => prepareSpell(blocked, "draft-1", prepared), /Storage is full/);
  assert.equal(wasDraftPrepared(storage, "draft-1"), false);
  prepareSpell(storage, "draft-1", prepared);
  assert.throws(() => consumePreparedSpell(blocked, prepared.id), /Storage is full/);
  const [stored] = loadPreparedSpells(storage);
  assert.deepEqual(stored, { ...prepared, createdAt: stored.createdAt });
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

test("spell identity follows the directed staged graph regardless of sigil slots", () => {
  const staged = {
    ...inscription,
    parts: [...inscription.parts, { id: "c", sigil: { ...sigil, strokes: [[{ x: 0, y: 0 }, { x: 0, y: 1 }]] } }],
    links: [
      { ...inscription.links[0], stage: 1 },
      { a: { id: "c" }, b: { id: "b" }, kind: "application", stage: 2 },
    ],
  };
  const mirrored = { ...staged, parts: [staged.parts[0], staged.parts[2], staged.parts[1]] };
  assert.equal(inscriptionKey(staged), inscriptionKey(mirrored));
  const [first, second] = staged.links;
  assert.notEqual(inscriptionKey(staged), inscriptionKey({ ...staged, links: [first, { ...second, stage: 1 }] }));
  assert.notEqual(inscriptionKey(staged), inscriptionKey({ ...staged, links: [first, { ...second, a: second.b, b: second.a }] }));
  assert.notEqual(inscriptionKey(staged), inscriptionKey({ ...staged, angle: 90 }));
  assert.equal(inscriptionKey(inscription), inscriptionKey({ ...inscription, links: [{ ...first, stage: 0 }] }));
  const store = source();
  store.setItem(SPELL_REGISTRY_KEY, JSON.stringify([{ ...spell, inscription: staged }]));
  const imported = parsedExport(store, "spells").spells[0].inscription;
  assert.deepEqual(imported.links.map(link => link.stage), [1, 2]);
  assert.deepEqual(openRegisteredInscription(imported).links.map(link => link.stage), [1, 2]);
});

test("prepared spell summaries upgrade old displacement distances once", () => {
  const first = { id: "prepared-1", name: "Steam", inscription,
    manifestations: ["Steam ? Origin 60 ft away ? Travel 20 ft"], strokeColors: {} };
  const storage = makeStore({
    "euclidia.preparedSpells.v1": { version: 1, spells: [first], savedDrafts: ["draft-1"] },
  });
  const [updated] = loadPreparedSpells(storage);
  assert.equal(updated.manifestations[0], "Steam ? Origin 30 ft away ? Travel 10 ft");
  prepareSpell(storage, "draft-2", { ...updated, id: "prepared-2" });
  assert.equal(consumePreparedSpell(storage, first.id).manifestations[0], updated.manifestations[0]);
  assert.equal(loadPreparedSpells(storage)[0].manifestations[0], updated.manifestations[0]);
});

test("prepared quantity respects the GM setting and casts consume one copy", () => {
  const storage = makeStore();
  const spell = { id: "original", name: "Steam", notes: "Remember the aperture", inscription, manifestations: ["Steam"], strokeColors: {} };
  prepareSpell(storage, "draft", spell);
  assert.throws(() => changePreparedQuantity(storage, spell.id, 1, false), /disabled/);
  changePreparedQuantity(storage, spell.id, 1, true);
  changePreparedQuantity(storage, spell.id, 1, true);
  assert.equal(groupPreparedSpells(loadPreparedSpells(storage))[0].quantity, 3);
  assert.throws(() => consumePreparedSpell(storage, spell.id, 0), /Not enough ink/);
  assert.deepEqual(loadCastHistory(storage), []);
  changePreparedQuantity(storage, spell.id, -1, true);
  assert.equal(consumePreparedSpell(storage, spell.id).id, spell.id);
  changePreparedQuantity(storage, spell.id, -1, true);
  const [remaining] = groupPreparedSpells(loadPreparedSpells(storage));
  assert.equal(remaining.id, spell.id);
  assert.equal(remaining.quantity, 1);
  assert.equal(remaining.spell.notes, spell.notes);
  assert.deepEqual(remaining.spell.inscription, inscription);
  consumePreparedSpell(storage, remaining.spell.id);
  assert.deepEqual(loadPreparedSpells(storage), []);
  assert.equal(loadCastHistory(storage).length, 2);
  assert.equal(loadCastHistory(storage)[0].name, "Steam");
});

test("Grimoire files transfer reference pages without adding prepared copies", () => {
  const prepared = { id: "original", name: "Steam", notes: "Open the aperture", inscription, manifestations: ["Steam"], strokeColors: {} };
  const file = exportGrimoireSpells([prepared, { ...prepared, id: "copy", copyOf: "original" }], []);
  assert.equal(file.spells.length, 1);
  const references = parseGrimoireSpells(JSON.stringify(file));
  const store = makeStore();
  assert.equal(mergeGrimoireReferences(store, references), 1);
  assert.equal(mergeGrimoireReferences(store, references), 0);
  assert.equal(get(store, GRIMOIRE_REFERENCE_KEY)[0].notes, "Open the aperture");
  assert.equal(inscriptionKey(get(store, GRIMOIRE_REFERENCE_KEY)[0].inscription), inscriptionKey(inscription));
  assert.deepEqual(loadPreparedSpells(store), []);
  assert.throws(() => mergeGrimoireReferences(store, [{ ...references[0], notes: "Other notes" }]), /conflicts/);
  assert.equal(parseGrimoireSpells(JSON.stringify(exportLibrary(source(), "spells")))[0].name, spell.name);
});

test("casting limits follow the role, mode, and highest numbered stage", () => {
  const drawing = {
    ...inscription,
    parts: Array.from({ length: 7 }, (_, index) => ({ ...inscription.parts[0], id: String(index) })),
    links: [{ a: { id: "0" }, b: { id: "1" }, kind: "application", stage: 7 }],
  };
  assert.equal(complexityIssue(drawing, castingLimits("gm", "lab", undefined, 1)), undefined);
  for (const mode of ["lab", "preparation", "instant"]) {
    assert.match(complexityIssue(drawing, castingLimits("player", mode, 99)), /5 sigils/);
  }
  const fiveSigils = { ...drawing, parts: drawing.parts.slice(0, 5) };
  assert.match(complexityIssue(fiveSigils, castingLimits("player", "preparation", 1)), /stage/);
  const unmarked = { ...fiveSigils, links: [{ ...drawing.links[0], stage: 0 }] };
  assert.equal(complexityIssue(unmarked, castingLimits("player", "preparation", 1)), undefined);
  assert.match(complexityIssue(unmarked, castingLimits("player", "instant", 2)), /2 sigils/);
  assert.equal(castingLimits("player", "instant", 0).sigils, 1);
  assert.equal(castingLimits("player", "instant", 99).sigils, 5);
  const existing = { ...spell, inscription: drawing };
  assert.equal(replaceRegisteredInscription([existing], existing.id, inscriptionKey(drawing), drawing, [])[0].inscription.parts.length, 7);
  const stageEight = { ...drawing, links: [{ ...drawing.links[0], stage: 8 }] };
  assert.throws(() => replaceRegisteredInscription([existing], existing.id, inscriptionKey(drawing), stageEight, []), /stage/);
});

test("the configured player stage limit applies to preparation, duplication, and casting", () => {
  const storage = makeStore();
  const drawing = { ...inscription, links: [{ ...inscription.links[0], stage: 3 }] };
  const item = { id: "staged", name: "Staged", inscription: drawing, inkCost: 50, manifestations: [], strokeColors: {} };
  prepareSpell(storage, "prior", item);
  storage.setItem("euclidia.game.v1", JSON.stringify({ playerConnectionStageLimit: 2 }));
  assert.throws(() => prepareSpell(storage, "new", { ...item, id: "new" }), /stages 1 through 2/);
  assert.throws(() => changePreparedQuantity(storage, item.id, 1, true), /stages 1 through 2/);
  assert.throws(() => consumePreparedSpell(storage, item.id), /stages 1 through 2/);
  assert.equal(loadPreparedSpells(storage).length, 1);
});

test("an imported GM inscription remains a reference and legacy prepared copies cannot bypass limits", () => {
  const drawing = {
    ...inscription,
    parts: Array.from({ length: 7 }, (_, index) => ({ ...inscription.parts[0], id: String(index) })),
    links: [{ a: { id: "0" }, b: { id: "1" }, kind: "application", stage: 5 }],
  };
  const item = { id: "advanced", name: "Advanced", inscription: drawing, inkCost: 50, manifestations: [], strokeColors: {} };
  const registryStorage = source();
  registryStorage.setItem(SPELL_REGISTRY_KEY, JSON.stringify([{ ...spell, inscription: drawing }]));
  const exported = exportLibrary(registryStorage, "spells");
  const [reference] = parseGrimoireSpells(JSON.stringify(exported));
  assert.equal(reference.inscription.parts.length, 7);
  assert.equal(reference.inscription.links[0].stage, 5);

  const storage = makeStore();
  assert.equal(mergeGrimoireReferences(storage, [reference]), 1);
  assert.throws(() => prepareSpell(storage, "advanced-draft", item), /5 sigils/);
  assert.throws(() => prepareSpell(storage, "advanced-stage", {
    ...item, inscription: { ...drawing, parts: drawing.parts.slice(0, 5) },
  }), /stage/);
  assert.deepEqual(loadPreparedSpells(storage), []);
  const key = "euclidia.preparedSpells.v1";
  storage.setItem(key, JSON.stringify({ version: 1, spells: [item], savedDrafts: [] }));
  const previous = storage.getItem(key);
  assert.throws(() => consumePreparedSpell(storage, item.id), /5 sigils/);
  assert.throws(() => changePreparedQuantity(storage, item.id, 1, true), /5 sigils/);
  assert.equal(storage.getItem(key), previous);
});

test("the rebrand preserves existing local records and recognizes old library exports", () => {
  const oldPrefix = previousLibraryFormat("").slice(0, -1);
  const oldRunes = oldPrefix + ".sigils.v1";
  const oldSpells = oldPrefix + ".spellRegistry.v1";
  const storage = makeStore({ [oldRunes]: [rune], [oldSpells]: [spell], [SPELL_REGISTRY_KEY]: [] });
  const keys = [oldRunes, oldSpells, SPELL_REGISTRY_KEY];
  const migrationStorage = { ...storage, length: keys.length, key: index => keys[index] ?? null };
  migratePreviousStorage(migrationStorage);
  assert.deepEqual(get(storage, RUNE_STORAGE_KEY), [rune]);
  assert.deepEqual(get(storage, SPELL_REGISTRY_KEY), []);
  storage.removeItem(RUNE_STORAGE_KEY);
  migratePreviousStorage(migrationStorage);
  assert.equal(storage.getItem(RUNE_STORAGE_KEY), null);
  const library = exportLibrary(source(), "spells");
  assert.equal(parseLibrary(JSON.stringify({ ...library, format: previousLibraryFormat("magical-library") })).spells[0].id, spell.id);
  const notebook = exportGrimoireSpells([], [{ id: spell.id, name: spell.name, description: spell.description, inscription }]);
  assert.equal(parseGrimoireSpells(JSON.stringify({ ...notebook, format: previousLibraryFormat("grimoire-spells") }))[0].id, spell.id);
});

test("instant casting spends ink without changing prepared copies and rejects over-limit casts", () => {
  const storage = makeStore();
  const spell = { id: "instant", name: "Steam", inscription, manifestations: [], strokeColors: {}, inkCost: 150.25 };
  prepareSpell(storage, "prepared-draft", { ...spell, id: "prepared" });
  const tooMany = { ...spell, inscription: { ...inscription, parts: [...inscription.parts, ...inscription.parts] } };
  assert.throws(() => castInstantSpell(storage, tooMany, 300, 1, 3), /limit of 1 sigils/);
  assert.throws(() => castInstantSpell(storage, spell, 100, 5, 3), /Not enough ink/);
  assert.equal(remainingInk(storage, 300), 300);
  assert.equal(loadCastHistory(storage).length, 0);
  castInstantSpell(storage, spell, 300, 5, 3);
  assert.equal(remainingInk(storage, 300), 149.75);
  assert.equal(loadPreparedSpells(storage)[0].id, "prepared");
  assert.equal(loadCastHistory(storage)[0].id, "instant");
});

test("GM-issued copies are redeemable once, cast without ink, and cannot be duplicated", () => {
  const storage = makeStore();
  const file = issuePreparedGrant({ id: "steam", name: "Steam", description: "Steam rises.", inscription }, 2);
  const grant = parsePreparedGrant(JSON.stringify(file));
  assert.equal(redeemPreparedGrant(storage, grant), 2);
  const stack = groupPreparedSpells(loadPreparedSpells(storage))[0];
  assert.equal(stack.quantity, 2);
  assert.throws(() => changePreparedQuantity(storage, stack.id, 1, true), /cannot be duplicated/);
  for (const copy of loadPreparedSpells(storage)) consumePreparedSpell(storage, copy.id, 0);
  assert.equal(loadPreparedSpells(storage).length, 0);
  assert.equal(loadCastHistory(storage)[0].inkCost, 0);
  assert.equal(redeemPreparedGrant(storage, grant), 0);
});

test("Great Rune intrinsic energy round-trips with the original identity and geometry", () => {
  const greatRune = { ...rune, tier: "Great", intrinsicEnergy: 2.5 };
  const original = makeStore({ [RUNE_STORAGE_KEY]: [greatRune] });
  const destination = makeStore();
  applyLibraryImport(destination, planLibraryImport(destination, parsedExport(original, "all")));
  assert.deepEqual(get(destination, RUNE_STORAGE_KEY), [greatRune]);
});
