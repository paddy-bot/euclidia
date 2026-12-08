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
  applyLibraryImport, exportLibrary, loadSpellbooks, parseLibrary, planLibraryImport, saveSpellbook, isOrdinaryLibraryBook, seedIntroductoryBook, seedSpaceTextbook, seedVitalityTextbook, sigilLibraryKey,
} = await import("../src/engine/libraryTransfer.ts");
const { bookChapters, illustratedMagicBook, introductoryBook, legacyIntroductoryBook, moveBookItem } = await import("../src/engine/spellbookContent.ts");
const { generateMatrixPoints, SPELL_BORDER_RADIUS, SPELL_TEMPORAL_RADIUS } = await import("../src/engine/geometry.ts");
const { taperedTemporalPath, temporalLensArea, temporalLensWidth } = await import("../src/engine/temporalLensGeometry.ts");
const { preparedSpellInk } = await import("../src/engine/preparedSpells.ts");
const { migrateInkUnits } = await import("../src/settings/inkMigration.ts");
const { loadGameSettings } = await import("../src/settings/game.ts");
const { inscriptionKey } = await import("../src/engine/inscription.ts");
const { RUNE_STORAGE_KEY, loadRunes } = await import("../src/engine/runes.ts");
const { SPELL_REGISTRY_KEY } = await import("../src/engine/spellRecognition.ts");
const { activateMagic, advanceCampaign, newCampaignClock } = await import("../src/engine/campaignTime.ts");
const { castingCircleLayout } = await import("../src/engine/castingCircleLayout.ts");
const { advanceCampaignTime, loadActiveMagic, setCampaignPaused, addActiveSpell, changePreparedQuantity, endActiveSpell, groupPreparedSpells, loadActiveSpells, loadCastHistory, loadPreparedSpells, prepareSpell, redeemPreparedGrant, castInstantSpell, consumePreparedSpell, refillInk, remainingInk, wasDraftPrepared } = await import("../src/engine/preparedSpells.ts");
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
  const cost = preparedSpellInk(storage, copy);
  prepareSpell(storage, "draft-1", copy);
  assert.equal(remainingInk(storage, cost * 1.5), cost * 1.5);
  consumePreparedSpell(storage, copy.id, cost * 1.5);
  assert.ok(Math.abs(remainingInk(storage, cost * 1.5) - cost / 2) < 1e-10);
  assert.equal(loadPreparedSpells(storage).length, 0);
  prepareSpell(storage, "draft-2", { ...copy, id: "copy-2" });
  assert.throws(() => consumePreparedSpell(storage, "copy-2", cost * 1.5), /Not enough ink/);
  assert.ok(Math.abs(remainingInk(storage, cost * 1.5) - cost / 2) < 1e-10);
  assert.equal(loadPreparedSpells(storage).length, 1);
});

test("the character sheet tracks lasting and completed casts alongside untouched manual notes", () => {
  const storage = makeStore();
  const copy = { id: "ward", name: "Ward", inscription: { ...inscription, time: 1 }, manifestations: [], strokeColors: {}, inkCost: 80 };
  prepareSpell(storage, "ward-draft", copy);
  prepareSpell(storage, "blink-draft", { ...copy, id: "blink", name: "Blink", inscription: { ...inscription, time: 0 } });
  consumePreparedSpell(storage, "ward", 200);
  consumePreparedSpell(storage, "blink", 200);
  assert.equal(remainingInk(storage, 200), 200 - preparedSpellInk(storage, copy) - preparedSpellInk(storage, { ...copy, inscription: { ...inscription, time: 0 } }));
  assert.deepEqual(loadActiveMagic(storage).instances.map(({ spellId, status }) => [spellId, status]), [
    ["ward", "active"], ["blink", "completed"],
  ]);
  addActiveSpell(storage, "Invisibility", "1 hour");
  addActiveSpell(storage, "Manual Ward", "1 round");
  endActiveSpell(storage, loadActiveSpells(storage).find(spell => spell.name === "Manual Ward").id);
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
  assert.throws(() => castInstantSpell(storage, spell, 1, 5, 3), /Not enough ink/);
  assert.equal(remainingInk(storage, 300), 300);
  assert.equal(loadCastHistory(storage).length, 0);
  castInstantSpell(storage, spell, 300, 5, 3);
  assert.equal(remainingInk(storage, 300), 300 - preparedSpellInk(storage, spell));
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
  const greatRune = { ...rune, name: "Ember Script", elementId: "heat", magicalFamily: "Power", tier: "Great", intrinsicEnergy: 2.5 };
  const original = makeStore({ [RUNE_STORAGE_KEY]: [greatRune] });
  const destination = makeStore();
  applyLibraryImport(destination, planLibraryImport(destination, parsedExport(original, "all")));
  assert.deepEqual(get(destination, RUNE_STORAGE_KEY), [greatRune]);
});

test("explicit synthesis survives the editor and remains distinct from reciprocal applications", () => {
  const edge = { ...inscription.links[0], kind: "synthesis", stage: 2 };
  const pictured = { ...inscription, links: [edge] };
  const reciprocal = { ...pictured, links: [
    { ...edge, kind: "application" }, { ...edge, a: edge.b, b: edge.a, kind: "application" },
  ] };
  assert.notEqual(inscriptionKey(pictured), inscriptionKey(reciprocal));
  assert.equal(inscriptionKey(pictured), inscriptionKey({ ...pictured, links: [{ ...edge, a: edge.b, b: edge.a }] }));
  assert.deepEqual(openRegisteredInscription(pictured).links.map(link => [link.kind, link.stage]), [["synthesis", 2]]);
});

