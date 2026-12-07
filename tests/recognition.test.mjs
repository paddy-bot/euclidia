import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";

const hooks = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (context.parentURL?.endsWith(".ts") && /^\.\.?\//.test(specifier) && !/\.[cm]?[jt]s$/.test(specifier)) {
      return nextResolve(`${specifier}.ts`, context);
    }
    return nextResolve(specifier, context);
  },
});
const { generateMatrixPoints } = await import("../src/engine/geometry.ts");
const { recognizeRunes } = await import("../src/engine/recognition.ts");
const { movePolarShape, pastePolarShape } = await import("../src/engine/polarMove.ts");
const { sigilEquilibrium, sigilEquilibriumAnalysis } = await import("../src/engine/equilibrium.ts");
const { modifierConnectionInk, sigilInk, spellRingInk } = await import("../src/engine/ink.ts");
const { suggestEquilibriumMove } = await import("../src/engine/equilibriumHelp.ts");
const { evaluate } = await import("../src/engine/evaluation.ts");
const { combatProfile } = await import("../src/engine/combat.ts");
const { inferRuneCategory } = await import("../src/engine/runes.ts");
const { interpret } = await import("../src/engine/interpretation.ts");
const { describeManifestation, describeManifestationStages, describeWard, resolveManifestation } = await import("../src/engine/manifestationDescription.ts");
const { pooledManifestationArea, spellGeometry } = await import("../src/engine/spellGeometry.ts");
const { matterWeight, matterProperties } = await import("../src/engine/elementalLaws.ts");
hooks.deregister();

const vertices = new Map(generateMatrixPoints(5).map(({ id, x, y }) => [id, { x, y }]));
const stroke = (...ids) => ids.map(id => vertices.get(id));
const element = (...indices) => stroke(...indices.map(i => i === null ? "0,0" : `e1:${i % 6}`));
const force = {
  id: "force", name: "Force", category: "Element", active: true, temporalIndex: 0,
  strokes: [element(5, 4, 2, 1), element(0, null)],
};

test("Force matches both separated strokes exactly, including reordered or rotated drawing", () => {
  for (const drawing of [force.strokes, [element(null, 1), element(2, 3, 5, 0)]]) {
    const result = recognizeRunes(drawing, [force]);
    assert.equal(result.matches.length, 1);
    assert.equal(result.matches[0].rune.id, "force");
    assert.equal(result.matches[0].exact, true);
    assert.deepEqual(result.matches[0].strokeIndices, [0, 1]);
    assert.deepEqual(result.unrecognizedStrokeIndices, []);
  }
});

test("Force rejects a missing piece, relocated piece, or extra attached edge", () => {
  const [outline, center] = force.strokes;
  for (const drawing of [[outline], [outline, element(3, null)], [outline, center, element(4, 3)]]) {
    assert.deepEqual(recognizeRunes(drawing, [force]).matches, []);
  }
});

test("connected modifiers continue matching alongside disconnected Force", () => {
  const modifier = {
    id: "amplify", name: "Amplify", category: "Modifier", active: true, temporalIndex: 0,
    strokes: [stroke("m1:0", "m1:1", "m1:2")],
  };
  const result = recognizeRunes([...force.strokes, ...modifier.strokes], [modifier, force]);
  assert.deepEqual(result.matches.map(match => match.rune.id), ["force", "amplify"]);
  assert.deepEqual(result.unrecognizedStrokeIndices, []);
});

test("moving a modifier snaps all vertices with one transform and keeps recognition", () => {
  const points = generateMatrixPoints(5);
  const vertex = id => points.find(point => point.id === id);
  const triangle = stroke("m2:0", "m2:1", "m1:1", "m2:0");
  const modifier = {
    id: "amplify", name: "Amplify", category: "Modifier", active: true, temporalIndex: 0,
    strokes: [triangle],
  };
  const drawing = [triangle, ...force.strokes];
  const moved = movePolarShape(drawing, [0], points, vertex("m2:0"), vertex("m3:6"));
  assert.deepEqual(moved[0], stroke("m3:6", "m3:7", "m2:6", "m3:6"));
  assert.deepEqual(moved.slice(1), force.strokes);
  assert.deepEqual(recognizeRunes(moved, [force, modifier]).matches.map(match => match.rune.id).sort(), ["amplify", "force"]);
  assert.equal(movePolarShape(drawing, [0], points, vertex("m2:0"), vertex("m1:0")), null);
  assert.equal(movePolarShape(drawing, [0], points, vertex("m2:0"), vertex("e1:0")), null);
  assert.equal(movePolarShape([...drawing, moved[0]], [0], points, vertex("m2:0"), vertex("m3:6")), null);
});

