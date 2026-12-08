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
const { generateLegacyRuneTemplatePoints, generateMatrixPoints } = await import("../src/engine/geometry.ts");
const { recognizeRunes } = await import("../src/engine/recognition.ts");
const { movePolarShape, pastePolarShape } = await import("../src/engine/polarMove.ts");
const { sigilEquilibrium, sigilEquilibriumAnalysis } = await import("../src/engine/equilibrium.ts");
const { modifierConnectionInk, sigilInk, spellInk, spellRingInk } = await import("../src/engine/ink.ts");
const { suggestEquilibriumMove } = await import("../src/engine/equilibriumHelp.ts");
const { evaluate } = await import("../src/engine/evaluation.ts");
const { combatProfile } = await import("../src/engine/combat.ts");
const { inferRuneCategory } = await import("../src/engine/runes.ts");
const { interpret } = await import("../src/engine/interpretation.ts");
const { describeManifestation, describeManifestationStages, describeWard, resolveManifestation } = await import("../src/engine/manifestationDescription.ts");
const { creationConcentration, manifestationCoverage, manifestationHexDistance, manifestationHexes, manifestationOutlines, pooledManifestation, pooledManifestationArea } = await import("../src/engine/spellGeometry.ts");
const { materialOutput, netSpread, runicEnergy, thermalEffect, CORE_ELEMENTS, elementalBaseEnergy, elementalIntensity, matterProperties, relativeElementArea, sigilPower, waterVolumeLabel, waterEffect } = await import("../src/engine/elementalLaws.ts");
const { sigilFootprint, wardBarrierLabel } = await import("../src/engine/sigilFootprint.ts");
const { wardHexBoundary } = await import("../src/engine/hexGrid.ts");
hooks.deregister();

const vertices = new Map(generateMatrixPoints(5).map(({ id, x, y }) => [id, { x, y }]));
test("spell apertures select whole hexes by distance and heading", () => {
  assert.equal(manifestationHexDistance(0, 0, 0), 0);
  assert.equal(manifestationHexDistance(1, 0, 0), Infinity);
  assert.equal(manifestationHexDistance(2, 0, 30), 2);
  assert.equal(manifestationHexDistance(1, -1, 30), Infinity);
  assert.equal(manifestationHexDistance(1, -1, 120), 1);
  assert.equal(manifestationHexDistance(-2, 1, 360), 2);
  assert.deepEqual(manifestationHexes(7, 0), manifestationHexes(7, 360));
  assert.equal(manifestationHexes(7, 360).filter(({ q, r }) => manifestationHexDistance(q, r, 360) === 1).length, 6);
  const narrow = manifestationHexes(19, 30);
  assert.equal(narrow.length, 19);
  assert.ok(narrow.every(({ q, r }) => manifestationHexDistance(q, r, 30) !== Infinity));
});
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
  const moved = movePolarShape(drawing, [0], points, vertex("m2:0"), vertex("m2:6"));
  assert.deepEqual(moved[0], stroke("m2:6", "m2:7", "m1:7", "m2:6"));
  assert.deepEqual(moved.slice(1), force.strokes);
  assert.deepEqual(recognizeRunes(moved, [force, modifier]).matches.map(match => match.rune.id).sort(), ["amplify", "force"]);
  assert.equal(movePolarShape(drawing, [0], points, vertex("m2:0"), vertex("m1:0")), null);
  assert.equal(movePolarShape(drawing, [0], points, vertex("m2:0"), vertex("e1:0")), null);
  assert.equal(movePolarShape([...drawing, moved[0]], [0], points, vertex("m2:0"), vertex("m2:6")), null);
});

test("moving a multi-stroke elemental rune rotates the whole rune about the center", () => {
  const points = generateMatrixPoints(5);
  const vertex = id => points.find(point => point.id === id);
  const moved = movePolarShape(force.strokes, [0, 1], points, vertex("e1:0"), vertex("e1:1"));
  assert.deepEqual(moved, [element(0, 5, 3, 2), element(1, null)]);
  assert.equal(recognizeRunes(moved, [force]).matches[0].rune.id, "force");
});

test("modifier ink counts one interval between the remaining two rings", () => {
  assert.equal(modifierConnectionInk(...stroke("m1:2", "m2:2")), 1);
  assert.equal(modifierConnectionInk(...stroke("m2:1", "m2:2")), 1);
  assert.equal(modifierConnectionInk(...element(0, 1)), 0);
});