test("the introductory textbook seeds once and preserves edits and older spellbooks", () => {
  const store = source();
  const legacy = saveSpellbook(store, {
    id: "legacy-book", name: "Original Spellbook", lore: "Original lore", revision: 0, published: true,
    entries: [{ spellId: spell.id, lore: "Annotated inscription" }],
  });
  seedIntroductoryBook(store);
  const seed = loadSpellbooks(store).find(book => book.id === introductoryBook().id);
  assert.equal(seed.chapters.length, 12);
  assert.equal(seed.author, "Euclid");
  assert.equal(seed.subtitle, "Theory and the Art of Inscription");
  assert.equal(seed.volume, 1);
  assert.equal(seed.name, "Fundamental Laws of Magic");
  assert.ok(seed.chapters.every(chapter => ["heading", "paragraph", "equation", "illustration"].every(type =>
    chapter.blocks.some(block => block.type === type))));
  const edited = saveSpellbook(store, { ...seed, lore: "Edited introduction" });
  seedIntroductoryBook(store);
  assert.deepEqual(loadSpellbooks(store), [legacy, edited]);
  assert.deepEqual(bookChapters(legacy)[0].blocks, [
    { id: spell.id, type: "spell", referenceId: spell.id, text: "Annotated inscription" },
  ]);
});

test("ordered textbook chapters, equations and inscription references round-trip with dependencies", () => {
  const store = source();
  store.setItem(RUNE_STORAGE_KEY, JSON.stringify([{ ...rune, active: true }]));
  const first = { id: "first", title: "Inscription", blocks: [
    { id: "title", type: "heading", text: "The energy law" },
    { id: "equation", type: "equation", text: String.raw`\varepsilon = \nu + \alpha - \beta` },
    { id: "rune", type: "rune", referenceId: rune.id, text: "Registered rune" },
  ] };
  const second = { id: "second", title: "Practice", blocks: [
    { id: "spell", type: "spell", referenceId: spell.id, text: "Registered inscription" },
    { id: "divider", type: "divider" },
    { id: "note", type: "research", text: "Notes" },
    { id: "quote", type: "quotation", text: "Quote" },
    { id: "paragraph", type: "paragraph", text: "Paragraph" },
  ] };
  const ordered = moveBookItem([first, second], 1, -1);
  ordered[0] = { ...ordered[0], blocks: moveBookItem(ordered[0].blocks, 0, 1) };
  assert.equal(second.blocks[0].id, "spell");
  const saved = saveSpellbook(store, {
    id: "textbook", name: "Textbook", subtitle: "Volume II", author: "Scribe", volume: 2,
    cover: { color: "#223344", emblem: "triangle" }, lore: "", revision: 0, published: true, entries: [],
    chapters: ordered,
  });
  const exported = parsedExport(store, "books");
  assert.deepEqual(exported.books, [saved]);
  assert.deepEqual(exported.runes.map(item => item.id), [rune.id]);
  assert.deepEqual(exported.spells.map(item => item.id), [spell.id]);
  store.setItem(RUNE_STORAGE_KEY, JSON.stringify([{ ...rune, active: false }]));
  assert.throws(() => parsedExport(store, "books"), /inactive rune/);
  assert.throws(() => parseLibrary(JSON.stringify({ ...exported, runes: [] })), /missing registered rune/);
  const recipient = makeStore();
  applyLibraryImport(recipient, planLibraryImport(recipient, exported, "player"));
  assert.deepEqual(loadSpellbooks(recipient), [saved]);
  assert.deepEqual(loadSpellbooks(recipient)[0].chapters.map(chapter => chapter.id), ["second", "first"]);
  assert.deepEqual(loadSpellbooks(recipient)[0].chapters[0].blocks.map(block => block.id), ["divider", "spell", "note", "quote", "paragraph"]);
  assert.throws(() => saveSpellbook(store, { ...saved, chapters: [first, first] }), /chapters/);
});

test("aperture mode is explicit in new exports, grants and prepared copies, and legacy keys stay stable", () => {
  const area = { ...inscription, apertureConservation: "area" };
  const radius = { ...inscription, apertureConservation: "radius" };
  assert.equal(inscriptionKey(inscription), inscriptionKey(area));
  assert.notEqual(inscriptionKey(radius), inscriptionKey(area));
  assert.equal(openRegisteredInscription(inscription).apertureConservation, "area");
  assert.equal(openRegisteredInscription(radius).apertureConservation, "radius");
  const store = source();
  const areaExport = parsedExport(store, "spells");
  areaExport.spells[0].inscription.apertureConservation = "area";
  assert.equal(planLibraryImport(store, areaExport).changes.length, 0);
  store.setItem(SPELL_REGISTRY_KEY, JSON.stringify([{ ...spell, inscription: radius }]));
  const exported = parsedExport(store, "spells");
  assert.deepEqual(exported.spells[0].inscription, radius);
  const imported = makeStore();
  applyLibraryImport(imported, planLibraryImport(imported, exported));
  assert.deepEqual(get(imported, SPELL_REGISTRY_KEY)[0].inscription, radius);
  assert.throws(() => parseLibrary(JSON.stringify({
    ...exported, spells: [{ ...spell, inscription: { ...radius, apertureConservation: "unknown" } }],
  })), /apertureConservation/);
  const grant = parsePreparedGrant(JSON.stringify(issuePreparedGrant({ ...spell, inscription: radius }, 1)));
  assert.equal(grant.spell.inscription.apertureConservation, "radius");
  const prepared = { id: "counterclockwise", name: "Counterclockwise", inscription: radius, manifestations: [], strokeColors: {} };
  prepareSpell(imported, "radius-draft", prepared);
  assert.deepEqual(loadPreparedSpells(imported)[0].inscription, radius);
});


test("legacy signedness flags are ignored without losing rune geometry or metadata", () => {
  const originalRune = { ...rune, name: "Custom Arcana", magicalFamily: "Influence", tier: "Great", intrinsicEnergy: -2.5 };
  const legacy = makeStore({ [RUNE_STORAGE_KEY]: [{ ...originalRune, canGoNegative: false }] });
  assert.deepEqual(loadRunes(legacy), [originalRune]);
  const destination = makeStore();
  applyLibraryImport(destination, planLibraryImport(destination, parsedExport(legacy, "all")));
  assert.deepEqual(get(destination, RUNE_STORAGE_KEY), [originalRune]);
});