test("moving a multi-stroke elemental rune rotates the whole rune about the center", () => {
  const points = generateMatrixPoints(5);
  const vertex = id => points.find(point => point.id === id);
  const moved = movePolarShape(force.strokes, [0, 1], points, vertex("e1:0"), vertex("e1:1"));
  assert.deepEqual(moved, [element(0, 5, 3, 2), element(1, null)]);
  assert.equal(recognizeRunes(moved, [force]).matches[0].rune.id, "force");
});

test("modifier ink counts two ring intervals for the arrow stem and one for each arm", () => {
  const stem = stroke("m1:2", "m3:2");
  const leftArm = stroke("m2:1", "m3:2");
  const rightArm = stroke("m2:2", "m3:2");
  assert.deepEqual([stem, leftArm, rightArm].map(line => modifierConnectionInk(...line)), [2, 1, 1]);
  assert.equal(modifierConnectionInk(...stroke("m2:1", "m2:2")), 1);
  assert.equal(modifierConnectionInk(...element(0, 1)), 0);
});

test("equal opposite ink balances despite different modifier identities", () => {
  const strokes = [
    stroke("m1:2", "m3:2"),
    stroke("m1:11", "m3:11"),
    ...force.strokes,
  ];
  const result = {
    matches: [
      { rune: { id: "one", category: "Modifier" }, strokeIndices: [0] },
      { rune: { id: "two", category: "Modifier" }, strokeIndices: [1] },
      { rune: force, strokeIndices: [2, 3] },
    ],
  };
  assert.equal(sigilEquilibrium(result, strokes), 2);
  assert.equal(sigilEquilibrium({ matches: [result.matches[2]] }, strokes), 1);
  const unbalanced = [strokes[0], stroke("m1:11", "m2:10")];
  const withElement = sigilEquilibrium(result, [...unbalanced, ...force.strokes]);
  assert.ok(withElement < 2);
  assert.equal(withElement, sigilEquilibrium({ matches: result.matches.slice(0, 2) }, unbalanced));
});

test("rotating modifier ink together leaves equilibrium unchanged", () => {
  const points = generateMatrixPoints(5);
  const vertex = id => points.find(point => point.id === id);
  const strokes = [stroke("m1:2", "m3:2"), stroke("m2:8", "m2:9")];
  const moved = movePolarShape(strokes, [0, 1], points, vertex("m1:2"), vertex("m1:3"));
  const result = { matches: [{ rune: { category: "Modifier" }, strokeIndices: [0, 1] }] };
  assert.ok(Math.abs(sigilEquilibrium(result, strokes) - sigilEquilibrium(result, moved)) < 1e-8);
});

test("Bonfire costs 18 strokes plus 12 inner and 48 outer ink", () => {
  const heat = [element(0, 2), element(0, 4), element(0, null)];
  const triangles = [0, 6, 12].map(i => stroke(`m2:${i}`, `m2:${i + 1}`, `m1:${i + 1}`, `m2:${i}`));
  const arrow = [stroke("m1:2", "m3:2"), stroke("m2:1", "m3:2"), stroke("m2:2", "m3:2")];
  assert.deepEqual(sigilInk([...heat, ...triangles, ...arrow]), {
    lines: 18, innerCircle: 12, outerCircle: 48, discount: 0, discountPercent: 0, total: 78,
  });
  assert.equal(sigilInk([]).total, 0);
  assert.equal(sigilInk([element(0, 3)]).total, sigilInk([element(0, null, 3)]).total);
});

test("pasting a shape preserves the source and only accepts a valid free destination", () => {
  const points = generateMatrixPoints(5);
  const vertex = id => points.find(point => point.id === id);
  const triangle = stroke("m2:0", "m2:1", "m1:1", "m2:0");
  const anchor = vertex("m2:0");
  const target = vertex("m3:6");
  const pasted = pastePolarShape([triangle], [triangle], points, anchor, target);
  assert.deepEqual(pasted, [triangle, stroke("m3:6", "m3:7", "m2:6", "m3:6")]);
  assert.equal(pastePolarShape([triangle], [triangle], points, anchor, anchor), null);
  assert.equal(pastePolarShape(pasted, [triangle], points, anchor, target), null);
  assert.deepEqual(pastePolarShape([], [triangle], points, anchor, anchor), [triangle]);
});