test("equal opposite ink balances despite different modifier identities", () => {
  const strokes = [
    stroke("m1:2", "m2:2"),
    stroke("m1:11", "m2:11"),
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
  const { midpoint } = sigilEquilibriumAnalysis(result, strokes);
  assert.ok(Math.hypot(midpoint.x, midpoint.y) < 1e-9);
  assert.equal(sigilEquilibriumAnalysis({ matches: [result.matches[2]] }, strokes).midpoint, null);
  assert.equal(sigilEquilibrium({ matches: [result.matches[2]] }, strokes), 1);
  const unbalanced = [strokes[0], stroke("m1:11", "m2:10")];
  const withElement = sigilEquilibrium(result, [...unbalanced, ...force.strokes]);
  assert.ok(withElement < 2);
  assert.equal(withElement, sigilEquilibrium({ matches: result.matches.slice(0, 2) }, unbalanced));
});

test("rotating modifier ink together leaves equilibrium unchanged", () => {
  const points = generateMatrixPoints(5);
  const vertex = id => points.find(point => point.id === id);
  const strokes = [stroke("m1:2", "m2:2"), stroke("m2:8", "m2:9")];
  const moved = movePolarShape(strokes, [0, 1], points, vertex("m1:2"), vertex("m1:3"));
  const result = { matches: [{ rune: { category: "Modifier" }, strokeIndices: [0, 1] }] };
  assert.ok(Math.abs(sigilEquilibrium(result, strokes) - sigilEquilibrium(result, moved)) < 1e-8);
});

test("Bonfire costs 17 strokes plus the two whole-ink ring costs", () => {
  const heat = [element(0, 2), element(0, 4), element(0, null)];
  const triangles = [0, 6, 12].map(i => stroke(`m2:${i}`, `m2:${i + 1}`, `m1:${i + 1}`, `m2:${i}`));
  const arrow = [stroke("m1:2", "m2:2"), stroke("m2:1", "m2:2"), stroke("m2:2", "m2:3")];
  assert.deepEqual(sigilInk([...heat, ...triangles, ...arrow]), {
    lines: 17, innerCircle: 9, outerCircle: 18, discountPercent: 0, multiplier: 1, total: 44,
  });
  assert.equal(sigilInk([]).total, 0);
  assert.equal(sigilInk([element(0, 3)]).total, sigilInk([element(0, null, 3)]).total);
});

test("pasting a shape preserves the source and only accepts a valid free destination", () => {
  const points = generateMatrixPoints(5);
  const vertex = id => points.find(point => point.id === id);
  const triangle = stroke("m2:0", "m2:1", "m1:1", "m2:0");
  const anchor = vertex("m2:0");
  const target = vertex("m2:6");
  const pasted = pastePolarShape([triangle], [triangle], points, anchor, target);
  assert.deepEqual(pasted, [triangle, stroke("m2:6", "m2:7", "m1:7", "m2:6")]);
  assert.equal(pastePolarShape([triangle], [triangle], points, anchor, anchor), null);
  assert.equal(pastePolarShape(pasted, [triangle], points, anchor, target), null);
  assert.deepEqual(pastePolarShape([], [triangle], points, anchor, anchor), [triangle]);
});

test("sigil equilibrium rounds upward in 0.05 steps before evaluation", () => {
  const a = stroke("m1:2", "m2:2");
  const b = stroke("m1:11", "m2:10");
  const result = { matches: [{ rune: { category: "Modifier" }, strokeIndices: [0, 1] }] };
  const scores = sigilEquilibriumAnalysis(result, [a, b]);
  const raw = .5 + 1.5 * (.75 * scores.balance + .25 * scores.symmetry);
  assert.equal(scores.multiplier, Math.ceil(raw * 20) / 20);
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
  const lines = [stroke("m1:0", "m2:0"), stroke("m1:1", "m2:0")];
  const result = { matches: [{ rune: { category: "Modifier" }, strokeIndices: [0, 1] }] };
  const scores = sigilEquilibriumAnalysis(result, lines);
  assert.equal(scores.symmetry, 1);
  assert.ok(scores.balance < 1);
  assert.ok(scores.multiplier < 2);
});

test("excellent ink balance alone cannot earn 2.00 without symmetry", () => {
  const stems = [stroke("m1:0", "m2:0"), stroke("m1:9", "m2:9")];
  // Replicate the opposing ink to isolate the effect of a nearly balanced but asymmetric extra line.
  const drawing = [...Array.from({ length: 8 }, () => stems).flat(), stroke("m1:2", "m1:3")];
  const result = { matches: [{ rune: { category: "Modifier" }, strokeIndices: drawing.map((_, index) => index) }] };
  const scores = sigilEquilibriumAnalysis(result, drawing);
  assert.ok(scores.balance > .95);
  assert.ok(scores.symmetry < .95);
  assert.equal(scores.multiplier, 1.95);
});

test("equilibrium preserves discounts below and above the existing symmetry threshold", () => {
  const stems = [stroke("m1:0", "m2:0"), stroke("m1:9", "m2:9")];
  const below = [...stems, ...stems, ...stems, stroke("m1:2", "m1:3")];
  const low = sigilEquilibriumAnalysis({
    matches: [{ rune: { category: "Modifier" }, strokeIndices: below.map((_, index) => index) }],
  }, below);
  assert.ok(low.score < .95);
  assert.ok(sigilInk(below, low.multiplier).discountPercent > 0);
  for (const [pairs, expectedDiscount] of [[9, 19], [10, 19], [20, 20]]) {
    const strokes = [...Array.from({ length: pairs }, () => stems).flat(), stroke("m1:2", "m1:3")];
    const result = { matches: [{ rune: { category: "Modifier" }, strokeIndices: strokes.map((_, index) => index) }] };
    const scores = sigilEquilibriumAnalysis(result, strokes);
    assert.ok(scores.balance >= .95);
    assert.ok(scores.score >= .95 && scores.score <= 1);
    assert.equal(scores.symmetry >= .95, pairs >= 10);
    assert.equal(sigilInk(strokes, scores.multiplier).discountPercent, expectedDiscount);
  }
});

test("balanced oversaturated sigils receive the ink discount exactly once", () => {
  const stems = [stroke("m1:0", "m2:0"), stroke("m1:9", "m2:9")];
  const matches = [
    { rune: { name: "Heat", category: "Element" }, strokeIndices: [] },
    ...Array.from({ length: 8 }, (_, index) => ({
      rune: { name: "Amplify", category: "Modifier" }, strokeIndices: [index],
    })),
  ];
  const balanced = Array.from({ length: 8 }, (_, index) => stems[index % 2]);
  const asymmetric = Array(8).fill(stems[0]);
  const result = { matches, unrecognizedStrokeIndices: [] };
  const effect = evaluate(result, balanced, 0, 5, 5);
  const other = evaluate(result, asymmetric, 0, 5, 5);
  assert.equal(effect.equilibriumScores.score, 1);
  assert.equal(effect.saturation.totalExcess, 2);
  assert.deepEqual(effect.saturation, other.saturation);
  assert.deepEqual(other.warnings, []);
  assert.equal(effect.energy, other.energy);
  assert.equal(effect.intensity, other.intensity);
  const base = sigilInk(balanced);
  assert.equal(effect.inkBreakdown.discountPercent, 20);
  assert.equal(effect.ink, base.total * 0.8);
  assert.equal(spellInk({ parts: [{ id: "sigil" }], links: [], angle: 0, time: 0 }, [effect.ink]),
    spellRingInk(0, 0) + base.total * 0.8);
});

test("casting circle costs are fixed and both arcs grow by their drawn steps", () => {
  assert.equal(spellRingInk(0, 0), 54);
  assert.equal(spellRingInk(30, 0), 57.5);
  assert.equal(spellRingInk(360, 0), 96);
  assert.equal(spellRingInk(0, 1), 66.75);
  assert.equal(spellRingInk(30, 1), 70.25);
  assert.equal(spellRingInk(0, 12), 207);
});

test("saturation flags recognized Amplify counts above six without changing geometry", () => {
  assert.equal([...vertices.keys()].filter(id => id.startsWith("m")).length, 36);
  assert.equal(vertices.has("m3:0"), false);
  const triangles = Array.from({ length: 9 }, (_, n) => {
    const i = 2 * n;
    return stroke(`m2:${i}`, `m2:${i + 1}`, `m1:${i + 1}`, `m2:${i}`);
  });
  const modifier = { id: "amplify", name: "Amplify", category: "Modifier",
    active: true, temporalIndex: 0, strokes: [triangles[0]] };
  for (const count of [6, 7, 9]) {
    const drawing = [...force.strokes, ...triangles.slice(0, count)];
    const recognition = recognizeRunes(drawing, [force, modifier]);
    assert.equal(recognition.matches.length, count + 1);
    const effect = evaluate(recognition, drawing, 0, 5, 5);
    assert.deepEqual(effect.warnings, []);
    assert.equal(effect.saturation.status, count > 6 ? "oversaturated" : "saturated");
    assert.equal(effect.saturation.totalExcess, count - 6);
    assert.deepEqual(effect.saturation.modifiers, [{ type: "amplify", count, excess: count - 6 }]);
    assert.equal(effect.energy, count);
  }
});

test("Water uses the same signed energy scale as Heat with its own output constant", () => {
  const levels = [-6, -3, -2, -1, 0, 1, 6];
  assert.deepEqual(levels.map(net => elementalBaseEnergy("water", net)), [-18, -9, -6, -3, 0, 3, 18]);
  assert.deepEqual(levels.map(net => elementalBaseEnergy("water", net)), levels.map(net => 3 * elementalBaseEnergy("heat", net)));
  for (let net = -5; net <= 6; net++) assert.ok(elementalBaseEnergy("water", net) > elementalBaseEnergy("water", net - 1));
});

test("Water effect names follow the direction of volume", () => {
  assert.deepEqual([-36, 0, 36].map(waterEffect), ["Destroy Water", "No Water Effect", "Create Water"]);
});

test("Attenuating a legacy Water rune removes moisture, and Condense raises concentration", () => {
  const water = { ...force, id: "water", name: "Water", canGoNegative: false };
  const condense = { name: "Condense", category: "Modifier" };
  const matches = [water, { name: "Attenuate", category: "Modifier" }, condense, condense]
    .map(rune => ({ rune, strokeIndices: [], center: null }));
  const recognition = { matches, unrecognizedStrokeIndices: [] };
  const plain = evaluate({ ...recognition, matches: matches.slice(0, 2) }, [], 0, 5, 5);
  const condensed = evaluate(recognition, [], 0, 5, 5);
  assert.equal(plain.energy, -3);
  assert.equal(condensed.energy, -3);
  assert.equal(condensed.intensity, 2 * plain.intensity);
  const standalone = { ids: ["water"], effects: [condensed], links: [], family: "radial", angle: 0, projection: 0 };
  assert.match(describeManifestation(standalone, combatProfile(standalone)), /draw moisture/);
  const linked = {
    ...standalone,
    ids: ["water", "force"],
    effects: [condensed, { ...condensed, element: "force", energy: 8, intensity: 8 }],
    links: [{ a: { id: "force" }, b: { id: "water" }, kind: "application", stage: 1 }],
  };
  assert.equal(combatProfile(linked).power, 0);
  assert.deepEqual(interpret(linked.effects, linked.ids, linked.links).results, []);
});

test("Water uses the 1, 3, 6 progression while equilibrium discounts the full sigil cost", () => {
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
  assert.deepEqual(casts.map(cast => cast.energy), [1, 3, 6]);
  const amplifiedDrawing = [...water.strokes, triangle];
  const adjusted = evaluate(recognizeRunes(amplifiedDrawing, runes), amplifiedDrawing, 0, 5, 5, 0, "water", 1.25, { water: 8 });
  assert.equal(adjusted.energy, 10);
  assert.equal(adjusted.intensity, 10);
  assert.equal(casts[2].equilibrium, 2);
  assert.equal(casts[2].inkBreakdown.discountPercent, 20);
  assert.ok(Math.abs(casts[2].ink - (0.8 * (9 + 18 + 9))) < 1e-9);
  assert.equal(casts[2].inkBreakdown.innerCircle, 9);
  assert.equal(casts[2].inkBreakdown.outerCircle, 18);
  assert.equal(sigilInk([triangle], 1.5).discountPercent, 10);
  assert.equal(sigilInk([triangle], .5).discountPercent, 0);
});

test("area-conserving Ward retains its full Power at every aperture", () => {
  const wardRune = { ...force, id: "ward", name: "Ward" };
  const triangles = [0, 6, 12].map(i => stroke(`m2:${i}`, `m2:${i + 1}`, `m1:${i + 1}`, `m2:${i}`));
  const amplify = { id: "amplify", name: "Amplify", category: "Modifier", active: true, temporalIndex: 0, strokes: [triangles[0]] };
  const drawing = [...wardRune.strokes, ...triangles];
  const effect = evaluate(recognizeRunes(drawing, [wardRune, amplify]), drawing, 0, 5, 5);
  const ward = { ids: ["shield"], effects: [effect], links: [], family: "rectilinear", projection: 0, angle: 0 };
  assert.equal(effect.energy, 3);
  assert.equal(elementalBaseEnergy("ward", 9, false, { ward: 1 / 6 }), 9);
  assert.deepEqual([-1, 0, 1, 2].map(spread => wardBarrierLabel(spread)), ["Self", "Encloses 1 hex", "Encloses 7 hexes", "Encloses 19 hexes"]);
  for (const [angle, directions] of [[0, 0], [30, 1], [60, 1], [90, 2], [120, 2], [180, 3], [240, 4], [300, 5], [360, 6]]) {
    const resolved = combatProfile({ ...ward, angle, effects: [{ ...effect, energy: 9, sigilEnergy: 9 }] });
    assert.equal(resolved.wardPower, 9);
    assert.equal(resolved.wardDirections, directions);
    assert.equal(resolved.defense, 9);
  }
  const enclosure = { ...ward, projection: 15, angle: 360, effects: [{ ...effect, spread: 3 }] };
  const enclosed = combatProfile(enclosure);
  assert.equal(enclosed.wardDirections, 6);
  assert.equal(enclosed.defense, 3);
  assert.equal(combatProfile({ ...enclosure, effects: [{ ...effect, energy: 2, spread: 3 }] }).defense, 2);
  assert.equal(combatProfile({ ...enclosure, angle: 0 }).defense, 3);
  assert.equal(combatProfile({ ...enclosure, projection: 0 }).mental, false);
  const attenuate = { ...amplify, id: "attenuate", name: "Attenuate" };
  for (const [strokes, templates, power] of [
    [wardRune.strokes, [wardRune], 0],
    [[...wardRune.strokes, triangles[0]], [wardRune, attenuate], 0],
  ]) {
    const reduced = evaluate(recognizeRunes(strokes, templates), strokes, 0, 5, 5);
    assert.equal(combatProfile({ ...ward, effects: [reduced] }).defense, power);
  }
});

test("Ward coverage follows a continuous share of the outer hex perimeter", () => {
  const singleHex = [{ q: 0, r: 0 }];
  assert.deepEqual([0, 1, 2, 6].map(directions => wardHexBoundary(singleHex, directions).length), [0, 2, 3, 7]);
  const footprint = manifestationHexes(19, 360);
  const half = wardHexBoundary(footprint, 3);
  const full = wardHexBoundary(footprint, 6);
  assert.equal(half.length, 16);
  assert.equal(full.length, 31);
  assert.deepEqual(half, full.slice(0, half.length));
  for (let i = 1; i < full.length; i++) {
    const [x, y] = full[i], [prevX, prevY] = full[i - 1];
    assert.ok(Math.abs(Math.hypot(x - prevX, y - prevY) - 1) < 1e-9);
  }
  assert.ok(Math.hypot(full[0][0] - full.at(-1)[0], full[0][1] - full.at(-1)[1]) < 1e-9);
});

test("a contributing Ward keeps its outline when other Wards receive the final connections", () => {
  const ward = { element: "ward", energy: 9, area: 1, intensity: 9, projection: 0, spread: 0, nature: "Ward", warnings: [] };
  const effects = [ward, { ...ward, energy: 3, projection: 3, spread: 3 }, { ...ward, energy: 3, spread: 6 }];
  const ids = ["small", "displaced", "wide"];
  const links = ids.slice(1).map(id => ({ a: { id: "small" }, b: { id }, kind: "application" }));
  const context = { effects, ids, links, angle: 60, family: "radial", projection: 15 };
  const resolved = resolveManifestation(context);
  assert.equal(resolved.combat.defense, 15);
  assert.deepEqual(resolved.finalTargets, ["displaced", "wide"]);
  assert.equal(pooledManifestation(effects, ids, links), undefined);
  assert.deepEqual(manifestationOutlines(effects, ids, resolved.finalTargets), effects);
});

test("Force still propels effects and only Ward provides linked mental defense", () => {
  const forceEffect = { element: "force", energy: 4, intensity: 4, projection: 2, area: 1, nature: "Directed Force", warnings: [] };
  const ward = { ...forceEffect, energy: 3, element: "ward", nature: "Ward", projection: 0 };
  const psychic = { ...ward, element: "psychic", nature: "Psychic" };
  const water = { ...ward, element: "water", nature: "Water" };
  const context = { ids: ["source", "target"], links: [{ a: { id: "source" }, b: { id: "target" }, kind: "application" }],
    angle: 30, family: "rectilinear", projection: 0 };
  const propelled = combatProfile({ ...context, effects: [forceEffect, water] });
  assert.equal(propelled.movement, 10);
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

test("Vitality scales linearly for healing or decay", () => {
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

  const positiveOnly = { ...vitality, canGoNegative: false };
  const reduced = evaluate(recognizeRunes(drawing, [positiveOnly, attenuate]), drawing, 0, 5, 5);
  assert.equal(reduced.energy, 0);
});

test("only a condensed caster-centered Ward at zero aperture becomes mental without Psychic", () => {
  const effect = { element: "ward", energy: 4, intensity: 4, projection: 0, area: 1, spread: -1, nature: "Ward", warnings: [] };
  const ward = { ids: ["ward"], effects: [effect], links: [], angle: 0, family: "rectilinear", projection: 0 };
  assert.equal(combatProfile(ward).mental, true);
  assert.equal(combatProfile(ward).defense, 4);
  const neutralSpread = combatProfile({ ...ward, effects: [{ ...effect, spread: 0 }] });
  assert.equal(neutralSpread.mental, false);
  assert.equal(neutralSpread.wardDirections, 0);
  assert.equal(combatProfile({ ...ward, angle: 30 }).mental, false);
  assert.equal(combatProfile({ ...ward, projection: 10 }).mental, false);
  const forceEffect = { ...effect, element: "force", projection: 1 };
  const carried = combatProfile({ ...ward, ids: ["ward", "force"], effects: [effect, forceEffect],
    links: [{ a: { id: "force" }, b: { id: "ward" }, kind: "application" }] });
  assert.equal(carried.movement, 5);
  assert.equal(carried.mental, false);
});

test("Ward wording stays generic as physical spell dimensions and power change", () => {
  const effect = { element: "ward", energy: 4, intensity: 4, projection: 0, area: 1, nature: "Ward", warnings: [] };
  const shield = { ids: ["ward"], effects: [effect], links: [], angle: 30, family: "rectilinear", projection: 0 };
  const text = describeWard(shield, combatProfile(shield));
  assert.equal(text, "A magical barrier reduces the Power of attacks it intercepts by the ward's Power, to a minimum of zero.");
  const wider = { ...shield, angle: 360, duration: 8, effects: [{ ...effect, area: 9, energy: 7 }] };
  assert.equal(describeWard(wider, combatProfile(wider)), text);
  const personal = { ...shield, angle: 0, effects: [{ ...effect, spread: -1 }] };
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
    ["air", /conjure air/], ["light", /emit light/], ["force", /impart motion/],
    ["psychic", /influence on the mind/], ["ward", /magical barrier/],
  ];
  const context = { ids: ["sigil"], links: [], angle: 30, family: "radial", projection: 0 };
  for (const [element, wording] of cases) {
    const spell = { ...context, effects: [{ ...base, element }] };
    assert.match(describeManifestation(spell, combatProfile(spell)), wording);
  }
  const negativeAir = { ...context, effects: [{ ...base, element: "air", energy: -64 }] };
  assert.match(describeManifestation(negativeAir, combatProfile(negativeAir)), /remove air/);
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
  assert.equal(jet.combat.movement, 30);
  assert.deepEqual([...jet.propelledWater], ["water"]);
  assert.equal(jet.stages[0].stage, 2);
  assert.equal(jet.stages[0].connection, "Force \u2192 Water");
  assert.match(jet.description, /water jet/);
  const moreWater = { ...water, energy: 150 };
  assert.equal(combatProfile({ ...context, effects: [force, moreWater] }).power, 3);
  assert.equal(combatProfile({ ...context, ids: ["water"], effects: [moreWater], links: [] }).power, 0);
  const current = resolveManifestation({ ...context, effects: [{ ...force, intensity: 2 }, { ...water, energy: 15 }] });
  assert.equal(current.combat.power, 0);
  assert.equal(current.combat.movement, 30);
  assert.match(current.description, /current/);
});

test("linked matching manifestations add area factors and footprint hexes separately", () => {
  const heal = { element: "vitality", nature: "Vitality", energy: 12, intensity: 4, area: 3,
    spread: 3, projection: 0, warnings: [] };
  const links = Array.from({ length: 5 }, (_, i) => ({
    a: { id: String(i) }, b: { id: String(i + 1) }, kind: "synthesis",
  }));
  const effects = Array(6).fill(heal);
  const area = pooledManifestationArea(effects, links);
  assert.equal(area, 18);
  const combined = pooledManifestation(effects, effects.map((_, index) => String(index)), links);
  assert.equal(combined.footprintHexCount, 114);
  assert.equal(combined.intensity, 4);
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
  assert.deepEqual([-3, -2, -1, 0, 1, 2, 6].map(net => elementalBaseEnergy("matter", net)), [-9, -6, -3, 0, 3, 6, 18]);
  const base = { energy: 1, area: 1, intensity: 1, projection: 0, nature: "", warnings: [] };
  const matter = { ...base, element: "matter", mass: 1, spread: 0 };
  const force = { ...base, element: "force", intensity: 4 };
  const context = { ids: ["force", "matter"], effects: [force, matter], angle: 0, family: "radial", projection: 0,
    links: [{ a: { id: "force" }, b: { id: "matter" }, kind: "application" }] };
  assert.equal(combatProfile({ ...context, effects: [force, { ...matter, energy: -1 }] }).power, 0);
  const denseMatter = { ...matter, mass: 30, spread: -6 };
  assert.equal(combatProfile({ ...context, ids: ["matter"], effects: [denseMatter], links: [] }).power, 0);
  assert.equal(combatProfile({ ...context, links: [] }).power, 0);
  assert.equal(combatProfile({ ...context,
    links: [{ a: { id: "matter" }, b: { id: "force" }, kind: "application" }],
  }).power, 0);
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

test("Air creates or removes volume on the signed scale by default", () => {
  assert.deepEqual([-6, -1, 0, 1, 6].map(net => elementalBaseEnergy("air", net)), [-18, -3, 0, 3, 18]);
  assert.equal(elementalBaseEnergy("air", -1, false), 0);
});

test("Standalone Air has no damage Power and Psychic uses Heat's signed damage threshold", () => {
  const profile = (element, intensity) => combatProfile({
    ids: [element], links: [], angle: 0, family: "radial", projection: 0,
    effects: [{ element, energy: intensity, intensity, area: 1, projection: 0, nature: element, warnings: [] }],
  });
  for (const intensity of [-36, 36]) assert.equal(profile("air", intensity).power, 0);
  for (const intensity of [-4, 4]) assert.equal(profile("psychic", intensity).power, 0);
  for (const intensity of [-5, 5]) {
    assert.equal(profile("psychic", intensity).power, 5);
    assert.equal(profile("psychic", intensity).type, "psychic");
  }
});

test("Linked Psychic pools Energy and Spread when only one sigil adds displacement", () => {
  const psychic = { element: "psychic", nature: "Psychic", energy: 9, intensity: 9,
    area: 1, spread: 0, projection: 0, warnings: [] };
  const effects = [psychic, { ...psychic, energy: 4, intensity: 3, spread: 1, projection: 4 }];
  const ids = ["a", "b"];
  const links = [{ a: { id: "a" }, b: { id: "b" }, kind: "synthesis" }];
  const combined = pooledManifestation(effects, ids, links);
  assert.equal(combined.sigilEnergy, 13);
  assert.equal(combined.spread, 1);
  assert.equal(combined.projection, 4);
  assert.equal(combined.footprintHexCount, 1);
  assert.equal(combatProfile({ effects, ids, links, angle: 0, family: "radial", projection: 20 }).power, 13);
});

test("legacy outward modifiers recognize on the two-ring grid without matching inward triangles", () => {
  const legacy = new Map(generateLegacyRuneTemplatePoints(5).map(({ id, x, y }) => [id, { x, y }]));
  const legacyStroke = (...ids) => ids.map(id => legacy.get(id));
  const amplify = {
    id: "amplify", name: "Amplify", category: "Modifier", active: true, temporalIndex: 0,
    strokes: [legacyStroke("m2:17", "m3:0", "m2:0", "m2:17")],
  };
  const attenuate = {
    ...amplify, id: "attenuate", name: "Attenuate",
    strokes: [stroke("m2:17", "m1:0", "m2:0", "m2:17")],
  };
  const outward = stroke("m1:0", "m2:0", "m1:1", "m1:0");
  const inward = attenuate.strokes[0];

  assert.deepEqual(recognizeRunes([outward], [amplify, attenuate]).matches.map(m => m.rune.id), ["amplify"]);
  assert.deepEqual(recognizeRunes([inward], [amplify, attenuate]).matches.map(m => m.rune.id), ["attenuate"]);
  assert.equal(recognizeRunes(amplify.strokes, [amplify]).matches.length, 0);
});

test("configurable elemental output and reciprocal spread use the same scale in evaluation", () => {
  const recognition = recognizeRunes(force.strokes, [force]);
  const effect = evaluate(recognition, force.strokes, 0, 5, 5, 0, "", 1, { force: 3 });
  assert.equal(effect.energy, 0);
  assert.equal(elementalBaseEnergy("heat", 3, true, { heat: 2 }), 6);
  assert.equal(elementalBaseEnergy("heat", -3, true, { heat: 2 }), -6);
  assert.equal(relativeElementArea(3), 3);
  assert.equal(relativeElementArea(-3), 1 / 3);
});

test("bare Creation generates one unit and all elements start at zero net energy", () => {
  const modifier = name => ({ rune: { name, category: "Modifier" }, strokeIndices: [], center: null });
  for (const name of CORE_ELEMENTS) {
    const element = { rune: { name, category: "Element" }, strokeIndices: [], center: null };
    const sigil = (...modifiers) => evaluate({
      matches: [element, ...modifiers.map(modifier)], unrecognizedStrokeIndices: [],
    }, [], 0, 5, 5);
    const bare = sigil();
    assert.equal(bare.sigilEnergy, 0, name);
    assert.equal(bare.intensity, ["Water", "Air", "Matter"].includes(name) ? 1 : 0, name);
    assert.equal(sigil("Amplify", "Attenuate", "Disperse").intensity, 0, name);
    const amplified = ["Amplify", "Amplify", "Amplify"];
    const sevenHexes = sigil(...amplified, "Disperse", "Disperse");
    assert.equal(sevenHexes.area, 2, name);
    assert.equal(sevenHexes.intensity, ["Water", "Air", "Matter"].includes(name) ? 9 / 19 : 1.5, name);
    assert.equal(sigil(...amplified, "Condense", "Condense").intensity, ["Water", "Air", "Matter"].includes(name) ? 18 : 6, name);
    const attenuated = sigil("Attenuate");
    assert.equal(attenuated.sigilEnergy, attenuated.canGoNegative ? -1 : 0, name);
  }
});

test("Intensity preserves the sign for positive and negative Spread", () => {
  for (const [energy, spread, expected] of [
    [6, -6, 36], [6, -5, 30], [6, 6, 1], [6, 3, 2], [5, -3, 15], [-6, -6, -36], [3, 0, 3], [3, -3, 9], [2, -5, 10],
    [-3, 2, -1.5], [-3, 6, -0.5], [-2, -5, -10], [0, -6, 0],
  ]) {
    assert.equal(elementalIntensity(energy, spread), expected);
  }
});

test("dispersed Power rounds the magnitude of Intensity", () => {
  assert.deepEqual([3, 4, 5, 6].map(spread => sigilPower(elementalIntensity(6, spread))), [2, 2, 1, 1]);
  assert.equal(sigilPower(elementalIntensity(-6, 4)), 2);
  assert.equal(sigilPower(elementalIntensity(-6, -6)), 36);
});

test("Water preserves its volume across the full footprint and uses signed gallons per hex", () => {
  const sigil = (modifier, spread, constant = 1) => {
    const names = ["Water", ...Array(6).fill(modifier), ...Array(Math.abs(spread)).fill(spread < 0 ? "Condense" : "Disperse")];
    const matches = names.map((name, i) => ({
      rune: { name, category: i ? "Modifier" : "Element" }, strokeIndices: [], center: null,
    }));
    return evaluate({ matches, unrecognizedStrokeIndices: [] }, [], 0, 5, 5, 0, "", 1, { water: constant });
  };
  const water = sigil("Amplify", 6);
  assert.equal(water.intensity, 6 / 127);
  assert.equal(water.energy, 6);
  assert.equal(sigil("Amplify", 0).intensity, 6);
  assert.equal(sigil("Amplify", 1).intensity, 6 / 7);
  assert.equal(sigil("Amplify", -2).intensity, 12);
  const draining = sigil("Attenuate", 6);
  assert.equal(draining.energy, -6);
  assert.equal(draining.intensity, -6 / 127);
  assert.equal(waterEffect(draining.energy), "Destroy Water");
  assert.equal(waterEffect(water.energy), "Create Water");
  assert.equal(waterVolumeLabel(draining.energy), "Up to 6 gallons of water destroyed");
  assert.equal(sigil("Amplify", 6, 2).energy, 12);
  const combined = pooledManifestation([water, sigil("Amplify", 0)], ["a", "b"],
    [{ a: { id: "a" }, b: { id: "b" }, kind: "application" }]);
  assert.equal(combined.intensity, 12 / 127);
  assert.equal(combined.energy, 12);
});

test("Linked Heat pools energy before applying the fire threshold", () => {
  const heat = { element: "heat", energy: 4, intensity: 4, projection: 0, area: 1, nature: "Hot", warnings: [] };
  const link = { a: { id: "a" }, b: { id: "b" }, kind: "synthesis" };
  const context = { ids: ["a", "b"], effects: [heat, heat], links: [link], angle: 360, family: "radial", projection: 0 };
  assert.equal(combatProfile(context).power, 8);
  const merged = pooledManifestation(context.effects, context.ids, context.links);
  assert.equal(merged.sigilEnergy, 8);
  assert.equal(merged.area, 2);
  assert.equal(merged.intensity, 8);
  const stronger = { ...heat, energy: 6, intensity: 6 };
  assert.equal(combatProfile({ ...context, effects: [heat, stronger] }).power, 10);
  assert.equal(combatProfile({ ...context, effects: [stronger, { ...stronger, energy: -6, intensity: -6 }] }).power, 0);
  assert.equal(combatProfile({ ...context, links: [] }).power, 0);
  const dispersed = { ...heat, intensity: 0, area: 6, spread: 6 };
  assert.equal(combatProfile({ ...context, effects: [dispersed, heat] }).power, 0);
});

test("confirmed runic equations preserve signed inputs and Great intrinsic energy", () => {
  const evaluateSigil = (rune, modifiers) => evaluate({
    matches: [rune, ...modifiers.map(name => ({ name, category: "Modifier" }))]
      .map(rune => ({ rune, strokeIndices: [], center: null })),
    unrecognizedStrokeIndices: [],
  }, [], 0, 5, 5);
  const heat = { name: "Heat", category: "Element" };
  assert.equal(runicEnergy(1, 4, 2.5), -0.5);
  assert.equal(netSpread(6, 2), 4);
  assert.equal(evaluateSigil({ ...heat, intrinsicEnergy: 9 }, []).sigilEnergy, 0);
  assert.equal(evaluateSigil({ ...heat, tier: "Great", intrinsicEnergy: 2.5 },
    ["Amplify", "Attenuate", "Attenuate"]).sigilEnergy, 1.5);
  const balanced = evaluateSigil(heat, [...Array(6).fill("Amplify"), ...Array(6).fill("Condense")]);
  assert.deepEqual(balanced.warnings, []);
  assert.equal(balanced.intensity, 36);
  assert.equal(balanced.saturation.totalExcess, 0);
  const excess = evaluateSigil(heat, [...Array(9).fill("Amplify"), ...Array(8).fill("Attenuate")]);
  assert.equal(excess.saturation.totalExcess, 5);
  assert.equal(excess.sigilEnergy, 1);
  assert.deepEqual(excess.warnings, []);
  const oversaturatedHeat = evaluateSigil(heat, Array(9).fill("Amplify"));
  assert.equal(combatProfile({
    ids: ["heat"], effects: [oversaturatedHeat], links: [], angle: 360, family: "radial", projection: 0,
  }).power, 9);
  const water = { ...heat, name: "Water" };
  assert.equal(evaluateSigil(water, []).energy, 1);
  assert.equal(evaluateSigil(water, ["Amplify", "Amplify", "Attenuate", "Attenuate"]).energy, 0);
  const mixed = evaluateSigil(heat, [...Array(6).fill("Displacement"), "Projection"]);
  assert.equal(mixed.projection, 7);
  assert.deepEqual(mixed.warnings, []);
  assert.deepEqual(mixed.saturation.modifiers, [{ type: "displacement", count: 7, excess: 1 }]);
  assert.deepEqual([1, 2, 6, -1, -2].map(energy => materialOutput(energy, 3)), [3, 6, 18, -3, -6]);
  assert.equal(materialOutput(0, 0, true), 1);
  assert.equal(materialOutput(-6, 0), 0);
  assert.equal(materialOutput(-6, 5), -30);
  assert.equal(elementalIntensity(-0, -2), 0);
});

test("aperture conservation reuses deterministic cells and scales Ward defense once", () => {
  for (const [radius, count] of [1, 7, 19, 37, 61, 91, 127, 169, 217].entries()) {
    assert.equal(sigilFootprint(radius + 1, "heat").hexCount, count);
    const full = manifestationCoverage(count, radius, 360, "radius");
    assert.deepEqual(full.cells, manifestationCoverage(count, radius, 360).cells);
    assert.equal(full.cells.length, count);
    assert.equal(full.concentration, 1);
  }
  const area = manifestationCoverage(19, 2, 30);
  const radius = manifestationCoverage(19, 2, 30, "radius");
  assert.equal(area.cells.length, 19);
  assert.equal(area.concentration, 1);
  assert.ok(area.cells.some(({ q, r }) => manifestationHexDistance(q, r, 360) > 2));
  assert.deepEqual(radius.cells, manifestationCoverage(19, 2, 30, "radius").cells);
  assert.equal(new Set(radius.cells.map(({ q, r }) => `${q},${r}`)).size, radius.cells.length);
  assert.ok(radius.cells.every(({ q, r }) => manifestationHexDistance(q, r, 30) <= 2));
  assert.equal(radius.concentration, 19 / radius.cells.length);
  const water = { element: "water", energy: -18, intensity: -18 / 19, spread: 2, area: 2, projection: 0, warnings: [] };
  assert.equal(creationConcentration(water, 30).intensity, -18 / 19);
  const concentrated = creationConcentration(water, 30, "radius");
  assert.equal(concentrated.energy, -18);
  assert.equal(concentrated.intensity, -18 / radius.cells.length);
  assert.equal(concentrated.intensity * radius.cells.length, concentrated.energy);
  assert.deepEqual(manifestationCoverage(0, 0, 30, "radius"), { cells: [], concentration: 1 });
  assert.equal(manifestationCoverage(19, 2, 0, "radius").concentration, 1);
  const ward = { element: "ward", energy: 6, intensity: 6, spread: 2, projection: 0, area: 2, warnings: [] };
  const context = { ids: ["ward"], effects: [ward], links: [], angle: 30, family: "radial", projection: 0 };
  assert.equal(combatProfile(context).defense, 6);
  assert.equal(combatProfile({ ...context, apertureConservation: "radius" }).defense, Math.round(6 * radius.concentration));
});

test("thermal descriptors and combat double Power at both signed thresholds", () => {
  const context = { ids: ["heat"], links: [], angle: 360, family: "radial", projection: 0 };
  for (const [intensity, power, nature] of [
    [4.99, 0, "Hot"], [5, 5, "Fire"], [29.99, 29.99, "Fire"], [30, 60, "Intense Fire"],
    [-4.99, 0, "Chilled"], [-5, 5, "Freezing"], [-29.99, 29.99, "Freezing"], [-30, 60, "Frigid"],
  ]) {
    const heat = { element: "heat", energy: intensity, intensity, spread: 0, projection: 0, area: 1, warnings: [] };
    assert.equal(thermalEffect(intensity).nature, nature);
    assert.equal(thermalEffect(intensity).power, power);
    assert.equal(combatProfile({ ...context, effects: [heat] }).power, power);
  }
  const heat = { element: "heat", energy: 20, intensity: 20, spread: 3, projection: 0, area: 3, warnings: [] };
  const narrow = manifestationCoverage(19, 2, 30, "radius");
  const adjusted = 20 * narrow.concentration;
  assert.ok(adjusted >= 30);
  assert.equal(combatProfile({ ...context, effects: [heat], angle: 30, apertureConservation: "radius" }).power, 2 * adjusted);
  const warm = { ...heat, energy: 4, intensity: 4 };
  const warmContext = { ...context, effects: [warm], angle: 30 };
  assert.equal(resolveManifestation(warmContext).description, "You warm the affected area.");
  assert.equal(resolveManifestation({ ...warmContext, apertureConservation: "radius" }).description, "You produce fire.");
});