test("a delayed cast persists its countdown and starts duration only on manifestation", () => {
  const storage = makeStore();
  const frozen = { ids: ["water"], material: "Water", thermal: { water: { ice: .5 } } };
  const delayed = { id: "delayed", name: "Cooling", inscription: { ...inscription, time: 5 }, manifestations: [], strokeColors: {}, inkCost: 3 };
  const instant = { ...delayed, id: "immediate", inscription: { ...inscription, time: 2 } };
  castInstantSpell(storage, delayed, 300, 5, 3, { castingSeconds: 20, witch: "Ada", plannedState: [frozen] });
  castInstantSpell(storage, instant, 300, 5, 3);
  assert.equal(remainingInk(storage, 300), 300 - preparedSpellInk(storage, delayed) - preparedSpellInk(storage, instant));
  let [casting, active] = loadActiveMagic(storage).instances;
  assert.equal(casting.status, "casting");
  assert.deepEqual(casting.currentState, []);
  assert.equal(active.status, "active");
  setCampaignPaused(storage, true);
  assert.throws(() => advanceCampaignTime(storage, { amount: 30, unit: "seconds" }), /Resume/);
  setCampaignPaused(storage, false);
  advanceCampaignTime(storage, { amount: 10, unit: "seconds" });
  assert.equal(loadActiveMagic(storage).instances[0].castingElapsed, 10);
  advanceCampaignTime(storage, { amount: 30, unit: "seconds" });
  [casting, active] = loadActiveMagic(storage).instances;
  assert.equal(casting.status, "active");
  assert.equal(casting.manifestedAt.seconds, 20);
  assert.equal(casting.manifestationElapsed, 20);
  assert.equal(active.manifestationElapsed, 0);
  advanceCampaignTime(storage, { amount: 2, unit: "rounds" });
  assert.equal(loadActiveMagic(storage).instances[1].status, "completed");
  advanceCampaignTime(storage, { amount: 90, unit: "seconds" });
  const completed = loadActiveMagic(storage).instances[0];
  assert.equal(completed.status, "completed");
  assert.equal(completed.endedAt.seconds, 80);
  assert.equal(completed.physicalResult[0].thermal.water.ice, .5);
  assert.equal(completed.applications, 0);
  assert.equal(remainingInk(storage, 300), 300 - preparedSpellInk(storage, delayed) - preparedSpellInk(storage, instant));
});

test("world, witch, and manifestation clocks can advance at distinct rates", () => {
  const clock = newCampaignClock();
  const create = witchId => activateMagic({
    name: "Delayed", spellId: witchId, witchId, witch: witchId, inscription: { ...inscription, time: 5 },
    inkSpent: 2, plannedState: [],
  }, clock, 60);
  const fast = create("fast");
  const slow = create("slow");
  const next = advanceCampaign(clock, [fast, slow], { amount: 25, unit: "seconds" }, { fast: 3, slow: .5 }, { [fast.id]: 2 });
  assert.equal(next.clock.world.seconds, 25);
  assert.equal(next.clock.local.fast.seconds, 75);
  assert.equal(next.clock.local.slow.seconds, 12.5);
  assert.equal(next.instances[0].manifestedAt.seconds, 20);
  assert.equal(next.instances[0].manifestationElapsed, 10);
  assert.equal(next.instances[1].castingElapsed, 12.5);
  assert.throws(() => advanceCampaign(clock, [fast], { amount: 1, unit: "seconds" }, { fast: 0 }), /positive/);
  assert.throws(() => advanceCampaign(clock, [fast], { amount: 1, unit: "seconds" }, { fast: -1 }), /positive/);
});

test("Time identity imports as Great Influence without assigning intrinsic Energy or geometry", () => {
  const time = { ...rune, name: "Temporal Script", elementId: "time" };
  const storage = makeStore({ [RUNE_STORAGE_KEY]: [time] });
  const copy = parsedExport(storage, "all").runes[0];
  assert.equal(copy.tier, "Great");
  assert.equal(copy.magicalFamily, "Influence");
  assert.equal(copy.intrinsicEnergy, undefined);
  assert.deepEqual(copy.strokes, time.strokes);
});
const { COMMON_INK, loadInscriptionMaterials, materialDiagnostics, saveInscriptionMaterial } = await import("../src/engine/inscriptionMaterials.ts");

test("material presets and edited profiles persist independently of the generic ink reserve", async () => {
  const { remainingMaterial, setRemainingMaterial } = await import("../src/engine/preparedSpells.ts");
  const storage = makeStore({ "euclidia.preparedSpells.v1": { version: 1, spells: [], savedDrafts: [], inkSpent: 1250 } });
  const [common, ...additional] = loadInscriptionMaterials(storage);
  assert.equal(common.reliability, 1);
  assert.deepEqual(additional.map(material => material.id), ["refined-ink", "argent-ink", "astral-ink"]);
  const sample = { ...common, id: "sample", name: "Experimental profile", quantity: 120 };
  saveInscriptionMaterial(storage, sample);
  saveInscriptionMaterial(storage, { ...sample, reliability: .75 });
  assert.equal(loadInscriptionMaterials(storage).find(material => material.id === "sample").reliability, .75);
  assert.equal(remainingMaterial(storage, COMMON_INK, 100), 87.5);
  assert.equal(remainingMaterial(storage, "sample", 100), 120);
  setRemainingMaterial(storage, "sample", 42);
  assert.equal(remainingMaterial(storage, "sample", 100), 42);
  assert.equal(remainingMaterial(storage, COMMON_INK, 100), 87.5);
  assert.throws(() => saveInscriptionMaterial(storage, { ...sample, reliability: 2 }));
});