test("sigil equilibrium rounds upward in 0.05 steps before evaluation", () => {
  const a = stroke("m1:2", "m3:2");
  const b = stroke("m1:11", "m2:10");
  const result = { matches: [{ rune: { category: "Modifier" }, strokeIndices: [0, 1] }] };
  const weights = [2, 1];
  const moments = [a, b].map(([from, to], i) => [
    (from.x + to.x) * weights[i] / 2,
    (from.y + to.y) * weights[i] / 2,
  ]);
  const balance = 1 - Math.hypot(moments[0][0] + moments[1][0], moments[0][1] + moments[1][1])
    / moments.reduce((sum, vector) => sum + Math.hypot(...vector), 0);
  // The radial stroke reflects onto itself, accounting for two of the three ink units.
  const raw = .5 + 1.5 * (.75 * balance + .25 * (2 / 3));
  const rounded = sigilEquilibrium(result, [a, b]);
  assert.equal(rounded, Math.ceil(raw * 20) / 20);
  assert.ok(rounded > raw);
  assert.equal(sigilEquilibrium({ matches: [{ rune: { category: "Modifier" }, strokeIndices: [0] }] }, [a]), 0.9);
});

test("equilibrium help finds a valid placement without changing the original drawing", () => {
  const first = stroke("m2:0", "m2:1", "m1:1", "m2:0");
  const second = stroke("m2:4", "m2:5", "m1:5", "m2:4");
  const modifier = {
    id: "amplify", name: "Amplify", category: "Modifier", active: true, temporalIndex: 0, strokes: [first],
  };
  const drawing = [...force.strokes, first, second];
  const runes = [force, modifier];
  const recognized = recognizeRunes(drawing, runes);
  assert.ok(sigilEquilibrium(recognized, drawing) < 2);
  const suggestion = suggestEquilibriumMove(drawing, recognized, runes, 5, 0);
  assert.equal(suggestion.name, "Amplify");
  assert.equal(suggestion.multiplier, 2);
  assert.equal(suggestion.preview.length, 1);
  assert.deepEqual(suggestion.strokes.slice(0, 2), force.strokes);
  assert.deepEqual(drawing, [...force.strokes, first, second]);
  const accepted = recognizeRunes(suggestion.strokes, runes);
  assert.equal(sigilEquilibrium(accepted, suggestion.strokes), 2);
  assert.equal(suggestEquilibriumMove(suggestion.strokes, accepted, runes, 5, 0), null);
});

test("symmetry includes mirrored ink even when the modifier has no rotated copy", () => {
  const lines = [stroke("m1:0", "m3:0"), stroke("m2:0", "m3:0"), stroke("m2:17", "m3:0")];
  const result = { matches: [{ rune: { category: "Modifier" }, strokeIndices: [0, 1, 2] }] };
  const scores = sigilEquilibriumAnalysis(result, lines);
  assert.equal(scores.symmetry, 1);
  assert.ok(scores.balance < 1);
  assert.ok(scores.multiplier < 2);
});

test("excellent ink balance alone cannot earn 2.00 without symmetry", () => {
  const stems = [stroke("m1:0", "m3:0"), stroke("m1:9", "m3:9")];
  // Replicate the opposing ink to isolate the effect of a nearly balanced but asymmetric extra line.
  const drawing = [...Array.from({ length: 4 }, () => stems).flat(), stroke("m1:2", "m1:3")];
  const result = { matches: [{ rune: { category: "Modifier" }, strokeIndices: drawing.map((_, index) => index) }] };
  const scores = sigilEquilibriumAnalysis(result, drawing);
  assert.ok(scores.balance > .95);
  assert.ok(scores.symmetry < .95);
  assert.equal(scores.multiplier, 1.95);
});

test("casting circle costs are fixed and both arcs grow by their drawn steps", () => {
  assert.equal(spellRingInk(0, 0), 54);
  assert.equal(spellRingInk(30, 0), 57.5);
  assert.equal(spellRingInk(360, 0), 96);
  assert.equal(spellRingInk(0, 1), 66.75);
  assert.equal(spellRingInk(30, 1), 70.25);
  assert.equal(spellRingInk(0, 12), 207);
});

test("Water uses the 1, 5, 10 progression while equilibrium only discounts rune strokes", () => {
  const water = { id: "water", name: "Water", category: "Element", active: true, temporalIndex: 0,
    strokes: [element(0, null), element(1, null), element(5, null)] };
  const triangle = stroke("m2:0", "m2:1", "m1:1", "m2:0");
  const amplify = { id: "amplify", name: "Amplify", category: "Modifier", active: true,
    temporalIndex: 0, strokes: [triangle] };
  const opposite = stroke("m2:9", "m2:10", "m1:10", "m2:9");
  const runes = [water, amplify];
  const casts = [[], [triangle], [triangle, opposite]].map(mods => {
    const drawing = [...water.strokes, ...mods];
    return evaluate(recognizeRunes(drawing, runes), drawing, 0, 5, 5);
  });
  assert.deepEqual(casts.map(cast => cast.energy), [1, 5, 10]);
  assert.equal(casts[2].equilibrium, 2);
  assert.equal(casts[2].inkBreakdown.discountPercent, 20);
  assert.equal(casts[2].ink, 67.2);
  assert.equal(casts[2].inkBreakdown.innerCircle, 12);
  assert.equal(casts[2].inkBreakdown.outerCircle, 48);
  assert.equal(sigilInk([triangle], 1.5).discountPercent, 10);
  assert.equal(sigilInk([triangle], .5).discountPercent, 0);
});

test("Ward adds one Power per Amplify and aperture changes only coverage", () => {
  const wardRune = { ...force, id: "ward", name: "Ward" };
  const triangles = [0, 6, 12].map(i => stroke(`m2:${i}`, `m2:${i + 1}`, `m1:${i + 1}`, `m2:${i}`));
  const amplify = { id: "amplify", name: "Amplify", category: "Modifier", active: true, temporalIndex: 0, strokes: [triangles[0]] };
  const drawing = [...wardRune.strokes, ...triangles];
  const effect = evaluate(recognizeRunes(drawing, [wardRune, amplify]), drawing, 0, 5, 5);
  const ward = { ids: ["shield"], effects: [effect], links: [], family: "rectilinear", projection: 0, angle: 0 };
  assert.equal(effect.energy, 4);
  for (const angle of [0, 30, 60, 90, 360]) assert.equal(combatProfile({ ...ward, angle }).defense, 4);
  const attenuate = { ...amplify, id: "attenuate", name: "Attenuate" };
  for (const [strokes, templates, power] of [
    [wardRune.strokes, [wardRune], 1],
    [[...wardRune.strokes, triangles[0]], [wardRune, attenuate], 0],
  ]) {
    const reduced = evaluate(recognizeRunes(strokes, templates), strokes, 0, 5, 5);
    assert.equal(combatProfile({ ...ward, effects: [reduced] }).defense, power);
  }
});

test("Force still propels effects and only Ward provides linked mental defense", () => {
  const forceEffect = { element: "force", energy: 4, intensity: 4, projection: 2, area: 1, nature: "Directed Force", warnings: [] };
  const ward = { ...forceEffect, energy: 3, element: "ward", nature: "Ward", projection: 0 };
  const psychic = { ...ward, element: "psychic", nature: "Psychic" };
  const water = { ...ward, element: "water", nature: "Water" };
  const context = { ids: ["source", "target"], links: [{ a: { id: "source" }, b: { id: "target" }, kind: "application" }],
    angle: 30, family: "rectilinear", projection: 0 };
  const propelled = combatProfile({ ...context, effects: [forceEffect, water] });
  assert.equal(propelled.movement, 30);
  assert.equal(propelled.power, 4);
  assert.equal(propelled.defense, 0);
  assert.equal(combatProfile({ ...context, effects: [forceEffect, psychic] }).mental, false);
  const mental = combatProfile({ ...context, effects: [ward, psychic] });
  assert.equal(mental.defense, 3);
  assert.equal(mental.mental, true);
  assert.ok(interpret([ward, psychic], context.ids, context.links).results.some(effect => effect.name === "Mental Ward"));
});

test("rune category comes from the drawn vertices and rejects mixed regions", () => {
  const modifier = stroke("m1:0", "m2:0", "m2:1");
  assert.equal(inferRuneCategory(force.strokes), "Element");
  assert.equal(inferRuneCategory([modifier]), "Modifier");
  assert.equal(inferRuneCategory([...force.strokes, modifier]), undefined);
  assert.equal(inferRuneCategory([stroke("e1:0", "m1:0")]), undefined);
  assert.equal(inferRuneCategory([]), undefined);
});

test("Vitality grants two Power per net modifier for healing or decay", () => {
  const vitality = { ...force, id: "vitality", name: "Vitality" };
  const triangles = [0, 3, 6, 9, 12, 15].map(i => stroke(`m2:${i}`, `m2:${i + 1}`, `m1:${i + 1}`, `m2:${i}`));
  const amplify = { id: "amplify", name: "Amplify", category: "Modifier", active: true, temporalIndex: 0, strokes: [triangles[0]] };
  for (const count of [0, 1, 6]) {
    const drawing = [...vitality.strokes, ...triangles.slice(0, count)];
    const recognition = recognizeRunes(drawing, [vitality, amplify]);
    const effect = evaluate(recognition, drawing, 0, 5, 5, 0, "vitality", 2);
    const context = { ids: ["life"], effects: [effect], links: [], angle: 0, family: "radial", projection: 0 };
    assert.equal(combatProfile(context).healing, 2 * count);
    assert.equal(combatProfile(context).power, 0);
  }
  const attenuate = { ...amplify, id: "attenuate", name: "Attenuate" };
  const drawing = [...vitality.strokes, ...triangles.slice(0, 3)];
  const effect = evaluate(recognizeRunes(drawing, [vitality, attenuate]), drawing, 0, 5, 5);
  const context = { ids: ["life"], effects: [effect], links: [], angle: 0, family: "radial", projection: 0 };
  const result = resolveManifestation(context);
  assert.equal(result.combat.power, 6);
  assert.equal(result.combat.type, "necrotic");
  assert.equal(result.combat.healing, 0);
  assert.match(result.description, /plants to wilt or flesh to decay/);
});