test("circular, greater, and runic saturation are advisory and independent from compatibility", () => {
  const [common] = loadInscriptionMaterials(makeStore());
  const sigils = ["a", "b", "c"].map(id => ({ id, greatRunes: [], modifiers: [] }));
  assert.deepEqual(materialDiagnostics(common, sigils.slice(0, 2), 0), []);
  const circular = materialDiagnostics(common, sigils, 0);
  assert.deepEqual(circular.map(issue => [issue.category, issue.severity, issue.sigilIds]), [["circular", "advisory", ["a", "b", "c"]]]);
  sigils[1].greatRunes.push({ name: "Time" }, { name: "Life" });
  sigils[1].modifiers.push({ type: "Amplify", count: 9 });
  const configured = { ...common, supportsGreat: true, greaterCapacity: 1, runicThreshold: 5 };
  const diagnostics = materialDiagnostics(configured, sigils, 0);
  assert.deepEqual(diagnostics.map(issue => issue.category), ["circular", "greater", "runic"]);
  assert.match(diagnostics[1].message, /2 inscriptions exceed .* 1 by 1/);
  assert.equal(sigils[1].modifiers[0].count, 9);
  assert.equal(materialDiagnostics(common, sigils, 0).filter(issue => issue.category === "incompatible").length, 2);
});

test("material identity round-trips without changing inscription recognition", () => {
  const materialInscription = { ...inscription, materialId: "astral-ink" };
  const storage = makeStore({ [SPELL_REGISTRY_KEY]: [{ ...spell, inscription: materialInscription }] });
  const exported = parsedExport(storage, "all").spells.find(record => record.id === spell.id);
  assert.equal(exported.inscription.materialId, "astral-ink");
  assert.equal(inscriptionKey(exported.inscription), inscriptionKey(inscription));
});

test("archived Earthen records survive while resource-based casts preserve Common Ink and snapshot material metadata", async () => {
  const { remainingMaterial, setRemainingMaterial } = await import("../src/engine/preparedSpells.ts");
  const storage = makeStore();
  const [common] = loadInscriptionMaterials(storage);
  const earth = { ...common, id: "earthen-inscription", name: "Earthen Inscription", reliability: .5 };
  const key = "euclidia.inscription-materials.v1";
  storage.setItem(key, JSON.stringify([earth]));
  const sample = { ...common, id: "sample", quantity: 20 };
  setRemainingMaterial(storage, "argent-ink", 41);
  saveInscriptionMaterial(storage, sample);
  const cast = { ...spell, inkCost: 10, manifestations: [], strokeColors: {} };
  const timing = { castingSeconds: 2, witch: "Test witch", plannedState: [] };
  assert.throws(() => castInstantSpell(storage, cast, 100, 2, 3, { ...timing, materialId: earth.id }), /available inscription material/);
  assert.deepEqual(get(storage, key).find(material => material.id === earth.id), earth);
  castInstantSpell(storage, cast, 100, 2, 3, { ...timing, materialId: sample.id });
  assert.equal(remainingInk(storage, 100), 100);
  assert.equal(remainingMaterial(storage, "argent-ink", 100), 41);
  const price = preparedSpellInk(storage, cast);
  assert.equal(remainingMaterial(storage, sample.id, 100), 20 - price);
  assert.throws(() => castInstantSpell(storage, cast, 100, 2, 3, { ...timing, materialId: sample.id }), /insufficient reserves/);
  const magic = loadActiveMagic(storage);
  assert.equal(magic.clock.world.seconds, 0);
  assert.deepEqual(magic.instances.map(instance => [instance.material.id, instance.inkSpent, instance.status]),
    [[sample.id, price, "casting"]]);
  assert.equal(loadCastHistory(storage)[0].material.id, sample.id);
});

test("Life migration preserves geometry and Space does not reinterpret historical Void", () => {
  const storage = makeStore({ [RUNE_STORAGE_KEY]: [
    { ...rune, id: "vitality", name: "Vitality", intrinsicEnergy: 2 },
    { ...rune, id: "void", name: "Void", elementId: "void" },
    { ...rune, id: "space", name: "Space", elementId: "space", tier: "Great", greatClass: "Primordial" },
  ] });
  const [life, voidRune, space] = parsedExport(storage, "runes").runes;
  assert.equal(life.name, "Life");
  assert.equal(life.id, "vitality");
  assert.equal(life.greatClass, "Primordial");
  assert.equal(life.intrinsicEnergy, 2);
  assert.deepEqual(life.strokes, rune.strokes);
  assert.equal(voidRune.elementId, "void");
  assert.equal(space.elementId, "space");
});

test("legacy 24-sigil inscriptions survive lower GM construction limits", () => {
  const parts = Array.from({ length: 24 }, (_, index) => ({ id: String(index), sigil }));
  const links = Array.from({ length: 7 }, (_, index) => ({
    a: { id: String(index) }, b: { id: String(index + 1) }, kind: "application", stage: index + 1,
  }));
  const monumental = { ...inscription, parts, links };
  const registry = { ...spell, inscription: monumental };
  const storage = makeStore({ [SPELL_REGISTRY_KEY]: [registry], "euclidia.game.v1": {
    gmSigilCapacity: 1, gmConnectionStageLimit: 2, playerConnectionStageLimit: 3,
  } });
  const settings = loadGameSettings(storage);
  const limits = { sigils: settings.gmSigilCapacity, stages: settings.gmConnectionStageLimit };
  assert.deepEqual(limits, { sigils: 1, stages: 2 });
  assert.equal(settings.playerConnectionStageLimit, 3);
  assert.match(complexityIssue(monumental, limits), /1 sigils/);
  assert.match(complexityIssue({ parts: parts.slice(0, 2), links: [links[2]] }, { sigils: 2, stages: limits.stages }), /through 2/);
  const legacySettings = loadGameSettings(makeStore({ "euclidia.game.v1": { gmSigilCapacity: 24 } }));
  assert.equal(legacySettings.gmSigilCapacity, 15);
  assert.equal(legacySettings.gmConnectionStageLimit, 7);
  assert.equal(complexityIssue(monumental, castingLimits("gm", "lab")), undefined);
  assert.notEqual(complexityIssue(monumental, castingLimits("player", "lab")), undefined);
  const [exported] = parsedExport(storage, "spells").spells;
  assert.deepEqual(exported.inscription.links.map(link => link.stage), [1, 2, 3, 4, 5, 6, 7]);
  assert.equal(openRegisteredInscription(exported.inscription).parts.length, 24);
  assert.equal(inscriptionKey(monumental), inscriptionKey({ ...monumental, parts: [...parts.slice(4), ...parts.slice(0, 4)] }));
  assert.notEqual(inscriptionKey(monumental), inscriptionKey({ ...monumental, links: links.slice(1) }));
});

test("private GM spells stay in local storage and out of ordinary library exports", () => {
  const storage = makeStore({ [SPELL_REGISTRY_KEY]: [spell, { ...spell, id: "private", private: true, source: "dm" }] });
  assert.deepEqual(parsedExport(storage, "all").spells.map(item => item.id), [spell.id]);
  assert.equal(get(storage, SPELL_REGISTRY_KEY).length, 2);
});

test("registry names reject case and whitespace duplicates while allowing the same spell to be edited", async () => {
  const { findRegisteredNameConflict } = await import("../src/engine/spellRecognition.ts");
  const existing = { ...spell, name: "  Water Jet  " };
  for (const name of ["Water Jet", "water jet", "  WATER JET "]) {
    assert.equal(findRegisteredNameConflict([existing], name), existing);
    assert.equal(findRegisteredNameConflict([existing], name, existing.id), undefined);
  }
  assert.equal(findRegisteredNameConflict([existing], "Water Column"), undefined);
});

test("educational figures round-trip in existing book chapters without rewriting prose", () => {
  const store = makeStore();
  const blocks = [
    {id: "paragraph", type: "paragraph", text: "Geometric Alchemy is the title on my old notes."},
    ...["aperture", "specific-force", "water-phases"].map(illustration => ({id: illustration, type: "illustration", illustration, text: "My caption"})),
  ];
  const draft = {id: "figures", name: "Figures", lore: "", entries: [], published: true, revision: 0,
    chapters: [{id: "chapter", title: "Illustrations", blocks}]};
  saveSpellbook(store, draft);
  const exported = parsedExport(store, "books");
  assert.deepEqual(exported.books[0].chapters[0].blocks, blocks);
});

test("old durations default to Persistence and Continuation mode survives a library round trip", () => {
  const legacy = { ...spell, inscription: { ...inscription, time: 2 } };
  const modern = { ...spell, id: "continued", name: "Continued", inscription: { ...legacy.inscription, temporalMode: "continuation" } };
  const persistence = { ...legacy.inscription, temporalMode: "persistence" };
  assert.equal(inscriptionKey(legacy.inscription), inscriptionKey(persistence));
  assert.notEqual(inscriptionKey(modern.inscription), inscriptionKey(legacy.inscription));
  assert.equal(openRegisteredInscription(legacy.inscription).temporalMode, "persistence");
  const store = makeStore({[SPELL_REGISTRY_KEY]: [legacy, modern]});
  const file = parsedExport(store, "spells");
  assert.equal(file.spells[0].inscription.temporalMode, undefined);
  assert.equal(file.spells[1].inscription.temporalMode, "continuation");
  const destination = makeStore();
  applyLibraryImport(destination, planLibraryImport(destination, file));
  assert.deepEqual(get(destination, SPELL_REGISTRY_KEY), file.spells);
});

test("legacy seeded books consolidate once without deleting authored prose or metadata", () => {
  const store = makeStore();
  const original = legacyIntroductoryBook();
  const sourceChapter = { id: "gm-chapter", title: "My notes", blocks: [{ id: "my-prose", type: "paragraph", text: "Keep this text exactly." }] };
  const originalWithEdits = saveSpellbook(store, { ...original, lore: "Author's introduction",
    author: "Campaign author", chapters: [...original.chapters, sourceChapter] });
  const demonstration = illustratedMagicBook();
  const editedDemonstration = saveSpellbook(store, { ...demonstration, chapters: [...demonstration.chapters, sourceChapter] });
  seedIntroductoryBook(store);
  const first = loadSpellbooks(store);
  const book = first.find(entry => entry.id === original.id);
  assert.equal(book.author, originalWithEdits.author);
  assert.equal(book.lore, originalWithEdits.lore);
  assert.equal(book.name, "Fundamental Laws of Magic");
  assert.equal(book.chapters.length, 14);
  assert.deepEqual(book.chapters.slice(-2).map(chapter => chapter.blocks), [sourceChapter.blocks, sourceChapter.blocks]);
  assert.deepEqual(first.find(entry => entry.id === demonstration.id), editedDemonstration);
  assert.deepEqual(first.filter(isOrdinaryLibraryBook), [book]);
  assert.deepEqual(parsedExport(store, "books").books, [book]);
  seedIntroductoryBook(store);
  assert.deepEqual(loadSpellbooks(store), first);
});

test("the Euclid edition updates the previous textbook without replacing authored chapters", async () => {
  const { fundamentalChapters } = await import("../src/engine/fundamentalTextbook.ts");
  const store = source();
  const previous = {
    ...introductoryBook(), author: undefined, subtitle: undefined, edition: "fundamental-laws",
    chapters: fundamentalChapters(false),
  };
  previous.chapters[1] = { ...previous.chapters[1], title: "The GM's notes on Great Runes" };
  const saved = saveSpellbook(store, previous);
  seedIntroductoryBook(store);
  const [upgraded] = loadSpellbooks(store);
  assert.equal(upgraded.author, "Euclid");
  assert.equal(upgraded.subtitle, "Theory and the Art of Inscription");
  assert.equal(upgraded.edition, "ward-surface");
  assert.equal(upgraded.revision, saved.revision + 1);
  assert.equal(upgraded.chapters.length, 12);
  assert.equal(upgraded.chapters[0].blocks[0].type, "heading");
  assert.deepEqual(upgraded.chapters[1], saved.chapters[1]);
  seedIntroductoryBook(store);
  assert.deepEqual(loadSpellbooks(store), [upgraded]);
});