test("only a caster-centered zero-aperture ward becomes mental without Psychic", () => {
  const effect = { element: "ward", energy: 4, intensity: 4, projection: 0, area: 1, nature: "Ward", warnings: [] };
  const ward = { ids: ["ward"], effects: [effect], links: [], angle: 0, family: "rectilinear", projection: 0 };
  assert.equal(combatProfile(ward).mental, true);
  assert.equal(combatProfile(ward).defense, 4);
  assert.equal(combatProfile({ ...ward, angle: 30 }).mental, false);
  assert.equal(combatProfile({ ...ward, projection: 10 }).mental, false);
  const forceEffect = { ...effect, element: "force", projection: 1 };
  const carried = combatProfile({ ...ward, ids: ["ward", "force"], effects: [effect, forceEffect],
    links: [{ a: { id: "force" }, b: { id: "ward" }, kind: "application" }] });
  assert.equal(carried.movement, 15);
  assert.equal(carried.mental, false);
});

test("Ward wording stays generic as physical spell dimensions and power change", () => {
  const effect = { element: "ward", energy: 4, intensity: 4, projection: 0, area: 1, nature: "Ward", warnings: [] };
  const shield = { ids: ["ward"], effects: [effect], links: [], angle: 30, family: "rectilinear", projection: 0 };
  const text = describeWard(shield, combatProfile(shield));
  assert.equal(text, "A magical barrier reduces the Power of attacks it intercepts by the ward's Power, to a minimum of zero.");
  const wider = { ...shield, angle: 360, duration: 8, effects: [{ ...effect, area: 9, energy: 7 }] };
  assert.equal(describeWard(wider, combatProfile(wider)), text);
  const personal = { ...shield, angle: 0 };
  assert.match(describeWard(personal, combatProfile(personal)), /mental ward reduces the Power of mental effects/);
  const other = { ...shield, effects: [{ ...effect, element: "force" }] };
  assert.equal(describeWard(other, combatProfile(other)), undefined);
});

test("Create Water wording stays general as volume changes", () => {
  const water = { element: "water", energy: 10, intensity: 10, projection: 0, area: 1, nature: "Water", warnings: [] };
  const context = { ids: ["water"], effects: [water], links: [], angle: 360, family: "rectilinear", projection: 0 };
  const text = "You conjure water.";
  assert.equal(describeManifestation(context, combatProfile(context)), text);
  const larger = { ...context, effects: [{ ...water, energy: 25 }] };
  assert.equal(describeManifestation(larger, combatProfile(larger)), text);
  const empty = { ...context, effects: [{ ...water, energy: 0 }] };
  assert.equal(describeManifestation(empty, combatProfile(empty)), "This inscription produces no water.");
});

test("directed Force and Heat generate prose only when Force drives Heat", () => {
  const heat = { element: "heat", energy: 6, intensity: 6, projection: 0, area: 1, nature: "Fire", warnings: [] };
  const force = { ...heat, element: "force", projection: 6, nature: "Directed Force" };
  const context = { ids: ["force", "heat"], effects: [force, heat], angle: 0, family: "radial", projection: 0,
    links: [{ a: { id: "force" }, b: { id: "heat" }, kind: "application" }] };
  assert.equal(describeManifestation(context, combatProfile(context)), "You use magical force to propel fire.");
  const reversed = { ...context, links: [{ a: { id: "heat" }, b: { id: "force" }, kind: "application" }] };
  assert.equal(describeManifestation(reversed, combatProfile(reversed)), undefined);
});