test("interpreter textbook upgrade replaces stock passages and preserves edits beside them", async () => {
  const { fundamentalChapters } = await import("../src/engine/fundamentalTextbook.ts");
  const store = source();
  const previous = { ...introductoryBook(), edition: "matter-and-ink",
    chapters: fundamentalChapters(true, true, true, false) };
  const aperture = previous.chapters.find(chapter => chapter.id === "fundamental-aperture");
  const authored = aperture.blocks.find(block => block.id === "passage-1");
  authored.text = "The GM's own aperture notes.";
  saveSpellbook(store, previous);
  seedIntroductoryBook(store);
  const [updated] = loadSpellbooks(store);
  const updatedAperture = updated.chapters.find(chapter => chapter.id === aperture.id);
  assert.equal(updated.edition, "ward-surface");
  assert.equal(updatedAperture.blocks.find(block => block.id === authored.id).text, authored.text);
  assert.match(updatedAperture.blocks.find(block => block.id === "passage-3").text, /Channeling/);
  assert.ok(updatedAperture.blocks.some(block => block.id === "ward-boundary-law"));
  seedIntroductoryBook(store);
  assert.deepEqual(loadSpellbooks(store), [updated]);
});

test("scholarship edits remove stock Great Rune discoveries and preserve authored Library visibility", async () => {
  const { fundamentalChapters } = await import("../src/engine/fundamentalTextbook.ts");
  const store = source();
  const euclid = saveSpellbook(store, { ...introductoryBook(), edition: "elemental-interpreter",
    chapters: fundamentalChapters(true, true, true, true, false), published: false });
  const authored = saveSpellbook(store, { id: "authored-book", name: "Field Notes", lore: "One observation.",
    published: true, revision: 0, entries: [], chapters: [{ id: "notes", title: "Notes", blocks: [] }] });
  seedIntroductoryBook(store);
  seedVitalityTextbook(store);
  const books = loadSpellbooks(store);
  const fundamental = books.find(book => book.id === euclid.id);
  const vitality = books.find(book => book.author === "Louis Pasteur");
  assert.equal(fundamental.published, false);
  assert.equal(fundamental.author, "Euclid");
  assert.doesNotMatch(JSON.stringify(fundamental.chapters), /Great Rune|Greater Saturation|Great Air|Primordial/);
  assert.equal(vitality.name, "On the Nature of Vitality");
  assert.equal(vitality.published, false);
  assert.deepEqual(books.find(book => book.id === authored.id), authored);
  const draft = saveSpellbook(store, { ...vitality, lore: "Pasteur's revised notes." });
  seedVitalityTextbook(store);
  assert.deepEqual(loadSpellbooks(store).find(book => book.id === draft.id), draft);
});

test("resurrection is opt-in and does not change the saved Life coefficient", () => {
  const key = "euclidia.game.v1";
  const storage = makeStore({ [key]: { elementConstants: { vitality: 2.5 } } });
  const original = loadGameSettings(storage);
  assert.equal(original.allowResurrection, false);
  assert.equal(original.elementConstants.vitality, 2.5);
  storage.setItem(key, JSON.stringify({ ...original, allowResurrection: true }));
  const enabled = loadGameSettings(storage);
  assert.deepEqual(enabled, { ...original, allowResurrection: true });
});

test("recorded sigils preserve Continuous mode in library transfers", () => {
  const store = source();
  const key = sigilLibraryKey("dm");
  store.setItem(key, JSON.stringify([{ ...sigil, temporalIndex: 3, temporalMode: "continuation" }]));
  const exported = parsedExport(store, "sigils", "dm");
  assert.equal(exported.sigils.dm[0].temporalMode, "continuation");
  const target = makeStore();
  applyLibraryImport(target, planLibraryImport(target, exported, "dm"));
  assert.equal(JSON.parse(target.getItem(key))[0].temporalMode, "continuation");
});

test("Einstein's Space textbook is a separate GM draft and respects publication", () => {
  const store = source();
  seedIntroductoryBook(store);
  const euclid = loadSpellbooks(store)[0];
  seedSpaceTextbook(store);
  const draft = loadSpellbooks(store).find(book => book.author === "Albert Einstein");
  assert.equal(draft.name, "On the Geometry of Space");
  assert.equal(draft.published, false);
  assert.ok(draft.chapters.some(chapter => chapter.blocks.some(block => block.illustration === "spatial-influence")));
  assert.deepEqual(loadSpellbooks(store)[0], euclid);
  assert.ok(!parsedExport(store, "books").books.some(book => book.id === draft.id));
  const published = saveSpellbook(store, { ...draft, published: true, lore: "An authored note." });
  seedSpaceTextbook(store);
  assert.deepEqual(loadSpellbooks(store).find(book => book.id === draft.id), published);
  assert.ok(parsedExport(store, "books").books.some(book => book.id === draft.id));
});

test("Euclid's Ward update replaces the stock rule and preserves authored observations", async () => {
  const { fundamentalChapters } = await import("../src/engine/fundamentalTextbook.ts");
  const store = source();
  const inscribed = store.getItem(SPELL_REGISTRY_KEY);
  const previous = { ...introductoryBook(), edition: "fundamental-scholarship",
    chapters: fundamentalChapters(true, true, true, true, true, false) };
  const aperture = previous.chapters.find(chapter => chapter.id === "fundamental-aperture");
  aperture.blocks.push({ id: "table-test", type: "paragraph", text: "Compare the barrier to a doorway." });
  saveSpellbook(store, previous);
  seedIntroductoryBook(store);
  const [updated] = loadSpellbooks(store);
  const revised = updated.chapters.find(chapter => chapter.id === aperture.id);
  assert.equal(updated.edition, "ward-surface");
  assert.match(revised.blocks.find(block => block.id === "ward-channel-surface").text, /straight barrier/);
  assert.match(revised.blocks.find(block => block.id === "passage-4").text, /surface area/);
  assert.equal(revised.blocks.find(block => block.id === "table-test").text, "Compare the barrier to a doorway.");
  assert.equal(store.getItem(SPELL_REGISTRY_KEY), inscribed);
});

test("the Temporal Lens taper follows absolute angle and distinguishes a full turn from zero", () => {
  const radius = SPELL_TEMPORAL_RADIUS;
  assert.equal(taperedTemporalPath(radius, 0), "");
  assert.equal(temporalLensArea(radius, 0), 0);
  assert.equal(temporalLensWidth(0), 2);
  assert.equal(temporalLensWidth(Math.PI), 8);
  assert.equal(temporalLensWidth(2 * Math.PI), 14);
  assert.ok(radius + temporalLensWidth(2 * Math.PI) / 2 < SPELL_BORDER_RADIUS);
  assert.ok(Math.abs(temporalLensArea(radius, 360) - 16 * Math.PI * radius) < 1e-8);
  assert.equal(temporalLensArea(radius, 90), temporalLensArea(radius, -90));
  assert.ok(temporalLensArea(radius, 180) > 2 * temporalLensArea(radius, 90));
  const clockwise = taperedTemporalPath(radius, 360, "persistence");
  const counterclockwise = taperedTemporalPath(radius, 360, "continuation");
  assert.notEqual(clockwise, counterclockwise);
  for (const path of [clockwise, counterclockwise]) {
    assert.match(path, /^M220 33C/);
    assert.match(path, /220 27L220 41C/);
    assert.match(path, /220 35Z$/);
  }
});

test("library imports reject rotated rune conflicts without modifying saved data", () => {
  const grid = new Map(generateMatrixPoints(5).map(({ id, x, y }) => [id, { x, y }]));
  const line = (...ids) => ids.map(id => grid.get(id));
  const saved = { ...rune, name: "Force", category: "Element", orientation: "Sensitive",
    strokes: [line("e1:5", "e1:4", "e1:2", "e1:1"), line("e1:0", "0,0")] };
  const rotated = { ...saved, id: "duplicate", name: "Duplicate", orientation: "Independent",
    strokes: [line("0,0", "e1:1"), line("e1:2", "e1:3", "e1:5", "e1:0")] };
  const existing = makeStore({ [RUNE_STORAGE_KEY]: [saved] });
  const file = parsedExport(makeStore({ [RUNE_STORAGE_KEY]: [rotated] }), "runes");
  assert.throws(() => planLibraryImport(existing, file), /geometry.*already recognizes/);
  assert.deepEqual(get(existing, RUNE_STORAGE_KEY), [saved]);
  assert.throws(() => planLibraryImport(makeStore({}), { ...file, runes: [saved, rotated] }), /geometry.*already recognizes/);
});

test("ink migration converts reserves, history, and native material rates once", () => {
  const key = "euclidia.preparedSpells.v1";
  const stock = { id: "alloy", unit: "oz", quantity: 12, consumption: { unitsPerInkUnit: 2 } };
  const ink = { id: "pigment", unit: "ink units", quantity: 40, consumption: { unitsPerInkUnit: 1 } };
  const storage = makeStore({
    "euclidia.game.v1": { maxInk: 1000 },
    "euclidia.character.v1": { inventory: [{ name: "Ink", quantity: 12 }, { name: "Vial", quantity: 3 }] },
    "euclidia.inscription-materials.v1": [stock, ink],
    [key]: { version: 1, displacementFeetPerRune: 5, spells: [{ inkCost: 120 }], savedDrafts: [], inkSpent: 15025,
      materialSpent: { alloy: 2, pigment: 12 },
      castHistory: [{ inkCost: 20 }, { inkCost: 4, material: stock }], activeMagic: [{ inkSpent: 20 }] },
  });
  migrateInkUnits(storage);
  assert.equal(loadGameSettings(storage).maxInk, 100);
  assert.equal(remainingInk(storage, 100), 84.975);
  assert.deepEqual(get(storage, key).castHistory.map(record => record.inkCost), [2, 4]);
  assert.equal(get(storage, key).materialSpent.alloy, 2);
  assert.ok(Math.abs(get(storage, key).materialSpent.pigment - 1.2) < 1e-12);
  assert.deepEqual(get(storage, "euclidia.inscription-materials.v1").map(item => [item.quantity, item.consumption.unitsPerInkUnit]), [[12, 20], [4, 1]]);
  migrateInkUnits(storage);
  assert.equal(loadGameSettings(storage).maxInk, 100);

  const prior = makeStore({ "euclidia.game.v1": { maxInk: 10 } });
  prior.setItem("euclidia.inkUnits.v1", "100");
  migrateInkUnits(prior);
  assert.equal(loadGameSettings(prior).maxInk, 100);
});

test("each temporal mode pays its calculated cost once and previews never spend ink", () => {
  const costs = [];
  for (const mode of ["persistence", "continuation"]) {
    const storage = makeStore();
    const prepared = { id: mode, name: "Water", inscription: { ...inscription, temporalMode: mode }, manifestations: [], strokeColors: {} };
    const cost = preparedSpellInk(storage, prepared);
    costs.push(cost);
    prepareSpell(storage, mode, prepared);
    assert.equal(remainingInk(storage, 100), 100);
    consumePreparedSpell(storage, mode, 100);
    assert.equal(remainingInk(storage, 100), 100 - cost);
    advanceCampaignTime(storage, { amount: 3, unit: "rounds" });
    assert.equal(remainingInk(storage, 100), 100 - cost);
  }
  assert.equal(costs[0], costs[1]);
});

test("material efficiency spends once and unstable or GM-only profiles leave reserves intact", async () => {
  const { remainingMaterial, setRemainingMaterial } = await import("../src/engine/preparedSpells.ts");
  const storage = makeStore();
  const refined = loadInscriptionMaterials(storage).find(material => material.id === "refined-ink");
  const cast = { ...spell, inscription: { ...spell.inscription, materialId: refined.id }, inkCost: 10, manifestations: [], strokeColors: {} };
  setRemainingMaterial(storage, refined.id, 100);
  const base = preparedSpellInk(storage, cast);
  assert.ok(base > 0);
  castInstantSpell(storage, cast, 100, 2, 3);
  const remaining = 100 - base * .8;
  assert.equal(remainingMaterial(storage, refined.id, 100), remaining);
  assert.equal(remainingInk(storage, 100), 100);
  saveInscriptionMaterial(storage, { ...refined, circularCapacity: 0 });
  assert.throws(() => castInstantSpell(storage, cast, 100, 2, 3), /requires GM adjudication/);
  prepareSpell(storage, "unstable-draft", cast);
  assert.throws(() => consumePreparedSpell(storage, cast.id, 100), /requires GM adjudication/);
  assert.equal(loadPreparedSpells(storage).length, 1);
  assert.equal(remainingMaterial(storage, refined.id, 100), remaining);
  saveInscriptionMaterial(storage, { ...refined, gmOnly: true });
  assert.throws(() => castInstantSpell(storage, cast, 100, 2, 3), /available inscription material/);
  assert.equal(remainingMaterial(storage, refined.id, 100), remaining);
});