test("every fundamental element has generic wording for a valid standalone sigil", () => {
  const base = { energy: 2, intensity: 2, projection: 0, area: 1, nature: "", warnings: [] };
  const cases = [
    ["heat", /warm the affected area/], ["water", /conjure water/], ["matter", /conjure solid matter/],
    ["air", /flow of air/], ["light", /emit light/], ["force", /impart motion/],
    ["psychic", /influence on the mind/], ["ward", /magical barrier/],
  ];
  const context = { ids: ["sigil"], links: [], angle: 30, family: "radial", projection: 0 };
  for (const [element, wording] of cases) {
    const spell = { ...context, effects: [{ ...base, element }] };
    assert.match(describeManifestation(spell, combatProfile(spell)), wording);
  }
  const negativeLight = { ...context, effects: [{ ...base, element: "light", energy: -1 }] };
  assert.match(describeManifestation(negativeLight, combatProfile(negativeLight)), /magical darkness/);
  const negativeHeat = { ...context, effects: [{ ...base, element: "heat", intensity: -1 }] };
  assert.match(describeManifestation(negativeHeat, combatProfile(negativeHeat)), /cooling the affected area/);
  const invalid = { ...context, effects: [{ ...base, element: "heat", warnings: ["Invalid Geometry"] }] };
  assert.equal(describeManifestation(invalid, combatProfile(invalid)), undefined);
});

test("staged Cold and Light through Water feed a touch-range invisibility cloak", () => {
  const base = { energy: 1, intensity: 1, projection: 0, area: 1, nature: "", warnings: [] };
  const context = {
    ids: ["water", "cold", "light", "cloak"],
    effects: [{ ...base, element: "water" }, { ...base, element: "heat", energy: -3, intensity: -3 },
      { ...base, element: "light" }, { ...base, element: "ward" }],
    links: [["cold", "water"], ["light", "water"], ["water", "cloak"]].map(([a, b], index) => ({
      a: { id: a }, b: { id: b }, kind: "application", stage: index + 1,
    })),
    angle: 0, family: "radial", projection: 0, duration: 9,
  };
  const result = resolveManifestation(context);
  assert.equal(result.invisibility, true);
  assert.equal(result.combat.mental, false);
  assert.equal(result.combat.defense, 0);
  assert.equal(result.combat.condition, "Invisible");
  assert.match(result.description, /creature you touch becomes invisible/);
  assert.deepEqual(result.stages.map(stage => stage.stage), [1, 2, 3]);

  const [cold, light, cloak] = context.links;
  for (const variation of [
    { ...context, links: [cold, light, { ...cloak, a: cloak.b, b: cloak.a }] },
    { ...context, links: [cold, light, { ...cloak, stage: 2 }] },
    { ...context, links: [{ ...cold, stage: 2 }, light, cloak] },
    { ...context, angle: 60 },
    { ...context, projection: 15 },
  ]) assert.equal(resolveManifestation(variation).invisibility, false);
});

test("Cold before Light refracts through ice only if the existing freezing threshold is met", () => {
  const base = { energy: 1, intensity: 1, projection: 0, area: 1, nature: "", warnings: [] };
  const cold = { ...base, element: "heat", energy: -1, intensity: -1 };
  const water = { ...base, element: "water" };
  const light = { ...base, element: "light" };
  const context = { ids: ["cold", "water", "light"], effects: [cold, water, light], angle: 60, family: "radial", projection: 0,
    links: [
      { a: { id: "cold" }, b: { id: "water" }, kind: "application", stage: 1 },
      { a: { id: "light" }, b: { id: "water" }, kind: "application", stage: 2 },
    ] };
  assert.equal(describeManifestation(context, combatProfile(context)), "You freeze the water, then refract light through the ice.");
  assert.equal(combatProfile(context).condition, "Blinded while exposed");

  const chilled = { ...context, effects: [{ ...cold, energy: -0.75, intensity: -0.75 }, water, light] };
  assert.equal(describeManifestation(chilled, combatProfile(chilled)), "You cool the water, then refract light through it.");
  const wardLink = { a: { id: "water" }, b: { id: "ward" }, kind: "application", stage: 3 };
  const barrier = { ...context, family: "rectilinear", angle: 180,
    ids: [...context.ids, "ward"], effects: [...context.effects, { ...base, element: "ward" }],
    links: [...context.links, wardLink] };
  assert.equal(resolveManifestation(barrier).prismaticWard, "ward");
  assert.equal(resolveManifestation(context).prismaticWard, undefined);
  assert.equal(resolveManifestation({ ...barrier, links: [...context.links, { ...wardLink, stage: 2 }] }).prismaticWard, undefined);

  const thirtyGallons = { ...water, energy: 30 };
  const belowThreshold = { ...context, effects: [{ ...cold, energy: -29 }, thirtyGallons, light] };
  const atThreshold = { ...context, effects: [{ ...cold, energy: -30 }, thirtyGallons, light] };
  assert.equal(resolveManifestation(belowThreshold).refractingSigils.size, 0);
  assert.equal(resolveManifestation(atThreshold).refractingSigils.has("light"), true);
  const reversed = { ...context, links: context.links.map(link => ({ ...link, stage: 3 - link.stage })) };
  assert.equal(describeManifestation(reversed, combatProfile(reversed)), "You refract light through the water, then freeze it.");
  assert.equal(combatProfile(reversed).condition, "");
  assert.deepEqual(describeManifestationStages(context, combatProfile(context)).map(step => step.result),
    ["The result is ice.", "Light refracts through the ice."]);
  assert.deepEqual(describeManifestationStages(chilled, combatProfile(chilled)).map(step => step.result),
    ["The result is chilled water.", "Light refracts through the chilled water."]);
  assert.deepEqual(describeManifestationStages(reversed, combatProfile(reversed)).map(step => step.result),
    ["Light refracts through the water.", "The result is ice."]);
});