test("legacy material consumption migrates without changing profiles or character reserves", async () => {
  const { inscriptionMaterialsKey, migrateMaterialConsumption, materialConsumption } = await import("../src/engine/inscriptionMaterials.ts");
  const { remainingMaterial } = await import("../src/engine/preparedSpells.ts");
  const [common] = loadInscriptionMaterials(makeStore());
  const source = [undefined, {}, null, { unitsPerInkUnit: 0 }, { unitsPerInkUnit: -1 }, { unitsPerInkUnit: null },
    { unitsPerInkUnit: "0.8" }, { unitsPerInkUnit: .8 }].map((consumption, index) => ({
    ...common, id: `legacy-${index}`, name: `Legacy ${index}`, quantity: 40, consumption,
  }));
  const storage = makeStore({ [inscriptionMaterialsKey]: source,
    "euclidia.preparedSpells.v1": { version: 1, spells: [], savedDrafts: [], materialSpent: { "legacy-3": 5 } },
  });
  assert.equal(materialConsumption(20, source[0]).total, 20);
  assert.equal(loadInscriptionMaterials(storage).find(material => material.id === "legacy-3").consumption.unitsPerInkUnit, 1);
  migrateMaterialConsumption(storage);
  const migrated = storage.getItem(inscriptionMaterialsKey);
  migrateMaterialConsumption(storage);
  assert.equal(storage.getItem(inscriptionMaterialsKey), migrated);
  assert.deepEqual(JSON.parse(migrated), source.map((profile, index) => ({
    ...profile, consumption: { unitsPerInkUnit: index === 7 ? .8 : 1 },
  })));
  assert.equal(remainingMaterial(storage, "legacy-3", 100), 35);
  for (const value of [0, -1, NaN, Infinity, null, "0.8"]) {
    const invalid = { ...common, consumption: { unitsPerInkUnit: value } };
    assert.throws(() => saveInscriptionMaterial(storage, invalid), /finite consumption multiplier greater than zero/);
    assert.throws(() => materialConsumption(20, invalid), /finite consumption multiplier greater than zero/);
  }
});

test("all inks price identical circles through all temporal modes and debit the selected reserves", async () => {
  const { materialConsumption } = await import("../src/engine/inscriptionMaterials.ts");
  const { remainingMaterial, setRemainingMaterial } = await import("../src/engine/preparedSpells.ts");
  const { readFileSync } = await import("node:fs");
  const canonical = JSON.parse(readFileSync(new URL("../server/canonical-runes.json", import.meta.url), "utf8")).runes;
  const primordial = ["space", "time", "life", "space"].map((element, index) => {
    const rune = canonical.find(item => item.elementId === element);
    return { id: `primordial-${index}`, sigil: { ...rune, id: `sigil-${index}` } };
  });
  const links = primordial.slice(1).map((target, index) => ({
    a: { id: primordial[index].id }, b: { id: target.id }, kind: "application", stage: index + 1,
  }));
  const cases = [
    { ...inscription, time: 0, temporalMode: "persistence" },
    { ...inscription, time: 12, temporalMode: "persistence" },
    { ...inscription, time: 12, temporalMode: "continuation" },
    { ...inscription, parts: primordial, links, angle: 360, time: 12, temporalMode: "persistence" },
    { ...inscription, parts: primordial, links, angle: 360, time: 12, temporalMode: "continuation" },
  ];
  for (const [index, circle] of cases.entries()) {
    const storage = makeStore({ [RUNE_STORAGE_KEY]: canonical });
    const [common] = loadInscriptionMaterials(storage);
    saveInscriptionMaterial(storage, { ...common, id: "custom", name: "Custom Purple", consumption: { unitsPerInkUnit: 1.3 },
      circularCapacity: 8, greaterCapacity: 4, supportsPrimordial: true });
    saveInscriptionMaterial(storage, { ...common, id: "custom-default", name: "Default Custom", consumption: undefined,
      circularCapacity: 8, greaterCapacity: 4, supportsPrimordial: true });
    const multipliers = { "common-ink": 1, "refined-ink": .8, "argent-ink": 1, "astral-ink": 1, custom: 1.3, "custom-default": 1 };
    const template = { ...spell, inscription: circle, manifestations: [], strokeColors: {} };
    const base = preparedSpellInk(storage, template);
    assert.ok(base > 0 && Number.isFinite(base));
    assert.equal(base, preparedSpellInk(storage, { ...template, inscription: { ...circle,
      temporalMode: circle.temporalMode === "continuation" ? "persistence" : "continuation" } }));
    for (const profile of loadInscriptionMaterials(storage)) {
      const available = 1000;
      if (profile.id !== COMMON_INK) setRemainingMaterial(storage, profile.id, available);
      const cast = { ...template, id: `cast-${index}-${profile.id}`, inscription: { ...circle, materialId: profile.id } };
      const expected = base * multipliers[profile.id];
      assert.equal(preparedSpellInk(storage, cast), base);
      assert.equal(materialConsumption(base, profile).total, expected);
      if (index >= 3 && !profile.supportsPrimordial) {
        assert.throws(() => castInstantSpell(storage, cast, available, 5, 3), /requires GM adjudication/);
        assert.equal(remainingMaterial(storage, profile.id, available), available);
        continue;
      }
      if (circle.time) {
        prepareSpell(storage, cast.id, cast);
        consumePreparedSpell(storage, cast.id, available);
      } else {
        castInstantSpell(storage, cast, available, 5, 3);
      }
      assert.ok(Math.abs(remainingMaterial(storage, profile.id, available) - (available - expected)) < 1e-9);
      assert.equal(loadCastHistory(storage)[0].inkCost, expected);
      assert.equal(loadCastHistory(storage)[0].material.id, profile.id);
    }
  }
});