test("Light with no displacement targets by touch regardless of aperture", () => {
  const light = { element: "light", energy: 1, intensity: 1, projection: 0, area: 1, nature: "Light", warnings: [] };
  const context = { ids: ["light"], effects: [light], links: [], angle: 0, family: "radial", projection: 0 };
  assert.equal(describeManifestation(context, combatProfile(context)), "You cause a target you touch to emit light.");
  const area = { ...context, angle: 60 };
  assert.equal(describeManifestation(area, combatProfile(area)), "You cause a target you touch to emit light.");
  const distant = { ...area, projection: 10 };
  assert.equal(describeManifestation(distant, combatProfile(distant)), "You create light.");

  const darkness = { ...area, angle: 360, duration: 7, effects: [{ ...light, energy: -2 }] };
  assert.match(describeManifestation(darkness, combatProfile(darkness)), /spreads from an object or point you touch and fills the area.*moves with it/);
  const displaced = { ...darkness, projection: 60 };
  assert.equal(describeManifestation(displaced, combatProfile(displaced)),
    "For the duration, magical darkness spreads from a point within range and fills the area. Light of greater strength can dispel this darkness.");
});

test("Water Jet uses Force intensity for Power and Displacement for travel", () => {
  const water = { element: "water", energy: 1, intensity: 1, projection: 0, area: 1, nature: "Water", warnings: [] };
  const force = { ...water, element: "force", energy: 3, intensity: 3, projection: 6 };
  const context = { ids: ["force", "water"], effects: [force, water], angle: 0, family: "radial", projection: 0,
    links: [{ a: { id: "force" }, b: { id: "water" }, kind: "application", stage: 2 }] };
  const jet = resolveManifestation(context);
  assert.equal(jet.combat.power, 3);
  assert.equal(jet.combat.type, "bludgeoning");
  assert.equal(jet.combat.movement, 90);
  assert.deepEqual([...jet.propelledWater], ["water"]);
  assert.equal(jet.stages[0].stage, 2);
  assert.equal(jet.stages[0].connection, "Force \u2192 Water");
  assert.match(jet.description, /water jet/);
  const current = resolveManifestation({ ...context, effects: [{ ...force, intensity: 2 }, { ...water, energy: 15 }] });
  assert.equal(current.combat.power, 0);
  assert.equal(current.combat.movement, 90);
  assert.match(current.description, /current/);
});

test("linked matching manifestations add five feet per net Disperse", () => {
  const heal = { element: "vitality", nature: "Vitality", energy: 12, intensity: 0.75, area: 16,
    spread: 3, projection: 0, warnings: [] };
  const links = Array.from({ length: 5 }, (_, i) => ({
    a: { id: String(i) }, b: { id: String(i + 1) }, kind: "synthesis",
  }));
  const effects = Array(6).fill(heal);
  const area = pooledManifestationArea(effects, links);
  assert.equal(spellGeometry(0, 0, 360, 5, false, area).radius, 90);
  assert.equal(pooledManifestationArea([heal], []), undefined);
  assert.equal(pooledManifestationArea([heal, { ...heal, element: "water" }], links.slice(0, 1)), undefined);
  assert.equal(pooledManifestationArea(effects, [...links, { ...links[0], stage: 2 }]), undefined);
});

test("propulsion carries the water state at its stage regardless of inscription order", () => {
  const base = { energy: 1, intensity: 1, area: 1, projection: 0, nature: "", warnings: [] };
  const context = {
    ids: ["cold", "water", "force", "other-water"],
    effects: [
      { ...base, element: "heat", energy: -1, intensity: -1 },
      { ...base, element: "water" },
      { ...base, element: "force", intensity: 3 },
      { ...base, element: "water" },
    ],
    angle: 0, family: "radial", projection: 0,
    links: [
      { a: { id: "cold" }, b: { id: "water" }, kind: "application", stage: 1 },
      { a: { id: "force" }, b: { id: "water" }, kind: "application", stage: 2 },
      { a: { id: "force" }, b: { id: "other-water" }, kind: "application", stage: 3 },
    ],
  };
  const first = resolveManifestation(context);
  assert.match(first.stages[1].result, /drives ice/);
  assert.match(first.stages[2].result, /water jet/);
  const permuted = resolveManifestation({ ...context, ids: [...context.ids].reverse(),
    effects: [...context.effects].reverse(), links: [...context.links].reverse() });
  assert.deepEqual(permuted.stages, first.stages);
  assert.equal(permuted.combat.power, first.combat.power);
  const lateFreeze = resolveManifestation({ ...context, links: context.links.map(link =>
    link.a.id === "cold" ? { ...link, stage: 4 } : link) });
  assert.match(lateFreeze.stages[0].result, /water jet/);
  assert.equal(lateFreeze.combat.power, first.combat.power);
});

test("final staged recipients determine diagram targets regardless of sigil order", () => {
  const effect = element => ({ element, energy: 1, intensity: 1, area: 1, projection: 0, nature: "", warnings: [] });
  const context = {
    ids: ["ward", "water", "light"], effects: ["ward", "water", "light"].map(effect),
    angle: 180, family: "rectilinear", projection: 0,
    links: [
      { a: { id: "water" }, b: { id: "ward" }, kind: "application", stage: 3 },
      { a: { id: "light" }, b: { id: "water" }, kind: "application", stage: 2 },
    ],
  };
  assert.deepEqual(resolveManifestation(context).finalTargets, ["ward"]);
  const reversed = { ...context, links: context.links.map(link => ({ ...link, stage: 5 - link.stage })) };
  assert.deepEqual(resolveManifestation(reversed).finalTargets, ["water"]);
});

test("recognized mixtures produce descriptions from their existing thresholds", () => {
  const base = { energy: 1, intensity: 1, area: 1, projection: 0, nature: "", warnings: [] };
  const context = {
    ids: ["water", "matter"], effects: [{ ...base, element: "water" }, { ...base, element: "matter" }],
    angle: 360, family: "radial", projection: 0,
    links: [{ a: { id: "water" }, b: { id: "matter" }, kind: "application", stage: 1 }],
  };
  const mud = resolveManifestation(context);
  assert.equal(mud.description, "Water and solid material mix into mud.");
  assert.equal(mud.stages[0].result, mud.description);
  assert.equal(mud.combat.power, 0);
});

test("Matter weight and density scale propelled impact without changing the Force threshold", () => {
  assert.deepEqual([-3, -2, -1, 0, 1, 2, 6].map(matterWeight), [0.125, 0.25, 0.5, 1, 5, 10, 30]);
  const base = { energy: 1, area: 1, intensity: 1, projection: 0, nature: "", warnings: [] };
  const matter = { ...base, element: "matter", mass: 1, spread: 0 };
  const force = { ...base, element: "force", intensity: 4 };
  const context = { ids: ["force", "matter"], effects: [force, matter], angle: 0, family: "radial", projection: 0,
    links: [{ a: { id: "force" }, b: { id: "matter" }, kind: "application" }] };
  assert.equal(combatProfile(context).power, 4);
  assert.equal(combatProfile({ ...context, effects: [{ ...force, intensity: 3 }, matter] }).power, 0);
  assert.equal(matterProperties({ ...matter, mass: 30, spread: -6 }).density, 210);
  const densePower = combatProfile({ ...context, effects: [force, { ...matter, mass: 30, spread: -6 }] }).power;
  assert.equal(densePower, 8);
  assert.equal(combatProfile({ ...context, effects: [{ ...force, intensity: 64 }, { ...matter, mass: 30, spread: -6 }] }).power, 128);
  assert.equal(matterProperties({ ...matter, mass: 0.5 }).impactMultiplier, 0.7);
  assert.equal(matterProperties({ ...matter, mass: 0 }).impactMultiplier, 0);
});

test("independent Force and Matter pairs describe the count and mass per projectile", () => {
  const base = { energy: 1, area: 1, intensity: 4, projection: 0, nature: "", warnings: [] };
  const force = { ...base, element: "force" };
  const matter = { ...base, element: "matter", mass: 30 };
  const context = {
    ids: ["f1", "m1", "f2", "m2", "f3", "m3"],
    effects: [force, matter, force, matter, force, matter],
    angle: 0, family: "radial", projection: 0,
    links: [1, 2, 3].map(n => ({ a: { id: "f" + n }, b: { id: "m" + n }, kind: "application" })),
  };
  assert.equal(resolveManifestation(context).description, "You propel three independent 30-lb masses of solid matter.");
  const mixed = { ...context, effects: [force, { ...matter, mass: 5 }, force, matter, force, matter] };
  assert.equal(resolveManifestation(mixed).description, "You propel three independent masses of solid matter weighing 5 lb, 30 lb, and 30 lb.");
});
