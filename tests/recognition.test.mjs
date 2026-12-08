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
const { findRuneGeometryConflict, hasGreatElement, recognizeRunes } = await import("../src/engine/recognition.ts");
const { movePolarShape, pastePolarShape } = await import("../src/engine/polarMove.ts");
const { sigilEquilibrium, sigilEquilibriumAnalysis } = await import("../src/engine/equilibrium.ts");
const { modifierConnectionInk, sigilInk, spellInk, spellRingInk, temporalInkCost } = await import("../src/engine/ink.ts");
const { suggestEquilibriumMove } = await import("../src/engine/equilibriumHelp.ts");
const { evaluate, evaluateRune } = await import("../src/engine/evaluation.ts");
const { applicationCalculations, synthesisCalculations, runeCalculations, scaleModifierCounts } = await import("../src/engine/calculationBreakdown.ts");
const { castingTimeline } = await import("../src/engine/castingTimeline.ts");
const { continuationPlan, continuedManifestations, forceSupport, manifestationFootprint, resolveManifestationStates, unresolvedInteractions } = await import("../src/engine/manifestationState.ts");
const { forceMovement, WATER_POUNDS_PER_GALLON, waterPhases, specificThermalInfluence, matterIdentity } = await import("../src/engine/materialAlchemy.ts");
const { manifestationRows, groupManifestationRows, describeManifestationGroup, lifePowerSchedule } = await import("../src/engine/manifestationPresentation.ts");
const { materialDiagnostics, loadInscriptionMaterials } = await import("../src/engine/inscriptionMaterials.ts");
const { combatProfile } = await import("../src/engine/combat.ts");
const { classifySavedSigil } = await import("../src/engine/savedSigilCategory.ts");
const { getGlowColor, inferRuneCategory } = await import("../src/engine/runes.ts");
const { interpret } = await import("../src/engine/interpretation.ts");
const { describeManifestation, describeManifestationStages, describeWard, resolveManifestation } = await import("../src/engine/manifestationDescription.ts");
const { apertureManifestation, creationConcentration, effectCoverage, manifestationCoverage, manifestationHexDistance, manifestationHexes, manifestationOutlines, pooledManifestation, pooledManifestationArea } = await import("../src/engine/spellGeometry.ts");
const { apertureChevronAngles, apertureSweep } = await import("../src/engine/aperture.ts");
const { forceLiftingCapacity, materialOutput, netSpread, runicEnergy, thermalEffect, CORE_ELEMENTS, elementalBaseEnergy, elementalIntensity, relativeElementArea, sigilPower, waterVolumeLabel, waterEffect } = await import("../src/engine/elementalLaws.ts");
const { sigilFootprint, wardBarrierLabel } = await import("../src/engine/sigilFootprint.ts");
const { advanceConnection, drawConnection, inscriptionKey } = await import("../src/engine/inscription.ts");
const { wardHexBoundary } = await import("../src/engine/hexGrid.ts");
const { wardBoundary } = await import("../src/engine/wardBoundary.ts");
const { lightNature, psychicNature } = await import("../src/engine/elementalLaws.ts");
const { activateMagic, advanceCampaign, newCampaignClock, recordedCreation, recordedPhysicalStates } = await import("../src/engine/campaignTime.ts");
const { temporalModeLabel } = await import("../src/engine/temporal.ts");
const { applySpatialAlteration, describeSpatialInfluence, spatialSchedule } = await import("../src/engine/spatialInfluence.ts");
const { registeredFacts } = await import("../src/engine/spellRecognition.ts");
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

test("cached recognition templates honor rune metadata and geometry edits under the same ID", () => {
  assert.equal(recognizeRunes(force.strokes, [force]).matches[0].rune, force);
  const renamed = { ...force, name: "Renamed Force", intrinsicEnergy: 2, tier: "Great" };
  assert.equal(recognizeRunes(force.strokes, [renamed]).matches[0].rune, renamed);
  assert.equal(recognizeRunes(force.strokes, [{ ...renamed, active: false }]).matches.length, 0);

  const edited = { ...renamed, strokes: [element(5, 4, 2, 1), element(3, null)] };
  assert.equal(recognizeRunes(force.strokes, [edited]).matches.length, 0);
  assert.equal(recognizeRunes(edited.strokes, [edited]).matches[0].rune, edited);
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
    (spellRingInk(0, 0) + base.total * 0.8) / 10);
});

test("casting circle keeps non-temporal costs and uses the duration equation once", () => {
  assert.equal(spellRingInk(0, 0), 54);
  assert.equal(spellRingInk(30, 0), 57.5);
  assert.equal(spellRingInk(360, 0), 96);
  assert.equal(spellRingInk(0, 1), 54 + 20 * Math.log10(2) ** 2);
  assert.equal(spellRingInk(30, 1), 57.5 + temporalInkCost(1).cost);
  assert.equal(spellRingInk(0, 12), 54 + 20 * Math.log10(14401) ** 2);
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
  assert.match(describeManifestation(standalone, combatProfile(standalone)), /Removes up to 3 gallons of water/);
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
    const drawn = evaluate(recognizeRunes(drawing, runes), drawing, 0, 5, 5);
    const guide = evaluateRune(water, scaleModifierCounts(mods.length, 0));
    const { state: drawnState, ...drawnRows } = runeCalculations(drawn);
    const { state: guideState, ...guideRows } = runeCalculations(guide);
    assert.deepEqual(drawnRows, guideRows);
    assert.deepEqual(drawnState.coverage, guideState.coverage);
    return drawn;
  });
  assert.deepEqual(casts.map(cast => cast.energy), [1, 3, 6]);
  const amplifiedDrawing = [...water.strokes, triangle];
  const adjusted = evaluate(recognizeRunes(amplifiedDrawing, runes), amplifiedDrawing, 0, 5, 5, 0, "water", 1.25, { water: 8 });
  assert.equal(adjusted.energy, 8);
  assert.equal(adjusted.intensity, 8);
  assert.equal(casts[2].equilibrium, 2);
  assert.equal(casts[2].inkBreakdown.discountPercent, 20);
  assert.ok(Math.abs(casts[2].ink - (0.8 * (9 + 18 + 9))) < 1e-9);
  assert.equal(casts[2].inkBreakdown.innerCircle, 9);
  assert.equal(casts[2].inkBreakdown.outerCircle, 18);
  assert.equal(sigilInk([triangle], 1.5).discountPercent, 10);
  assert.equal(sigilInk([triangle], .5).discountPercent, 0);
});

test("channeled Ward retains its full Power at every aperture", () => {
  const wardRune = { ...force, id: "ward", name: "Ward" };
  const triangles = [0, 6, 12].map(i => stroke(`m2:${i}`, `m2:${i + 1}`, `m1:${i + 1}`, `m2:${i}`));
  const amplify = { id: "amplify", name: "Amplify", category: "Modifier", active: true, temporalIndex: 0, strokes: [triangles[0]] };
  const drawing = [...wardRune.strokes, ...triangles];
  const effect = evaluate(recognizeRunes(drawing, [wardRune, amplify]), drawing, 0, 5, 5);
  const ward = { ids: ["shield"], effects: [effect], links: [], family: "rectilinear", projection: 0, angle: 0 };
  assert.equal(effect.energy, 3);
  assert.equal(elementalBaseEnergy("ward", 9, { ward: 1 / 6 }), 9);
  assert.deepEqual([-1, 0, 1, 2].map(spread => wardBarrierLabel(spread)), ["Self", "Encloses 1 hex", "Encloses 7 hexes", "Encloses 19 hexes"]);
  for (const angle of [0, 30, 60, 90, 120, 180, 240, 300, 360]) {
    const resolved = combatProfile({ ...ward, angle });
    assert.equal(resolved.wardPower, 3);
    assert.equal(resolved.defense, 3);
  }
  const enclosure = { ...ward, projection: 15, angle: 0, effects: [{ ...effect, spread: 3, intensity: 1 }] };
  const enclosed = combatProfile(enclosure);
  assert.equal(enclosed.wardDirections, 6);
  assert.equal(enclosed.defense, 1);
  assert.equal(combatProfile({ ...enclosure, effects: [{ ...effect, energy: 2, spread: 3, intensity: 2 / 3 }] }).defense, 2 / 3);
  assert.equal(combatProfile({ ...enclosure, angle: 0 }).defense, 1);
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
  const effects = [ward, { ...ward, energy: 3, intensity: 1, projection: 3, spread: 3 }, { ...ward, energy: 3, intensity: .5, spread: 6 }];
  const ids = ["small", "displaced", "wide"];
  const links = ids.slice(1).map(id => ({ a: { id: "small" }, b: { id }, kind: "application" }));
  const context = { effects, ids, links, angle: 60, family: "radial", projection: 15 };
  const resolved = resolveManifestation(context);
  assert.equal(resolved.combat.defense, 10.5);
  assert.deepEqual(resolved.finalTargets, ["displaced", "wide"]);
  assert.equal(pooledManifestation(effects, ids, links), undefined);
  assert.deepEqual(manifestationOutlines(effects, ids, resolved.finalTargets), effects);
});

test("Force still propels Water and Psychic does not change the Ward classification", () => {
  const forceEffect = { element: "force", energy: 4, intensity: 4, projection: 2, area: 1, nature: "Directed Force", warnings: [] };
  const ward = { ...forceEffect, energy: 3, intensity: 3, element: "ward", nature: "Ward", projection: 0 };
  const psychic = { ...ward, element: "psychic", nature: "Psychic" };
  const water = { ...ward, element: "water", nature: "Water" };
  const context = { ids: ["source", "target"], links: [{ a: { id: "source" }, b: { id: "target" }, kind: "application" }],
    angle: 30, family: "rectilinear", projection: 0 };
  const propelled = combatProfile({ ...context, effects: [forceEffect, water] });
  assert.equal(propelled.movement, 5 * (4 / (3 * WATER_POUNDS_PER_GALLON)));
  assert.equal(propelled.power, 4);
  assert.equal(propelled.defense, 0);
  assert.equal(combatProfile({ ...context, effects: [forceEffect, psychic] }).mental, false);
  const mental = combatProfile({ ...context, effects: [ward, psychic] });
  assert.equal(mental.defense, 3);
  assert.equal(mental.mental, false);
  assert.ok(!interpret([ward, psychic], context.ids, context.links).results.some(effect => effect.name === "Mental Ward"));
});

test("rune category comes from the drawn vertices and rejects mixed regions", () => {
  const modifier = stroke("m1:0", "m2:0", "m2:1");
  assert.equal(inferRuneCategory(force.strokes), "Element");
  assert.equal(inferRuneCategory([modifier]), "Modifier");
  assert.equal(inferRuneCategory([...force.strokes, modifier]), undefined);
  assert.equal(inferRuneCategory([stroke("e1:0", "m1:0")]), undefined);
  assert.equal(inferRuneCategory([]), undefined);
});

test("Recognized Life uses intrinsic Energy and signed Intensity", () => {
  const vitality = { ...force, id: "vitality", name: "Vitality" };
  const triangles = [0, 3, 6, 9, 12, 15].map(i => stroke(`m2:${i}`, `m2:${i + 1}`, `m1:${i + 1}`, `m2:${i}`));
  const amplify = { id: "amplify", name: "Amplify", category: "Modifier", active: true, temporalIndex: 0, strokes: [triangles[0]] };
  for (const count of [0, 1, 6]) {
    const drawing = [...vitality.strokes, ...triangles.slice(0, count)];
    const recognition = recognizeRunes(drawing, [vitality, amplify]);
    const effect = evaluate(recognition, drawing, 0, 5, 5, 0, "vitality", 2);
    const context = { ids: ["life"], effects: [effect], links: [], angle: 0, family: "radial", projection: 0 };
    assert.equal(combatProfile(context).healing, 2 * (3 + count));
    assert.equal(combatProfile(context).power, 0);
  }
  const attenuate = { ...amplify, id: "attenuate", name: "Attenuate" };
  const drawing = [...vitality.strokes, ...triangles.slice(0, 6)];
  const effect = evaluate(recognizeRunes(drawing, [vitality, attenuate]), drawing, 0, 5, 5);
  const context = { ids: ["life"], effects: [effect], links: [], angle: 0, family: "radial", projection: 0 };
  const result = resolveManifestation(context);
  assert.equal(result.combat.power, 6);
  assert.equal(result.combat.type, "offensive");
  assert.equal(result.combat.healing, 0);
  assert.match(result.description, /Deteriorating biological influence/);

  const positiveOnly = { ...vitality, canGoNegative: false };
  const reduced = evaluate(recognizeRunes(drawing, [positiveOnly, attenuate]), drawing, 0, 5, 5);
  assert.equal(reduced.energy, effect.energy);
});

test("negative Spread turns Ward protection inward without changing defense or travel", () => {
  const effect = { element: "ward", energy: 4, intensity: 4, projection: 0, area: 1, spread: -1, nature: "Ward", warnings: [] };
  const ward = { ids: ["ward"], effects: [effect], links: [], angle: 0, family: "rectilinear", projection: 0 };
  assert.equal(combatProfile(ward).mental, true);
  assert.equal(combatProfile(ward).defense, 4);
  const neutralSpread = combatProfile({ ...ward, effects: [{ ...effect, spread: 0 }] });
  assert.equal(neutralSpread.mental, false);
  assert.equal(neutralSpread.wardDirections, 6);
  assert.equal(combatProfile({ ...ward, angle: 30 }).mental, true);
  assert.equal(combatProfile({ ...ward, projection: 10 }).mental, true);
  const forceEffect = { ...effect, element: "force", projection: 1 };
  const carried = combatProfile({ ...ward, ids: ["ward", "force"], effects: [effect, forceEffect],
    links: [{ a: { id: "force" }, b: { id: "ward" }, kind: "application" }] });
  assert.equal(carried.movement, 0);
  assert.equal(carried.mental, true);
});

test("Ward wording distinguishes straight barriers, enclosures, and mental protection", () => {
  const effect = { element: "ward", energy: 4, intensity: 4, projection: 0, area: 1, nature: "Ward", warnings: [] };
  const shield = { ids: ["ward"], effects: [effect], links: [], angle: 30, family: "rectilinear", projection: 0 };
  const text = describeWard(shield, combatProfile(shield));
  assert.equal(text, "Manifests a straight magical barrier.");
  const wider = { ...shield, angle: 0, duration: 8, effects: [{ ...effect, area: 9, energy: 7 }] };
  assert.equal(describeWard(wider, combatProfile(wider)), "A Personal Ward surrounds the recipient.");
  const personal = { ...shield, angle: 0, effects: [{ ...effect, spread: -1 }] };
  assert.equal(describeWard(personal, combatProfile(personal)), "A Mental Ward protects the mind.");
  const other = { ...shield, effects: [{ ...effect, element: "force" }] };
  assert.equal(describeWard(other, combatProfile(other)), undefined);
});

test("Create Water wording stays general as volume changes", () => {
  const water = { element: "water", energy: 10, intensity: 10, projection: 0, area: 1, nature: "Water", warnings: [] };
  const context = { ids: ["water"], effects: [water], links: [], angle: 360, family: "rectilinear", projection: 0 };
  const text = "Creates water.";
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
  assert.match(describeManifestation(context, combatProfile(context)), /Force directs fire at a point 30 ft from you/);
  const reversed = { ...context, links: [{ a: { id: "heat" }, b: { id: "force" }, kind: "application" }] };
  assert.equal(describeManifestation(reversed, combatProfile(reversed)), undefined);
});

test("every fundamental element has generic wording for a valid standalone sigil", () => {
  const base = { energy: 2, intensity: 2, projection: 0, area: 1, nature: "", warnings: [] };
  const cases = [
    ["heat", /gentle warmth settles at your position/], ["water", /Creates water/], ["matter", /Creates solid matter/],
    ["air", /Creates air/], ["light", /Produces light/], ["force", /Exerts directed Force/],
    ["psychic", /Psychic influence/], ["ward", /straight magical barrier/],
  ];
  const context = { ids: ["sigil"], links: [], angle: 30, family: "radial", projection: 0 };
  for (const [element, wording] of cases) {
    const spell = { ...context, effects: [{ ...base, element }] };
    assert.match(describeManifestation(spell, combatProfile(spell)), wording);
  }
  const negativeAir = { ...context, effects: [{ ...base, element: "air", energy: -64 }] };
  assert.match(describeManifestation(negativeAir, combatProfile(negativeAir)), /of air removed/);
  const negativeLight = { ...context, effects: [{ ...base, element: "light", energy: -1 }] };
  assert.match(describeManifestation(negativeLight, combatProfile(negativeLight)), /Suppresses ambient light/);
  const negativeHeat = { ...context, effects: [{ ...base, element: "heat", intensity: -1 }] };
  assert.match(describeManifestation(negativeHeat, combatProfile(negativeHeat)), /gentle chill draws heat away/);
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
  assert.match(result.description, /refracting cloak bends light/);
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
  const belowThreshold = { ...context, effects: [{ ...cold, energy: -29, intensity: -29 }, thirtyGallons, light] };
  const atThreshold = { ...context, effects: [{ ...cold, energy: -30, intensity: -30 }, thirtyGallons, light] };
  assert.equal(resolveManifestation(belowThreshold).refractingSigils.size, 0);
  assert.equal(resolveManifestation(atThreshold).refractingSigils.has("light"), true);
  const reversed = { ...context, links: context.links.map(link => ({ ...link, stage: 3 - link.stage })) };
  assert.equal(describeManifestation(reversed, combatProfile(reversed)), "You refract light through the water, then freeze it.");
  assert.equal(combatProfile(reversed).condition, "");
  assert.deepEqual(describeManifestationStages(context, combatProfile(context)).map(step => step.result),
    ["The result is completely frozen water.", "Light refracts through the ice."]);
  assert.deepEqual(describeManifestationStages(chilled, combatProfile(chilled)).map(step => step.result),
    ["The result is partially frozen water.", "Light refracts through the partially frozen water."]);
  assert.deepEqual(describeManifestationStages(reversed, combatProfile(reversed)).map(step => step.result),
    ["Light refracts through the water.", "The result is completely frozen water."]);
});

test("Light prose describes illumination without assuming a touched target", () => {
  const light = { element: "light", energy: 1, intensity: 1, projection: 0, area: 1, nature: "Light", warnings: [] };
  const context = { ids: ["light"], effects: [light], links: [], angle: 0, family: "radial", projection: 0 };
  assert.equal(describeManifestation(context, combatProfile(context)), "Produces light.");
  const area = { ...context, angle: 60 };
  assert.equal(describeManifestation(area, combatProfile(area)), "Produces light.");
  const distant = { ...area, projection: 10 };
  assert.equal(describeManifestation(distant, combatProfile(distant)), "Produces light.");

  const darkness = { ...area, angle: 360, duration: 7, effects: [{ ...light, energy: -2 }] };
  assert.match(describeManifestation(darkness, combatProfile(darkness)), /Suppresses ambient light across the affected area/);
  const displaced = { ...darkness, projection: 60 };
  assert.equal(describeManifestation(displaced, combatProfile(displaced)),
    "Suppresses ambient light across the affected area.");
});

test("Water Jet keeps existing Power and derives travel from Water mass", () => {
  const water = { element: "water", energy: 1, intensity: 1, projection: 0, area: 1, nature: "Water", warnings: [] };
  const force = { ...water, element: "force", energy: 3, intensity: 3, projection: 6 };
  const context = { ids: ["force", "water"], effects: [force, water], angle: 0, family: "radial", projection: 0,
    links: [{ a: { id: "force" }, b: { id: "water" }, kind: "application", stage: 2 }] };
  const jet = resolveManifestation(context);
  assert.equal(jet.combat.power, 3);
  assert.equal(jet.combat.type, "bludgeoning");
  assert.equal(jet.combat.movement, 15 / WATER_POUNDS_PER_GALLON);
  assert.deepEqual([...jet.propelledWater], ["water"]);
  assert.equal(jet.stages[0].stage, 2);
  assert.equal(jet.stages[0].connection, "Force \u2192 Water");
  assert.match(jet.description, /water jet/);
  const moreWater = { ...water, energy: 150 };
  assert.equal(combatProfile({ ...context, effects: [force, moreWater] }).power, 3);
  assert.equal(combatProfile({ ...context, ids: ["water"], effects: [moreWater], links: [] }).power, 0);
  const current = resolveManifestation({ ...context, effects: [{ ...force, intensity: 2 }, { ...water, energy: 15 }] });
  assert.equal(current.combat.power, 0);
  assert.equal(current.combat.movement, 5 * (2 / (15 * WATER_POUNDS_PER_GALLON)));
  assert.match(current.description, /current/);
});

test("linked matching manifestations add area factors and footprint hexes separately", () => {
  const heal = { element: "heat", nature: "Hot", energy: 12, intensity: 4, area: 3,
    spread: 3, projection: 0, warnings: [] };
  const links = Array.from({ length: 5 }, (_, i) => ({
    a: { id: String(i) }, b: { id: String(i + 1) }, kind: "synthesis",
  }));
  const effects = Array(6).fill(heal);
  const area = pooledManifestationArea(effects, links);
  assert.equal(area, 18);
  const combined = pooledManifestation(effects, effects.map((_, index) => String(index)), links);
  assert.equal(combined.footprintHexCount, 114);
  assert.equal(combined.intensity, 24);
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
  assert.match(first.stages[2].result, /current/);
  const permuted = resolveManifestation({ ...context, ids: [...context.ids].reverse(),
    effects: [...context.effects].reverse(), links: [...context.links].reverse() });
  assert.deepEqual(permuted.stages, first.stages);
  assert.equal(permuted.combat.power, first.combat.power);
  const lateFreeze = resolveManifestation({ ...context, links: context.links.map(link =>
    link.a.id === "cold" ? { ...link, stage: 4 } : link) });
  assert.match(lateFreeze.stages[0].result, /current/);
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

test("equal allocated Force gives equal Matter impact at different masses", () => {
  const force = { ...evaluateRune({ name: "Force" }, scaleModifierCounts(3, -3)), warnings: [] };
  const links = [{ a: { id: "force" }, b: { id: "matter" }, kind: "application" }];
  const base = { ids: ["force", "matter"], angle: 0, family: "radial", projection: 0, links };
  for (const [amplify, mass, distance] of [[1, 3, 15], [3, 9, 5], [6, 18, 2.5]]) {
    const matter = evaluateRune({ name: "Matter" }, scaleModifierCounts(amplify, -3));
    assert.equal(matter.material, "Stone");
    assert.equal(matter.mass, mass);
    const context = { ...base, effects: [force, { ...matter, warnings: [] }] };
    const resolved = resolveManifestationStates(context);
    const combat = combatProfile(context, undefined, undefined, resolved);
    assert.equal(combat.power, 9);
    assert.equal(combat.type, "bludgeoning");
    assert.equal(combat.movement, distance);
    assert.equal(manifestationFootprint(resolved.remaining).hexCount, 1);
    assert.equal(applicationCalculations(resolved).find(row => row.label.endsWith("Offensive Power"))?.result, 9);
    assert.equal(combatProfile({ ...context, effects: [{ ...force, intensity: 1 }, context.effects[1]] }).power, 1);
  }
});

test("independent Force and Matter pairs describe the count and mass per projectile", () => {
  const base = { energy: 1, area: 1, intensity: 4, projection: 0, nature: "", warnings: [] };
  const force = { ...base, element: "force" };
  const matter = { ...base, element: "matter", energy: 30, mass: 30 };
  const context = {
    ids: ["f1", "m1", "f2", "m2", "f3", "m3"],
    effects: [force, matter, force, matter, force, matter],
    angle: 0, family: "radial", projection: 0,
    links: [1, 2, 3].map(n => ({ a: { id: "f" + n }, b: { id: "m" + n }, kind: "application" })),
  };
  assert.equal(resolveManifestation(context).description, "Creates and propels three independent 30-lb masses of matter.");
  const mixed = { ...context, effects: [force, { ...matter, energy: 5, mass: 5 }, force, matter, force, matter] };
  assert.equal(resolveManifestation(mixed).description, "Creates and propels 5 lb of matter. Creates and propels two independent 30-lb masses of matter.");
});

test("Air creates or removes volume on the signed scale by default", () => {
  assert.deepEqual([-6, -1, 0, 1, 6].map(net => elementalBaseEnergy("air", net)), [-18, -3, 0, 3, 18]);
  assert.equal(elementalBaseEnergy("air", -1), -3);
});

test("Standalone Air and Psychic assign no offensive Power", () => {
  const profile = (element, intensity) => combatProfile({
    ids: [element], links: [], angle: 0, family: "radial", projection: 0,
    effects: [{ element, energy: intensity, intensity, area: 1, projection: 0, nature: element, warnings: [] }],
  });
  for (const intensity of [-36, 36]) assert.equal(profile("air", intensity).power, 0);
  for (const intensity of [-4, 4]) assert.equal(profile("psychic", intensity).power, 0);
  for (const intensity of [-5, 5]) {
    assert.equal(profile("psychic", intensity).power, 0);
    assert.equal(profile("psychic", intensity).condition, "");
  }
});

test("Linked Psychic combines signed intensity when only one sigil adds displacement", () => {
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
  assert.equal(combined.intensity, 12);
  assert.equal(combatProfile({ effects, ids, links, angle: 0, family: "radial", projection: 20 }).power, 0);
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
  assert.equal(elementalBaseEnergy("heat", 3, { heat: 2 }), 6);
  assert.equal(elementalBaseEnergy("heat", -3, { heat: 2 }), -6);
  assert.equal(relativeElementArea(3), 3);
  assert.equal(relativeElementArea(-3), 1 / 3);
});

test("bare Creation generates one unit and Primordial defaults remain signed", () => {
  const modifier = name => ({ rune: { name, category: "Modifier" }, strokeIndices: [], center: null });
  for (const name of CORE_ELEMENTS) {
    const element = { rune: { name, category: "Element" }, strokeIndices: [], center: null };
    const sigil = (...modifiers) => evaluate({
      matches: [element, ...modifiers.map(modifier)], unrecognizedStrokeIndices: [],
    }, [], 0, 5, 5);
    const bare = sigil();
    assert.equal(bare.sigilEnergy, name === "Space" ? -3 : name === "Life" ? 3 : 0, name);
    assert.equal(bare.intensity, ["Water", "Air", "Matter"].includes(name) ? 1 : name === "Space" ? -3 : name === "Life" ? 3 : 0, name);
    assert.equal(sigil("Amplify", "Attenuate", "Disperse").intensity, name === "Space" ? -3 : name === "Life" ? 3 : 0, name);
    const amplified = ["Amplify", "Amplify", "Amplify"];
    const sevenHexes = sigil(...amplified, "Disperse", "Disperse");
    assert.equal(sevenHexes.area, 2, name);
    assert.equal(sevenHexes.intensity, ["Matter", "Water", "Air"].includes(name) ? 9 / 19 : name === "Space" ? 0 : name === "Life" ? 3 : 1.5, name);
    assert.equal(sigil(...amplified, "Condense", "Condense").intensity, name === "Matter" ? 9 : ["Water", "Air"].includes(name) ? 18 : name === "Space" ? 0 : name === "Life" ? 12 : 6, name);
    const attenuated = sigil("Attenuate");
    assert.equal(attenuated.sigilEnergy, name === "Space" ? -4 : name === "Life" ? 2 : -1, name);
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
    [{ a: { id: "a" }, b: { id: "b" }, kind: "synthesis" }]);
  assert.equal(combined.intensity, 12 / 127);
  assert.equal(combined.energy, 12);
});

test("Linked Heat combines intensity before applying the fire threshold", () => {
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
  assert.equal(evaluateSigil({ ...heat, intrinsicEnergy: 9 }, []).sigilEnergy, 9);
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
  assert.equal(combatProfile({ ...context, apertureConservation: "radius" }).defense, 36);
});

test("signed lens sweeps select a mode without changing the absolute angle", () => {
  assert.deepEqual(apertureSweep(59), { angle: 60, mode: "area" });
  assert.deepEqual(apertureSweep(-59), { angle: 60, mode: "radius" });
  assert.deepEqual(apertureSweep(-360), { angle: 360, mode: "radius" });
  assert.deepEqual(apertureSweep(360), { angle: 360, mode: "area" });
  assert.deepEqual(apertureSweep(0, "radius"), { angle: 0, mode: "radius" });
});

test("aperture modes share full-circle and localized behavior and preserve zero-hex effects", () => {
  const heat = { element: "heat", energy: 18, intensity: 6, spread: 3, projection: 0, area: 3, nature: "Fire", warnings: [] };
  const cast = { ids: ["heat"], effects: [heat], links: [], family: "radial", projection: 0 };
  for (const angle of [0, 360]) {
    assert.deepEqual(effectCoverage(heat, angle, "radius"), effectCoverage(heat, angle, "area"));
    assert.equal(effectCoverage(heat, angle, "radius").cells.length, 19);
    assert.equal(effectCoverage(heat, angle, "radius").concentration, 1);
    assert.deepEqual(combatProfile({ ...cast, angle, apertureConservation: "radius" }), combatProfile({ ...cast, angle }));
  }
  for (const mode of ["area", "radius"]) {
    assert.deepEqual(effectCoverage({ ...heat, spread: 0 }, 30, mode), { cells: [], concentration: 1 });
  }
  const area = effectCoverage(heat, 30, "area");
  const radius = effectCoverage(heat, 30, "radius");
  assert.equal(area.cells.length, 19);
  assert.ok(radius.cells.length < area.cells.length);
  const adjusted = apertureManifestation(heat, 30, "radius");
  assert.equal(adjusted.intensity, 6 * radius.concentration);
  assert.equal(adjusted.nature, "Intense Fire");
  assert.equal(combatProfile({ ...cast, angle: 30, apertureConservation: "radius" }).power, 2 * adjusted.intensity);
});

test("Focusing adjusts Psychic influence but does not enlarge the allocated Force budget", () => {
  const context = { angle: 30, family: "radial", projection: 0 };
  const force = { element: "force", energy: 6, intensity: 2, spread: 3, projection: 0, area: 3, nature: "Directed Force", warnings: [] };
  const water = { element: "water", energy: 3, intensity: 3, spread: 0, projection: 0, area: 1, nature: "Water", warnings: [] };
  const jet = { ...context, ids: ["force", "water"], effects: [force, water], links: [
    { a: { id: "force" }, b: { id: "water" }, kind: "application" },
  ] };
  assert.equal(combatProfile(jet).power, 0);
  assert.equal(combatProfile({ ...jet, apertureConservation: "radius" }).power, 0);
  const psychic = { ...force, element: "psychic" };
  const mind = { ...context, ids: ["psychic"], effects: [psychic], links: [] };
  assert.equal(combatProfile(mind).power, 0);
  assert.equal(apertureManifestation(psychic, 30, "radius").nature, "Enchantment");
  assert.equal(combatProfile({ ...mind, apertureConservation: "radius" }).power, 0);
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
  assert.match(resolveManifestation(warmContext).description, /strong heat builds across 19 hexes/);
  assert.match(resolveManifestation({ ...warmContext, apertureConservation: "radius" }).description, /magical fire flares across/);
});

test("thermal prose follows the resolved descriptor, footprint, origin and duration", () => {
  const heat = { element: "heat", spread: 0, projection: 0, area: 1, nature: "", warnings: [] };
  const context = { ids: ["heat"], links: [], family: "radial", angle: 0, projection: 0 };
  for (const [intensity, wording] of [
    [0, /temperature stays unchanged/], [1, /gentle warmth/], [3, /strong heat/],
    [5, /magical fire/], [30, /intense flames/], [-1, /gentle chill/],
    [-3, /sharp cold/], [-5, /freezing cold/], [-30, /frigid cold/],
  ]) {
    const result = resolveManifestation({ ...context, effects: [{ ...heat, energy: intensity, intensity }] });
    assert.match(result.description, wording);
    assert.match(result.description, /^For an instant, .*at your position/);
  }
  const distant = resolveManifestation({
    ...context, effects: [{ ...heat, energy: 10, intensity: 5, spread: 2 }], projection: 15, duration: 2,
  });
  assert.match(distant.description, /^For the duration, magical fire flares across 7 hexes centered 15 ft from you/);

  const cold = { ...heat, energy: -6, intensity: -6 };
  const water = { ...heat, element: "water", energy: 3, intensity: 3, spread: -1 };
  const submerged = resolveManifestation({
    ...context, ids: ["heat", "water"], effects: [cold, water], links: [
      { a: { id: "heat" }, b: { id: "water" }, kind: "application" },
    ],
  });
  assert.match(submerged.description, /water freezes into extremely cold ice at the point you touch/);
});

test("cold synthesis sums signed intensity before applying the Frigid multiplier", () => {
  const cold = { ...evaluateRune({ name: "Heat" }, scaleModifierCounts(-6, -3)), warnings: [] };
  const context = { angle: 0, family: "radial", projection: 0, ids: ["a"], effects: [cold], links: [] };
  assert.equal(cold.intensity, -18);
  assert.equal(combatProfile(context).power, 18);
  const link = { a: { id: "a" }, b: { id: "b" }, kind: "synthesis" };
  const linked = { ...context, ids: ["a", "b"], effects: [cold, cold], links: [link] };
  const pool = pooledManifestation(linked.effects, linked.ids, linked.links);
  assert.equal(pool.sigilEnergy, -12);
  assert.equal(pool.spread, -6);
  assert.equal(pool.intensity, -36);
  assert.equal(combatProfile(linked).power, 72);
  assert.match(resolveManifestation(linked).description, /frigid cold.*intensity -36/);
});

test("Element Scales and evaluated sigils share calculation results for every Fundamental rune", () => {
  for (const name of CORE_ELEMENTS) {
    const rune = { name, category: "Element" };
    const constants = { [name.toLowerCase()]: 2.5 };
    for (const net of [-9, -6, -5, 0, 5, 6, 9]) {
      for (const spread of [-6, -1, 0, 1, 6]) {
        const counts = scaleModifierCounts(net, spread);
        const guide = evaluateRune(rune, counts, name.toLowerCase(), 1.25, constants);
        const modifiers = [...counts].flatMap(([type, count]) => Array(count).fill({ name: type, category: "Modifier" }));
        const drawing = evaluate({
          matches: [rune, ...modifiers].map(rune => ({ rune, strokeIndices: [], center: null })),
          unrecognizedStrokeIndices: [],
        }, [], 0, 5, 5, 0, name.toLowerCase(), 1.25, constants);
        const analysis = runeCalculations(drawing);
        const { state: guideState, ...guideRows } = runeCalculations(guide);
        const { state: drawnState, ...drawnRows } = analysis;
        assert.deepEqual(guideRows, drawnRows, `${name}: ${net}/${spread}`);
        assert.deepEqual(guideState.coverage, drawnState.coverage);
        if (drawing.runeFamily === "Creation") assert.equal(analysis.power, undefined);
        if (name === "Force") assert.equal(analysis.power, net < 0 ? undefined : 0);
      }
    }
  }
});

test("calculation rows retain signed boundaries, actual hex counts and separate equilibrium", () => {
  const result = (analysis, label) => analysis.entries.find(row => row.label === label)?.result;
  for (const [net, label] of [[6, "Intense Fire"], [-6, "Frigid"]]) {
    const heat = runeCalculations(evaluateRune({ name: "Heat" }, scaleModifierCounts(net, -5)));
    assert.equal(heat.descriptor, label);
    assert.equal(heat.power, 60);
  }
  const great = runeCalculations(evaluateRune({ name: "Heat", tier: "Great", intrinsicEnergy: 29.99 }, new Map()));
  assert.equal(great.descriptor, "Fire");
  assert.equal(great.power, 29.99);
  const water = evaluateRune({ name: "Water" }, scaleModifierCounts(-6, 2));
  const aperture = 30;
  const coverage = manifestationCoverage(19, 2, aperture, "radius");
  const narrow = runeCalculations(water, aperture, "radius");
  assert.equal(result(narrow, "Sixth Law · Unrestricted hex budget"), 19);
  assert.equal(result(narrow, "Seventh Law · Affected hexes"), coverage.cells.length);
  assert.equal(result(narrow, "Fifth Law · Concentration"), -18 / coverage.cells.length);
  const touch = runeCalculations(evaluateRune({ name: "Water" }, scaleModifierCounts(-6, -1)));
  assert.equal(result(touch, "Seventh Law · Affected hexes"), undefined);
  assert.equal(result(touch, "Runic Saturation · Total excess"), undefined);
  assert.equal(result(touch, "Fifth Law · Concentration"), undefined);
  const ward = evaluateRune({ name: "Ward" }, scaleModifierCounts(9, 2));
  const protectedArea = runeCalculations(ward, aperture, "radius", { score: 1, discountPercent: 20 });
  assert.equal(result(protectedArea, "Ward · Base Defensive Power"), 4.5);
  assert.equal(protectedArea.power, 27);
  assert.equal(result(protectedArea, "Law of Geometric Equilibrium"), 1);
  assert.equal(result(protectedArea, "Runic Saturation · Total excess"), 3);
  assert.equal(runeCalculations(evaluateRune({ name: "Ward" }, scaleModifierCounts(3, -1))).descriptor, "Mental Ward");
  assert.equal(runeCalculations(evaluateRune({ name: "Psychic" }, scaleModifierCounts(-5, 0))).power, undefined);
  assert.equal(runeCalculations(evaluateRune({ name: "Light" }, scaleModifierCounts(10, 0))).descriptor, "Brilliant Light");
  assert.equal(runeCalculations(evaluateRune({ name: "Vitality" }, scaleModifierCounts(-3, 0))).power, 0);
  assert.equal(runeCalculations(evaluateRune({ name: "Void" }, scaleModifierCounts(3, 0))).power, undefined);
});

const alchemyEffect = (name, net, spread, settings) => ({
  ...evaluateRune({ name }, scaleModifierCounts(net, spread), "", 1, settings), warnings: [],
});
const alchemyContext = (ids, effects, links = []) => ({ ids, effects, links, family: "radial", angle: 0, projection: 0 });
const application = (source, target, stage = 1) => ({ a: { id: source }, b: { id: target }, kind: "application", stage });

test("research evidence records unresolved stages without suppressing established manifestations", () => {
  const effects = [alchemyEffect("Space", 0, -3), alchemyEffect("Ward", 3, 0), alchemyEffect("Water", 2, 1)];
  const cast = alchemyContext(["space", "ward", "water"], effects, [application("space", "ward", 2)]);
  const resolution = resolveManifestationStates(cast);
  assert.deepEqual(unresolvedInteractions(resolution), [{
    kind: "application", stage: 2, sources: ["space"], targets: ["ward"], reason: "No defined spatial Application",
  }]);
  const rows = manifestationRows(resolution, combatProfile(cast, undefined, undefined, resolution), resolution.remaining, 0);
  assert.equal(rows.length, 3);
  assert.equal(rows.find(row => row.state.spatial).state.spatial.alteration, -105);
  assert.equal(rows.find(row => row.state.effect.element === "ward").defense, 3);
  assert.equal(rows.find(row => row.state.effect.element === "water").state.quantity, 6);
});

test("Space follows the signed Energy, Spread and Intensity table independently of mass and Power", () => {
  for (const [net, spread, energy, intensity, alteration] of [
    [0, 0, -3, -3, -15], [3, 0, 0, 0, 0], [6, 0, 3, 3, 15],
    [-3, 0, -6, -6, -45], [0, -3, -3, -9, -105], [-3, -3, -6, -18, -945], [0, 3, -3, -1, 15 * Math.sign(-1) * Math.expm1(Math.LN2 / 3)],
  ]) {
    const effect = alchemyEffect("Space", net, spread);
    const context = alchemyContext(["space"], [{ ...effect, mass: 900 }]);
    const [state] = resolveManifestationStates(context).remaining;
    assert.equal(effect.tier, "Great");
    assert.equal(effect.runeFamily, "Influence");
    assert.equal(effect.sigilEnergy, energy);
    assert.equal(state.effect.intensity, intensity);
    assert.equal(state.spatial.alteration, alteration);
    assert.equal(state.range, 0);
    assert.equal(state.kinetic, undefined);
    assert.equal(combatProfile(context).power, 0);
    assert.deepEqual(forceSupport(resolveManifestationStates(context)), { assigned: [], available: [] });
  }
  assert.equal(applySpatialAlteration(17, -45), 0);
  assert.equal(applySpatialAlteration(17, 45), 62);
});

test("Space Synthesis adds signed Intensity once, while undefined staged links leave recipients independent", () => {
  const first = alchemyEffect("Space", 0, -3);
  const opposite = alchemyEffect("Space", 6, -3);
  const second = alchemyEffect("Space", 0, -3);
  const link = { ...application("first", "second"), kind: "synthesis" };
  for (const [other, expected] of [[second, -945], [opposite, 0]]) {
    const resolution = resolveManifestationStates(alchemyContext(["first", "second"], [first, other], [link]));
    assert.equal(resolution.remaining.length, 1);
    assert.deepEqual(resolution.remaining[0].ids, ["first", "second"]);
    assert.equal(resolution.remaining[0].spatial.alteration, expected);
  }
  const mixed = resolveManifestationStates(alchemyContext(["first", "second", "water"],
    [first, opposite, alchemyEffect("Water", 2, 2)], [application("first", "water", 2)]));
  assert.deepEqual(mixed.remaining.map(state => state.ids[0]), ["first", "second", "water"]);
  assert.deepEqual(mixed.remaining.slice(0, 2).map(state => state.spatial.alteration), [-105, 105]);
  assert.equal(mixed.events[0].status, "undefined");
  assert.equal(mixed.events[0].label, "No defined spatial Application");
});

test("Space aperture changes coverage and concentrates dispersed Space only once", () => {
  const effect = alchemyEffect("Space", 0, 3);
  for (const [mode, cells, alteration] of [["area", 37, -15 * Math.expm1(Math.LN2 / 3)], ["radius", 4, -15 * (2 ** (37 / 12) - 1)]]) {
    const analysis = runeCalculations(effect, 30, mode);
    assert.equal(analysis.state.coverage.cells.length, cells);
    assert.ok(Math.abs(analysis.state.spatial.alteration - alteration) < 1e-10);
    assert.equal(analysis.entries.find(entry => entry.label === "Space · Signed alteration").result, analysis.state.spatial.alteration);
  }
  assert.equal(runeCalculations(alchemyEffect("Space", 0, -3, { "space.scale": 7 }), 30, "radius").state.spatial.alteration, -49);
});

test("Space temporal modes preserve the signed application and track Continuous rounds", () => {
  const resolution = resolveManifestationStates(alchemyContext(["space"], [alchemyEffect("Space", -3, 0)]));
  const [state] = resolution.remaining;
  assert.equal(state.spatial.alteration, -45);
  assert.match(describeSpatialInfluence(-45), /^Momentarily contracts/);
  assert.match(describeSpatialInfluence(-45, 4, "persistence"), /Maintains .*45 feet for 5 rounds/);
  assert.match(describeSpatialInfluence(-45, 4, "continuation"), /45 feet each round for 5 rounds/);
  assert.equal(spatialSchedule(-45, 4, "persistence").cumulative, undefined);
  assert.equal(spatialSchedule(-45, 4, "continuation").cumulative, -225);
  for (const mode of ["persistence", "continuation"]) {
    const spell = continuedCast(resolution, 4, mode);
    const next = advanceCampaign(newCampaignClock(), [spell], { unit: "seconds", amount: 30 }).instances[0];
    assert.equal(next.applications, mode === "continuation" ? 5 : 0);
    assert.equal(next.status, "completed");
    assert.equal(next.currentState[0].spatial.alteration, -45);
    assert.equal(next.inkSpent, spell.inkSpent);
  }
});

test("registered Space recalculates with the configured coefficient and leaves its drawing intact", () => {
  const rune = { ...force, name: "Space", elementId: "space", tier: "Great", greatClass: "Primordial" };
  const inscription = { parts: [{ id: "space", sigil: { diameter: 5, strokes: force.strokes } }],
    links: [], angle: 30, apertureConservation: "radius", family: "radial", time: 4, temporalMode: "continuation" };
  const before = JSON.stringify(inscription);
  assert.equal(hasGreatElement(recognizeRunes(force.strokes, [rune])), true);
  const facts = registeredFacts({ inscription }, [rune], { feetPerUnit: 5, elementConstants: { "space.scale": 7 } });
  assert.equal(facts.find(entry => entry.key === "spatial alteration (ft)").value, "-7");
  assert.equal(facts.find(entry => entry.key === "potential cumulative spatial alteration (ft)").value, "-35");
  assert.equal(facts.find(entry => entry.key === "offensive power").value, "0");
  assert.equal(JSON.stringify(inscription), before);
});

test("Life Power uses signed Intensity, preserves the coefficient, and follows Influence coverage", () => {
  for (const [net, spread, energy, intensity, cells, restorative, offensive] of [
    [0, 0, 3, 3, 0, 7.5, 0],
    [-3, -3, 0, 0, 0, 0, 0],
    [-6, -3, -3, -9, 0, 0, 22.5],
    [0, 3, 3, 1, 37, 2.5, 0],
    [-6, 3, -3, -1, 37, 0, 2.5],
  ]) {
    const effect = alchemyEffect("Life", net, spread, { vitality: 2.5 });
    const context = alchemyContext(["life"], [effect]);
    assert.equal(effect.intrinsicEnergy, 3);
    assert.equal(effect.sigilEnergy, energy);
    assert.equal(effect.intensity, intensity);
    assert.equal(effect.runeFamily, "Influence");
    for (const mode of ["area", "radius"]) {
      const cast = { ...context, angle: 30, apertureConservation: mode };
      const resolution = resolveManifestationStates(cast);
      const [state] = resolution.remaining;
      const focused = mode === "radius" && cells > 0;
      const multiplier = focused ? 37 / 4 : 1;
      const combat = combatProfile(cast, undefined, undefined, resolution);
      assert.equal(state.coverage.cells.length, focused ? 4 : cells);
      assert.equal(state.quantity, undefined);
      assert.equal(combat.healing, restorative * multiplier);
      assert.equal(combat.power, offensive * multiplier);
      assert.equal(runeCalculations(effect, 30, mode).power, (restorative + offensive) * multiplier);
    }
  }
  assert.equal(runeCalculations(alchemyEffect("Life", 0, 0, { life: 4 })).power, 12);
  assert.equal(runeCalculations(alchemyEffect("Life", 0, 0, { vitality: 0 })).power, 0);
});

test("Life counts only Continuous applications and reports potential rather than accumulated Power", () => {
  for (const net of [0, -6]) {
    const context = alchemyContext(["life"], [alchemyEffect("Life", net, -2)]);
    const resolution = resolveManifestationStates(context);
    const [state] = resolution.remaining;
    const continuous = lifePowerSchedule(state, 3, "continuation");
    assert.equal(continuous.label, net < 0 ? "Offensive Power" : "Restorative Power");
    assert.deepEqual([continuous.rounds, continuous.power, continuous.total], [3, 12, 36]);
    assert.equal(lifePowerSchedule(state, 3, "persistence").total, undefined);
    assert.equal(lifePowerSchedule(state, 0, "continuation").total, undefined);
    const immediate = continuedCast(resolution, 0, "continuation");
    assert.equal(immediate.status, "completed");
    assert.equal(immediate.currentState[0], state);
    for (const mode of ["persistence", "continuation"]) {
      const spell = continuedCast(resolution, 3, mode);
      const next = advanceCampaign(newCampaignClock(), [spell], { unit: "seconds", amount: 13 }).instances[0];
      assert.equal(next.applications, mode === "continuation" ? 2 : 0);
      assert.equal(next.currentState[0], state);
      assert.equal(next.inkSpent, spell.inkSpent);
    }
  }
});

test("Enhanced Great Runes share their Fundamental element equations at matching Energy", () => {
  const [commonInk] = loadInscriptionMaterials({ getItem: () => null });
  for (const name of ["Heat", "Water", "Matter", "Air", "Light", "Force", "Ward", "Psychic"]) {
    for (const [net, spread] of [[2, -3], [0, 3], [-5, 3]]) {
      const intrinsicEnergy = name === "Air" ? 2 : 4;
      const great = { ...evaluateRune({ name, tier: "Great", greatClass: "Enhanced", intrinsicEnergy },
        scaleModifierCounts(net, spread)), warnings: [] };
      const fundamental = alchemyEffect(name, net + intrinsicEnergy, spread);
      assert.equal(great.intrinsicEnergy, intrinsicEnergy);
      for (const key of ["runeFamily", "sigilEnergy", "energy", "intensity", "spread", "material", "footprint", "nature"]) {
        assert.deepEqual(great[key], fundamental[key], `${name}: ${key}`);
      }
      for (const mode of ["area", "radius"]) {
        const enhanced = runeCalculations(great, 30, mode);
        const ordinary = runeCalculations(fundamental, 30, mode);
        assert.deepEqual(enhanced.state.coverage, ordinary.state.coverage, name);
        assert.equal(enhanced.power, ordinary.power, name);
      }
    }
    const sigil = { id: name, greatRunes: [{ name }], modifiers: [] };
    const exceedsStability = (material, drawing) => materialDiagnostics(material, [drawing], 0).some(item => item.category === "incompatible" && item.severity === "advisory");
    assert.equal(exceedsStability(commonInk, sigil), true);
    assert.equal(exceedsStability(commonInk, { ...sigil, greatRunes: [] }), false);
    assert.equal(exceedsStability({ ...commonInk, supportsGreat: true }, sigil), false);
  }
});

test("staged Air Focusing concentrates only the final recipient and preserves the Force allocation", () => {
  const effects = [alchemyEffect("Force", 3, -3), alchemyEffect("Air", 3, 3), alchemyEffect("Light", 3, 0)];
  const base = alchemyContext(["force", "air", "light"], effects, [
    application("light", "air", 1), application("force", "air", 2),
  ]);
  for (const [angle, mode, cells, power] of [[0, "area", 37, 9], [30, "area", 37, 9], [30, "radius", 4, 83.25]]) {
    const context = { ...base, angle, apertureConservation: mode };
    const resolved = resolveManifestationStates(context);
    const air = resolved.final.find(state => state.ids.includes("air"));
    assert.equal(air.coverage.cells.length, cells);
    assert.equal(air.quantity, effects[1].energy);
    assert.equal(air.material, "Air");
    assert.equal(air.kinetic.airflow, true);
    assert.equal(resolved.applications.at(-1).allocation.power, 9);
    assert.equal(resolved.budgets.find(budget => budget.source === "force").spent, 9);
    assert.equal(combatProfile(context).power, power);
  }
});

test("Air keeps its signed quantity through apertures and uses tier-specific intrinsic Energy", () => {
  for (const [tier, net, spread, energy, quantity] of [
    ["Fundamental", 0, 0, 0, 1], ["Fundamental", 3, 3, 3, 60],
    ["Fundamental", -3, 3, -3, -60], ["Great", 0, 0, 2, 40],
    ["Great", -3, -3, -1, -20],
  ]) {
    const effect = { ...evaluateRune({ name: "Air", tier }, scaleModifierCounts(net, spread), "", 1, { air: 20 }), warnings: [] };
    assert.equal(effect.sigilEnergy, energy);
    for (const mode of ["area", "radius"]) {
      const [state] = resolveManifestationStates({ ...alchemyContext(["air"], [effect]), angle: 30, apertureConservation: mode }).remaining;
      assert.equal(state.quantity, quantity);
      if (state.coverage.cells.length) assert.ok(Math.abs(state.effect.intensity * state.coverage.cells.length - quantity) < 1e-8);
    }
  }
});

test("Light thresholds are signed, use natural three-ring coverage and impose no combat conditions", () => {
  assert.deepEqual([-3, -2.99, -1, -.99, 0, .01, 3, 6, 9].map(lightNature),
    ["Magical Darkness", "Darkness", "Darkness", "Dimming", "No illumination change", "Dim Light", "Bright Light", "Intense Light", "Brilliant Light"]);
  for (const sign of [-1, 1]) {
    const effect = alchemyEffect("Light", 3 * sign, 3);
    const base = { ...alchemyContext(["light"], [effect]), angle: 30 };
    for (const [mode, cells, intensity] of [["area", 37, sign], ["radius", 4, sign * 37 / 4]]) {
      const context = { ...base, apertureConservation: mode };
      const [state] = resolveManifestationStates(context).remaining;
      assert.equal(state.coverage.cells.length, cells);
      assert.equal(state.effect.intensity, intensity);
      assert.equal(state.effect.nature, lightNature(intensity));
      assert.equal(combatProfile(context).condition, "");
      assert.equal(combatProfile(context).power, 0);
    }
  }
});

test("Psychic classifies signed intensity and opposing Synthesis cancels", () => {
  assert.deepEqual([-9, -6, -3, -.1, 0, .1, 3, 6, 9].map(psychicNature),
    ["Terror", "Fear", "Unease", "Apprehension", "Neutral", "Comfort", "Affinity", "Charm", "Enchantment"]);
  const effects = [alchemyEffect("Psychic", 3, -3), alchemyEffect("Psychic", -3, -3)];
  assert.deepEqual(effects.map(effect => [effect.intensity, effect.nature]), [[9, "Enchantment"], [-9, "Terror"]]);
  const context = alchemyContext(["positive", "negative"], effects, [
    { a: { id: "positive" }, b: { id: "negative" }, kind: "synthesis", stage: 1 },
  ]);
  const [state] = resolveManifestationStates(context).remaining;
  assert.equal(state.effect.nature, "Neutral");
  assert.equal(combatProfile(context).power, 0);
  assert.equal(combatProfile(context).condition, "");
});

test("Ward Focusing and natural enclosures preserve their existing unit-edge geometry", () => {
  for (const [spread, descriptor, base] of [[-3, "Mental Ward", 9], [0, "Personal Ward", 3], [3, "Spatial Ward", 1]]) {
    const effect = alchemyEffect("Ward", 3, spread);
    for (const mode of ["area", "radius"]) {
      for (const angle of mode === "area" ? [0] : [0, 30, 60, 90, 150, 210, 270, 330, 360]) {
        const analysis = runeCalculations(effect, angle, mode);
        const boundary = wardBoundary(spread, angle, mode);
        assert.equal(analysis.descriptor, descriptor);
        assert.deepEqual(analysis.state.boundary, boundary);
        assert.ok(Math.abs(analysis.power - base * (boundary?.concentration ?? 1)) < 1e-10);
        if (!boundary) {
          assert.equal(analysis.state.coverage.cells.length, 0);
          continue;
        }
        assert.equal(boundary.length, boundary.points.length - 1);
        for (let index = 1; index < boundary.points.length; index++) {
          const [x, y] = boundary.points[index];
          const [previousX, previousY] = boundary.points[index - 1];
          assert.ok(Math.abs(Math.hypot(x - previousX, y - previousY) - 1) < 1e-8);
        }
        if (mode === "area") assert.equal(boundary.length, boundary.originalLength);
      }
    }
  }
  const personal = alchemyEffect("Ward", 3, 0);
  assert.deepEqual([30, 90, 150, 210, 270, 360].map(angle => runeCalculations(personal, angle, "radius").power),
    [18, 9, 6, 4.5, 3.6, 3]);
  assert.equal(runeCalculations(alchemyEffect("Ward", -3, 0)).state.boundary, undefined);
});

test("Ward Channeling conserves surface area and defense as straight barriers shorten and rise", () => {
  const feetPerEdge = 5 / Math.sqrt(3);
  const closeTo = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-10, `${actual} differs from ${expected}`);
  for (const spread of [0, 1, 3]) {
    const effect = alchemyEffect("Ward", 3, spread);
    const natural = wardBoundary(spread, 0, "area");
    const expectedLength = natural.originalLength * feetPerEdge;
    const context = alchemyContext(["ward"], [effect]);
    let priorHeight = 0;
    let priorLength = Infinity;
    for (const angle of [30, 60, 90, 150, 270, 360]) {
      const cast = { ...context, angle };
      const resolution = resolveManifestationStates(cast);
      const [state] = resolution.remaining;
      const { boundary } = state;
      const { originalLengthFeet, heightFeet, lengthFeet, areaSquareFeet } = boundary.channel;
      closeTo(originalLengthFeet, expectedLength);
      closeTo(heightFeet, 5 * angle / 30);
      closeTo(areaSquareFeet, expectedLength * 5);
      closeTo(lengthFeet * heightFeet, expectedLength * 5);
      assert.ok(heightFeet > priorHeight);
      assert.ok(lengthFeet < priorLength);
      priorHeight = heightFeet;
      priorLength = lengthFeet;
      assert.equal(boundary.enclosedHexes, 0);
      assert.equal(boundary.points.length, 2);
      const [[x1, y1], [x2, y2]] = boundary.points;
      assert.equal(y1, y2);
      closeTo((x2 - x1) * feetPerEdge, lengthFeet);
      assert.equal(state.defensivePower, effect.intensity);
      assert.equal(combatProfile(cast, undefined, undefined, resolution).defense, effect.intensity);
      const calculations = runeCalculations(effect, angle, "area");
      assert.deepEqual(calculations.state.boundary, boundary);
      closeTo(calculations.entries.find(entry => entry.label === "Ward · Barrier length").result, lengthFeet);
      const [row] = manifestationRows(resolution, combatProfile(cast), resolution.remaining, 1, "persistence");
      assert.match(describeManifestationGroup([row]), /straight magical barrier sustained for the duration/);
    }
  }
  for (const angle of [0, 30, 90, 180, 360]) {
    const mental = runeCalculations(alchemyEffect("Ward", 3, -3), angle, "area");
    assert.equal(mental.power, 9);
    assert.equal(mental.state.boundary, undefined);
  }
});

test("Persistent travel accumulates and Continuous synthesized Creation repeats at fixed range", () => {
  const context = alchemyContext(["force", "first", "second", "light"], [
    alchemyEffect("Force", 3, -3), alchemyEffect("Water", 1, 0),
    alchemyEffect("Water", 2, 0), alchemyEffect("Light", 3, 3),
  ], [{ ...application("first", "second"), kind: "synthesis" }, application("force", "first", 2)]);
  const result = resolveManifestationStates(context);
  const water = result.remaining.find(state => state.ids.includes("first"));
  for (const [mode, multiplier, roundsCreated] of [["continuation", 1, 2], ["persistence", 2, 1]]) {
    const spell = continuedCast(result, 3, mode);
    const next = advanceCampaign(newCampaignClock(), [spell], { unit: "rounds", amount: 2 }).instances[0];
    assert.equal(next.currentState.find(state => state.ids.includes("first")).kinetic.travel, water.kinetic.travel * multiplier);
    assert.equal(next.currentState.find(state => state.ids.includes("light")).coverage.cells.length, 37);
    assert.equal(recordedCreation(next)[0].total, water.quantity * roundsCreated);
  }
});

test("Great elemental ring is driven by current Enhanced or Primordial recognition", () => {
  for (const greatClass of ["Enhanced", "Primordial"]) {
    const great = { ...force, tier: "Great", greatClass };
    assert.equal(hasGreatElement(recognizeRunes(force.strokes, [great])), true);
    assert.equal(hasGreatElement(recognizeRunes(force.strokes.slice(0, 1), [great])), false);
  }
  assert.equal(hasGreatElement(recognizeRunes(force.strokes, [force])), false);
});

test("Matter spectrum and coverage keep material identity, quantity, and occupancy distinct", () => {
  const crystal = alchemyEffect("Matter", 6, -6);
  const dust = alchemyEffect("Matter", 6, 6);
  assert.equal(crystal.material, "Crystal");
  assert.equal(dust.material, "Fine dust");
  assert.equal(crystal.energy, 18);
  assert.equal(dust.energy, 18);
  assert.equal(crystal.footprint.hexCount, 1);
  assert.equal(dust.footprint.hexCount, 127);
  const excess = alchemyEffect("Matter", 6, 9);
  assert.equal(excess.saturation.totalExcess, 3);
  assert.equal(excess.material, undefined);
  assert.equal(excess.energy, 18);
  assert.equal(matterIdentity(-6), "Crystal");
  const synthesis = { ...application("a", "b"), kind: "synthesis" };
  const joined = resolveManifestationStates(alchemyContext(["a", "b"], [crystal, crystal], [synthesis]));
  assert.equal(joined.final.length, 1);
  assert.equal(joined.final[0].quantity, 36);
  assert.equal(joined.final[0].material, "Crystal");
  for (const [count, amplify] of [[1, 6], [2, 3], [3, 2]]) {
    const ids = Array.from({ length: count }, (_, i) => String(i));
    const joined = resolveManifestationStates(alchemyContext(ids,
      ids.map(() => alchemyEffect("Matter", amplify, -6)), ids.slice(1).map((id, index) =>
        ({ ...application(String(index), id), kind: "synthesis" }))));
    assert.equal(joined.remaining.length, 1);
    assert.equal(joined.remaining[0].material, "Crystal");
    assert.equal(joined.remaining[0].spread, -6);
    assert.equal(joined.remaining[0].quantity, 18);
    assert.equal(manifestationFootprint(joined.remaining).hexCount, count);
  }
  const distinct = resolveManifestationStates(alchemyContext(["a", "b"], [crystal, dust], [synthesis]));
  assert.deepEqual(distinct.final.map(state => state.material), ["Crystal", "Fine dust"]);
  assert.equal(distinct.transformations[0].status, "undefined");
});

test("thermal influence interpolates and reverses Water phases without consuming its quantity", () => {
  assert.equal(specificThermalInfluence(100, 0), undefined);
  assert.equal(specificThermalInfluence(-9, 18), -.5);
  assert.equal(waterPhases(-.2).ice, 0);
  assert.equal(waterPhases(-1).ice, 1);
  assert.equal(waterPhases(.8).steam, 0);
  assert.equal(waterPhases(6).steam, 1);
  assert.ok(Math.abs(waterPhases(-.6).ice - .5) < 1e-12);
  assert.ok(Math.abs(waterPhases(3.4).steam - .5) < 1e-12);
  for (const q of [-8, -.6, 0, 3.4, 8]) {
    const { ice, liquid, steam } = waterPhases(q);
    assert.ok(Math.abs(ice + liquid + steam - 1) < 1e-12);
  }
  const water = alchemyEffect("Water", 6, 0);
  const cold = alchemyEffect("Heat", -6, -3);
  const warm = alchemyEffect("Heat", 3, -3);
  const force = alchemyEffect("Force", 6, -2);
  const context = alchemyContext(["cold", "warm", "force", "water"], [cold, warm, force, water], [
    application("cold", "water", 1), application("warm", "water", 2), application("force", "water", 3),
  ]);
  const resolved = resolveManifestationStates(context);
  const target = resolved.final.find(state => state.material === "Water");
  assert.equal(target.quantity, 18);
  assert.equal(target.thermal.q, -.5);
  assert.ok(target.thermal.water.ice > 0 && target.thermal.water.ice < 1);
  assert.equal(target.kinetic.power, 12);
  assert.equal(resolved.applications[0].after.thermal.water.ice, 1);
});

test("Force allocation is finite across stages and application never changes crystal identity", () => {
  const force = alchemyEffect("Force", 6, -2);
  const crystal = alchemyEffect("Matter", 6, -6);
  const context = alchemyContext(["force", "crystal", "water", "air"], [
    force, crystal, alchemyEffect("Water", 1, 0), alchemyEffect("Air", 1, 0),
  ], [application("force", "crystal", 1), application("force", "water", 2), application("force", "air", 3)]);
  const result = resolveManifestationStates(context);
  assert.deepEqual(result.allocations.map(item => item.power), [4, 4, 4]);
  assert.deepEqual(result.budgets, [{ source: "force", initial: 12, allocated: 12, spent: 12, remaining: 0 }]);
  const target = result.final.find(state => state.material === "Crystal");
  assert.equal(target.quantity, 18);
  assert.equal(target.kinetic.power, 4);
  const permuted = resolveManifestationStates({ ...context, links: [...context.links].reverse() });
  assert.deepEqual(permuted.allocations, result.allocations);
  const allAtOnce = resolveManifestationStates({ ...context, links: context.links.map(link => ({ ...link, stage: 1 })) });
  assert.deepEqual(allAtOnce.allocations.map(item => item.power), [4, 4, 4]);
});

test("synthesis can transfer unused contributions and cannot reuse prior application intensity", () => {
  const heat = alchemyEffect("Heat", 6, 0);
  const neutral = alchemyEffect("Heat", 0, 0);
  const water = alchemyEffect("Water", 6, 0);
  const synthesis = { ...application("heat", "neutral", 2), kind: "synthesis" };
  const context = alchemyContext(["heat", "neutral", "water", "water2"], [heat, neutral, water, water], [
    synthesis, application("neutral", "water2", 3),
  ]);
  const pooled = resolveManifestationStates(context);
  assert.equal(pooled.allocations[0].power, 6);
  assert.deepEqual(pooled.allocations[0].contributions, [{ source: "heat", power: 6, intensity: 6 }]);
  const previouslySpent = resolveManifestationStates({ ...context, links: [
    application("heat", "water", 1), ...context.links,
  ] });
  assert.deepEqual(previouslySpent.allocations.map(edge => edge.power), [6, 0]);
  assert.deepEqual(previouslySpent.allocations.map(edge => edge.intensity), [6, 0]);
});

test("undefined synthesis and malformed application edges leave independent effects available", () => {
  const heat = alchemyEffect("Heat", 6, 0);
  const water = alchemyEffect("Water", 6, 0);
  const link = { ...application("heat", "water"), kind: "synthesis" };
  const context = alchemyContext(["heat", "water"], [heat, water], [link, application("missing", "water")]);
  const result = resolveManifestation(context);
  assert.equal(result.resolution.final.length, 2);
  assert.equal(result.resolution.transformations[0].status, "undefined");
  assert.match(result.resolution.warnings.join(" "), /invalid connection/);
  assert.equal(result.combat.power, 6);
  assert.equal(result.resolution.final[1].thermal, undefined);
  const cycle = resolveManifestationStates({ ...context, links: [
    application("heat", "water"), application("heat", "water"), application("water", "heat", 2),
  ] });
  assert.match(cycle.warnings.join(" "), /Circular applications/);
  assert.match(cycle.warnings.join(" "), /duplicate connection/);
  assert.equal(cycle.allocations.length, 2);
});


test("signed evaluation retains negative results without inventing mechanical effects", () => {
  for (const name of ["Force", "Ward", "Void", "Custom Arcana"]) {
    const evaluated = evaluateRune({ name, canGoNegative: false }, scaleModifierCounts(-2, -3));
    assert.equal(evaluated.sigilEnergy, -2, name);
    assert.equal(evaluated.spread, -3, name);
    assert.equal(evaluated.intensity, -6, name);
    const analysis = runeCalculations(evaluated);
    assert.equal(analysis.descriptor, "Undefined interpretation", name);
    assert.equal(analysis.state.intensity, -6, name);
    assert.equal(analysis.power, undefined, name);
    assert.deepEqual(analysis.warnings, []);
  }
});

test("Great Creation uses intrinsic Energy and Fundamental Creation retains its baseline", () => {
  const fundamental = { name: "Water" };
  const great = { ...fundamental, tier: "Great", intrinsicEnergy: 2.5 };
  assert.equal(evaluateRune(fundamental, new Map()).energy, 1);
  assert.equal(evaluateRune(great, new Map()).energy, 7.5);
  assert.equal(evaluateRune(great, scaleModifierCounts(-3, 0)).energy, -1.5);
  const registeredHeat = evaluateRune({ name: "Ember Script", elementId: "heat", tier: "Great", intrinsicEnergy: -6 }, new Map());
  assert.equal(registeredHeat.runeFamily, "Power");
  assert.equal(registeredHeat.intensity, -6);
  assert.equal(runeCalculations(registeredHeat).damageType, "cold");
});

test("casting playback follows staged dependencies and retains the exact inherited Water phases", () => {
  const context = alchemyContext(["cold", "warm", "force", "water"], [
    alchemyEffect("Heat", -6, -3), alchemyEffect("Heat", 3, -3),
    alchemyEffect("Force", 6, -2), alchemyEffect("Water", 6, 0),
  ], [application("cold", "water", 1), application("warm", "water", 2), application("force", "water", 3)]);
  const resolved = resolveManifestationStates(context);
  const beats = castingTimeline(resolved);
  const thermal = beats[4].events[0];
  const motion = beats[5].events[0];
  assert.ok(thermal.after.thermal.water.ice > 0 && thermal.after.thermal.water.ice < 1);
  assert.deepEqual(motion.dependencies, [4]);
  assert.equal(motion.before, thermal.after);
  assert.equal(motion.after.thermal.water, thermal.after.thermal.water);
  assert.equal(beats.at(-1).after, resolved.remaining);
});

test("playback presents simultaneous applications and leaves undefined synthesis separate", () => {
  const synth = { ...application("water", "air", 1), kind: "synthesis" };
  const context = alchemyContext(["water", "air", "force"], [
    alchemyEffect("Water", 2, 1), alchemyEffect("Air", 2, 1), alchemyEffect("Force", 4, 0),
  ], [synth, application("force", "water", 1), application("force", "air", 1)]);
  const beats = castingTimeline(resolveManifestationStates(context));
  assert.equal(beats[3].events[0].status, "undefined");
  assert.equal(beats[3].events[0].after, undefined);
  assert.deepEqual(beats[3].before, beats[3].after);
  assert.equal(beats[4].events.length, 2);
  assert.ok(beats[4].events.every(event => event.dependencies.length === 0));
});

test("opposing thermal synthesis playback uses the exact signed cancellation result", () => {
  const link = { ...application("hot", "cold", 1), kind: "synthesis" };
  const resolution = resolveManifestationStates(alchemyContext(["hot", "cold"], [
    alchemyEffect("Heat", 4, -2), alchemyEffect("Heat", -4, -2),
  ], [link]));
  const synthesis = castingTimeline(resolution)[3];
  assert.equal(synthesis.events[0].status, "resolved");
  assert.equal(synthesis.events[0].source.intensity, -synthesis.events[0].before.intensity);
  assert.equal(synthesis.after.length, 1);
  assert.equal(synthesis.after[0].intensity, 0);
  assert.equal(synthesis.after[0], resolution.final[0]);
});

test("configured Great Time Energy produces a relative rate", () => {
  const time = evaluateRune({ name: "Time", intrinsicEnergy: 3 }, scaleModifierCounts(-1, 2));
  assert.equal(time.tier, "Great");
  assert.equal(time.runeFamily, "Influence");
  assert.equal(time.sigilEnergy, 2);
  assert.equal(time.interpretationStatus, "resolved");
  assert.equal(runeCalculations(time).power, undefined);
});

test("Time keeps positive reciprocal rates, uses external duration, and adds Intensity before evaluation", () => {
  for (const [net, spread, intensity, rate] of [[0, 0, 3, 2], [3, 0, 6, 4], [-3, 0, 0, 1],
    [-6, 0, -3, .5], [0, -3, 9, 8], [-6, -3, -9, .125], [0, 3, 1, 2 ** (1 / 3)]]) {
    const effect = alchemyEffect("Time", net, spread);
    const context = alchemyContext(["time"], [effect]);
    const resolved = resolveManifestationStates(context);
    const [state] = resolved.remaining;
    assert.equal(state.intensity, intensity);
    assert.equal(state.temporal.rate, rate);
    for (const mode of ["continuation", "persistence"]) {
      const spell = continuedCast(resolved, 1, mode);
      const advanced = advanceCampaign(newCampaignClock(), [spell], { amount: 1, unit: "rounds" }).instances[0];
      assert.equal(advanced.status, "completed");
      assert.equal(advanced.currentState[0].temporal.rate, rate);
    }
  }
  const context = alchemyContext(["fast", "slow"], [alchemyEffect("Time", 0, -3), alchemyEffect("Time", -6, -3)],
    [{ ...application("fast", "slow"), kind: "synthesis" }]);
  const [result] = resolveManifestationStates(context).remaining;
  assert.equal(result.temporal.rate, 1);
  assert.equal(runeCalculations(alchemyEffect("Time", 5000, 0)).state.temporal.rate, undefined);
  assert.equal(runeCalculations(alchemyEffect("Space", -5000, 0)).state.spatial.alteration, undefined);
});

test("a fifteen-sigil manifestation resolves and previews seven sequential dependency stages", () => {
  const ids = Array.from({ length: 15 }, (_, index) => String(index));
  const effects = ids.map((_, index) => index < 7 ? alchemyEffect("Heat", index % 2 ? 4 : -4, -2)
    : index === 7 ? alchemyEffect("Water", 4, 0) : alchemyEffect("Air", 1, 0));
  const links = ids.slice(0, 7).map((id, index) => application(id, ids[7], index + 1));
  const result = resolveManifestationStates(alchemyContext(ids, effects, links));
  assert.deepEqual(result.applications.map(entry => entry.allocation.stage), [1, 2, 3, 4, 5, 6, 7]);
  assert.ok(result.applications[1].before.thermal);
  assert.ok(result.final.some(state => state.ids.includes("14")));
  const beats = castingTimeline(result);
  assert.ok(beats.some(beat => beat.events.some(event => event.stage === 7 && event.dependencies.length > 0)));
});

test("independent dispersed Light includes the origin and three rings", () => {
  const light = alchemyEffect("Light", 2, 3);
  const result = resolveManifestationStates(alchemyContext(["light"], [light], []));
  assert.equal(manifestationFootprint(result.remaining).hexCount, 37);
});

test("thermal application spends its source and preserves the target footprint and prior snapshots", () => {
  const result = resolveManifestationStates(alchemyContext(["cold", "water", "light"], [
    alchemyEffect("Heat", -6, 3), alchemyEffect("Water", 2, 0), alchemyEffect("Light", 2, 3),
  ], [application("cold", "water")]));
  const [event] = result.events;
  assert.ok(event.source.coverage.cells.length > event.before.coverage.cells.length);
  assert.equal(event.after.coverage, event.before.coverage);
  assert.ok(event.after.thermal);
  assert.deepEqual(result.remaining.map(state => state.ids[0]), ["water", "light"]);
  assert.equal(manifestationFootprint(result.remaining).hexCount, 37);
  assert.ok(castingTimeline(result)[2].after.includes(event.source));
  assert.ok(!castingTimeline(result).at(-1).after.includes(event.source));
});

test("Force redistributes target coverage using travel without replacing its material or shape", () => {
  const force = { ...alchemyEffect("Force", 6, -2), projection: 3 };
  const result = resolveManifestationStates(alchemyContext(["force", "water"], [
    force, alchemyEffect("Water", 2, 1),
  ], [application("force", "water")]));
  const { before, after } = result.applications[0];
  assert.equal(after.coverage, before.coverage);
  assert.equal(after.quantity, before.quantity);
  assert.equal(after.material, "Water");
  const spatial = manifestationFootprint(result.remaining);
  assert.equal(spatial.range, 5 * (12 / (6 * WATER_POUNDS_PER_GALLON)));
  assert.equal(spatial.footprints[0].column, spatial.range / 5);
  assert.equal(spatial.hexCount, before.coverage.cells.length);
});

test("sequential thermal and optical properties survive while Ward retains personal coverage", () => {
  const result = resolveManifestationStates(alchemyContext(["cold", "water", "light", "ward"], [
    alchemyEffect("Heat", -6, -3), alchemyEffect("Water", 2, 0),
    alchemyEffect("Light", 2, 3), alchemyEffect("Ward", 2, 0),
  ], [application("cold", "water", 1), application("light", "water", 2), application("water", "ward", 3)]));
  const [thermal, optical, ward] = result.events;
  assert.equal(optical.before, thermal.after);
  assert.equal(optical.after.thermal, thermal.after.thermal);
  assert.equal(optical.after.coverage, thermal.after.coverage);
  assert.equal(ward.source, optical.after);
  assert.ok(ward.after.inherited.includes("Refracted light"));
  assert.equal(ward.after.coverage, ward.before.coverage);
  assert.equal(ward.after.range, ward.before.range);
  assert.equal(manifestationFootprint(result.remaining).hexCount, 37);
  assert.deepEqual(result.remaining.map(state => state.ids[0]), ["water", "light", "ward"]);
});

test("undefined optical links preserve independent Light and a personal Ward", () => {
  const result = resolveManifestationStates(alchemyContext(["light", "ward"], [
    alchemyEffect("Light", 2, 3), alchemyEffect("Ward", 2, 0),
  ], [application("light", "ward")]));
  assert.equal(result.events[0].status, "undefined");
  assert.equal(result.events[0].after, undefined);
  assert.deepEqual(result.remaining.map(state => state.coverage), result.initial.map(state => state.coverage));
  assert.equal(manifestationFootprint(result.remaining).hexCount, 37);
});

test("range uses each remaining effect's own travel and the final hex count counts overlap once", () => {
  const force = { ...alchemyEffect("Force", 3, -3), projection: 3 };
  const light = { ...alchemyEffect("Light", 2, 3), projection: 4 };
  const result = resolveManifestationStates(alchemyContext(["force", "water", "light"], [
    force, alchemyEffect("Matter", 1, 0), light,
  ], [application("force", "water")]));
  const footprint = manifestationFootprint(result.remaining);
  assert.equal(footprint.range, 20);
  assert.equal(footprint.hexCount, 37);
});

test("Draw creates Synthesis and clicks advance Application from the original source", () => {
  const a = { id: "a", target: "b" }, b = { id: "b", target: "a" };
  const synthesis = drawConnection([], a, b);
  assert.deepEqual(synthesis, [{ a, b, kind: "synthesis", stage: 1 }]);
  assert.equal(drawConnection(synthesis, b, a), synthesis);
  const application = advanceConnection(synthesis[0], 3);
  assert.deepEqual(application, { a, b, kind: "application", stage: 1 });
  const second = advanceConnection(application, 3);
  const third = advanceConnection(second, 3);
  assert.deepEqual(third, { a, b, kind: "application", stage: 3 });
  assert.deepEqual(advanceConnection(third, 3), synthesis[0]);
  const seventh = { ...application, stage: 7 };
  assert.deepEqual(advanceConnection(seventh, 7), synthesis[0]);
  assert.deepEqual(advanceConnection(advanceConnection(seventh, 7), 7), application);
  assert.deepEqual(drawConnection([application], b, a), [application]);
});

test("aperture chevrons mark both directions through a full revolution", () => {
  assert.deepEqual(apertureChevronAngles(0, "area"), []);
  assert.deepEqual(apertureChevronAngles(60, "area"), [30, 60]);
  assert.deepEqual(apertureChevronAngles(60, "radius"), [-30, -60]);
  for (const [mode, sweep] of [["area", 360], ["radius", -360]]) {
    assert.equal(apertureChevronAngles(360, mode).length, 12);
    assert.equal(apertureChevronAngles(360, mode).at(-1), sweep);
    assert.deepEqual(apertureSweep(sweep), { angle: 360, mode });
    const context = alchemyContext(["light"], [alchemyEffect("Light", 2, 3)]);
    assert.equal(resolveManifestationStates({ ...context, angle: 360, apertureConservation: mode }).initial[0].aperture, 360);
    assert.equal(resolveManifestationStates({ ...context, angle: 0, apertureConservation: mode }).initial[0].aperture, 0);
    const drawing = { parts: [{ id: "light", sigil: { diameter: 5, strokes: [] } }],
      links: [], time: 0, family: "radial", apertureConservation: mode };
    assert.notEqual(inscriptionKey({ ...drawing, angle: 0 }), inscriptionKey({ ...drawing, angle: 360 }));
  }
});

test("30-degree apertures stay one hex wide and 60-degree apertures admit cone cells", () => {
  assert.deepEqual(manifestationCoverage(19, 2, 30).cells, Array.from({ length: 19 }, (_, q) => ({ q, r: 0 })));
  assert.deepEqual(manifestationCoverage(19, 2, 30, "radius").cells, [{q: 0, r: 0}, {q: 1, r: 0}, {q: 2, r: 0}]);
  assert.ok(manifestationCoverage(19, 2, 60).cells.some(({ r }) => r !== 0));
});

test("Water creation and destruction preserve quantity through spread changes", () => {
  const bare = alchemyEffect("Water", 0, 0);
  const amplified = alchemyEffect("Water", 3, 0);
  const dispersed = alchemyEffect("Water", 3, 3);
  const condensed = alchemyEffect("Water", 3, -3);
  const moreCondensed = alchemyEffect("Water", 3, -6);
  assert.equal(bare.energy, 1);
  for (const effect of [amplified, dispersed, condensed, moreCondensed]) assert.equal(effect.energy, 9);
  assert.equal(effectCoverage(dispersed, 0).cells.length, 37);
  assert.equal(effectCoverage(condensed, 0).cells.length, 0);
  assert.deepEqual(effectCoverage(moreCondensed, 0), effectCoverage(condensed, 0));
  const destroy = resolveManifestation(alchemyContext(["water"], [alchemyEffect("Water", -3, 0)]));
  assert.equal(destroy.resolution.remaining[0].quantity, -9);
  assert.match(destroy.description, /Removes up to 9 gallons of water/);
});

test("Fire Bolt moves Heat 15 or 45 feet while preserving 9 Fire Power", () => {
  const heat = alchemyEffect("Heat", 3, -3);
  for (const [spread, intensity, travel] of [[0, 3, 15], [-3, 9, 45]]) {
    const force = alchemyEffect("Force", 3, spread);
    const result = resolveManifestation(alchemyContext(["force", "heat"], [force, heat], [application("force", "heat")]));
    const [target] = result.resolution.remaining;
    assert.deepEqual(target.ids, ["heat"]);
    assert.equal(target.kinetic?.intensity, intensity);
    assert.equal(target.kinetic?.travel, travel);
    assert.equal(target.range, 0);
    assert.equal(target.power, 9);
    assert.equal(result.combat.power, 9);
    assert.equal(result.combat.type, "fire");
    assert.equal(manifestationFootprint(result.resolution.remaining).range, travel);
  }
});

test("specific Force uses real material mass, preserves identity, and retains unknown movement", () => {
  const force = alchemyEffect("Force", 3, -3);
  for (const [net, mass, travel] of [[1, 3, 15], [10, 30, 1.5]]) {
    const matter = alchemyEffect("Matter", net, -6);
    const result = resolveManifestationStates(alchemyContext(["force", "matter"], [force, matter], [application("force", "matter")]));
    const target = result.remaining.find(state => state.ids.includes("matter"));
    assert.equal(target.mass, mass);
    assert.equal(target.material, "Crystal");
    assert.equal(target.kinetic.travel, travel);
  }
  for (const mass of [undefined, 0]) assert.equal(forceMovement(9, "material", mass).travel, undefined);
  assert.equal(forceMovement(9, "material", 3, {"force.distance": 10}).travel, 30);
  const air = resolveManifestationStates(alchemyContext(["force", "air"], [force, alchemyEffect("Air", 1, 0)],
    [application("force", "air")]));
  assert.equal(air.remaining[0].kinetic.airflow, true);
  assert.equal(air.remaining[0].kinetic.intensity, 9);
  const psychic = resolveManifestationStates(alchemyContext(["force", "psychic"], [force, alchemyEffect("Psychic", 1, 0)],
    [application("force", "psychic")]));
  assert.equal(psychic.events[0].status, "undefined");
  assert.equal(psychic.remaining.length, 2);
});

const continuedCast = (resolution, time, temporalMode) => activateMagic({
  spellId: "temporal-fixture", name: "Temporal fixture", witch: "Test witch", witchId: "test",
  inscription: { parts: [], links: [], family: "radial", angle: 0, time, temporalMode },
  inkSpent: 0, plannedState: resolution.remaining, continuation: continuationPlan(resolution),
}, newCampaignClock(), 0);

test("Persistence preserves Light and Ward without reapplying their effects", () => {
  assert.equal(temporalModeLabel("persistence"), "Persistent");
  assert.equal(temporalModeLabel("continuation"), "Continuous");
  const result = resolveManifestationStates(alchemyContext(["light", "ward"], [
    alchemyEffect("Light", 3, 0), alchemyEffect("Ward", 3, 0),
  ]));
  const spell = continuedCast(result, 3, "persistence");
  const next = advanceCampaign(newCampaignClock(), [spell], { unit: "rounds", amount: 2 }).instances[0];
  assert.equal(next.applications, 0);
  assert.equal(next.currentState, spell.currentState);
  assert.equal(next.currentState[0].intensity, result.initial[0].intensity);
  assert.equal(next.currentState[1].defensivePower, result.initial[1].defensivePower);
});

test("Continuous repeats Water and Heat projections at their original per-application range", () => {
  for (const [name, net, spread] of [["Water", 1, 0], ["Heat", 3, -3]]) {
    const result = resolveManifestationStates(alchemyContext(["force", "target"], [
      alchemyEffect("Force", 3, -3), alchemyEffect(name, net, spread),
    ], [application("force", "target")]));
    const [planned] = result.remaining;
    const instantaneous = continuedCast(result, 0, "continuation");
    assert.equal(instantaneous.status, "completed");
    assert.equal(instantaneous.currentState[0].kinetic.travel, planned.kinetic.travel);
    const spell = continuedCast(result, 3, "continuation");
    assert.equal(spell.currentState[0].kinetic.travel, 0);
    const five = advanceCampaign(newCampaignClock(), [spell], { unit: "seconds", amount: 5 });
    assert.equal(five.instances[0].applications, 0);
    const twelve = advanceCampaign(five.clock, five.instances, { unit: "seconds", amount: 7 });
    const progressed = twelve.instances[0];
    assert.equal(progressed.applications, 2);
    assert.equal(progressed.currentState[0].kinetic.travel, planned.kinetic.travel);
    assert.equal(progressed.currentState[0].quantity, planned.quantity);
    assert.equal(progressed.currentState[0].mass, planned.mass);
    assert.equal(progressed.currentState[0].power, planned.power);
    const expired = advanceCampaign(twelve.clock, twelve.instances, { unit: "seconds", amount: 300 }).instances[0];
    assert.equal(expired.status, "completed");
    assert.equal(expired.applications, 3);
  }
});

test("Continuous Water batches preserve mass and receive the same split thermal allocation", () => {
  const result = resolveManifestationStates(alchemyContext(["heat", "water", "water2"], [
    alchemyEffect("Heat", -3, 0), alchemyEffect("Water", 1, 0), alchemyEffect("Water", 1, 0),
  ], [application("heat", "water"), application("heat", "water2")]));
  const plan = continuationPlan(result);
  assert.deepEqual(plan.applications.map(event => event.intensity), [-1.5, -1.5]);
  for (const [count, ice] of [[1, .375], [2, .375]]) {
    for (const water of continuedManifestations(result.remaining, plan, count)) {
      assert.equal(water.mass, 3 * WATER_POUNDS_PER_GALLON);
      assert.equal(water.quantity, 3);
      assert.ok(Math.abs(water.thermal.water.ice - ice) < 1e-10);
    }
  }
});

test("Continuation records allocated Force for unknown mass without fabricating travel", () => {
  const result = resolveManifestationStates(alchemyContext(["force", "air"], [
    alchemyEffect("Force", 3, -3), alchemyEffect("Air", 1, 0),
  ], [application("force", "air")]));
  const plan = continuationPlan(result);
  assert.equal(plan.applications[0].intensity, 9);
  assert.equal(plan.applications[0].travel, undefined);
  const state = continuedManifestations(result.remaining, plan, 3)[0];
  assert.equal(state.kinetic.airflow, true);
  assert.equal(state.kinetic.travel, 0);
});

test("legacy orientation cannot distinguish rotationally equivalent rune identities", () => {
  const legacy = { ...force, orientation: "Sensitive", temporalIndex: 3, active: false };
  const rotated = { ...force, id: "other", name: "Other",
    strokes: [element(null, 1), element(2, 3, 5, 0)] };
  assert.equal(findRuneGeometryConflict(rotated, [legacy])?.id, force.id);
  assert.equal(findRuneGeometryConflict({ ...rotated, id: force.id }, [legacy]), undefined);
  assert.equal(recognizeRunes(rotated.strokes, [{ ...legacy, active: true }], 3).matches[0].rune.id, force.id);
  const modifier = { id: "amp", name: "Amplify", category: "Modifier", temporalIndex: 0, active: true,
    strokes: [stroke("m2:0", "m2:1", "m1:1", "m2:0")] };
  const rotatedModifier = { ...modifier, id: "other", strokes: [stroke("m2:3", "m2:4", "m1:4", "m2:3")] };
  assert.equal(findRuneGeometryConflict(rotatedModifier, [modifier])?.id, modifier.id);
  assert.equal(getGlowColor({ ...modifier, glowColor: "#123456" }), "#123456");
});

test("lifting uses adjusted Force intensity and accounts for each spent allocation once", () => {
  const counts = scaleModifierCounts(3, -6);
  for (const coefficient of [1, 10, 20]) {
    const effect = { ...evaluateRune({ name: "Force" }, counts, "", 1, { force: coefficient }), warnings: [] };
    assert.equal(effect.sigilEnergy, 3);
    assert.equal(effect.energy, 3);
    assert.equal(effect.intensity, 18);
    assert.equal(forceLiftingCapacity(effect.intensity, effect.balance).weight, 18 * coefficient);
    const base = { ids: ["f"], effects: [effect], links: [], family: "radial", projection: 0, angle: 0 };
    assert.equal(forceSupport(resolveManifestationStates(base)).available[0].weight, 18 * coefficient);
  }
  const great = evaluateRune({ name: "Great Force", elementId: "force", tier: "Great", intrinsicEnergy: 2 }, counts);
  assert.equal(great.sigilEnergy, 5);
  assert.equal(great.intensity, 30);

  const force = { ...evaluateRune({ name: "Force" }, counts, "", 1, { force: 10 }), warnings: [] };
  const water = { ...evaluateRune({ name: "Water" }, scaleModifierCounts(3, 0)), warnings: [] };
  const context = { ids: ["f", "w", "w2"], effects: [force, water, water], family: "radial", projection: 0, angle: 0,
    links: [{ a: { id: "f" }, b: { id: "w" }, kind: "application", stage: 1 },
      { a: { id: "f" }, b: { id: "w2" }, kind: "application", stage: 2 }] };
  const split = forceSupport(resolveManifestationStates(context));
  assert.deepEqual(split.assigned.map(item => item.weight), [90, 90]);
  assert.deepEqual(split.available, []);
  const dispersedForce = { ...evaluateRune({ name: "Force" }, scaleModifierCounts(6, 2), "", 1, { force: 10 }), warnings: [] };
  const concentrated = resolveManifestationStates({ ids: ["f"], effects: [dispersedForce], links: [], family: "radial",
    projection: 0, angle: 30, apertureConservation: "radius" });
  assert.ok(concentrated.final[0].intensity > dispersedForce.intensity);
  assert.equal(forceSupport(concentrated).available[0].weight, 10 * concentrated.final[0].intensity);
});

test("physical Creation accumulates only in Continuous mode and survives expiration", () => {
  for (const name of ["Water", "Matter", "Air"]) {
    const bare = evaluateRune({ name }, new Map());
    const normal = evaluateRune({ name }, scaleModifierCounts(3, 0));
    const condensed = evaluateRune({ name }, scaleModifierCounts(3, -3));
    assert.equal(bare.energy, 1);
    assert.equal(normal.energy, 9);
    assert.equal(condensed.energy, 9);
    const plannedState = resolveManifestationStates({ ids: ["material"], effects: [{ ...condensed, warnings: [] }],
      family: "radial", projection: 0, angle: 0, links: [] }).remaining;
    for (const [time, mode, expected] of [[0, "continuation", 9], [3, "persistence", 9], [3, "continuation", 27]]) {
      const clock = newCampaignClock();
      const instance = activateMagic({ spellId: name, name, witch: "", witchId: "witch", inkSpent: 0, plannedState,
        inscription: { parts: [], links: [], time, temporalMode: mode, angle: 0, family: "radial" } }, clock, 0);
      if (time > 0 && mode === "continuation") {
        assert.equal(recordedCreation(instance)[0].total, 0);
        const interim = advanceCampaign(clock, [instance], { unit: "seconds", amount: 7 }).instances[0];
        assert.equal(recordedCreation(interim)[0].total, 9);
      }
      const ended = advanceCampaign(clock, [instance], { unit: "rounds", amount: 3 }).instances[0];
      assert.equal(ended.status, "completed");
      assert.equal(recordedCreation(ended)[0].total, expected);
      assert.equal(recordedPhysicalStates(ended)[0].quantity, expected);
      assert.equal(advanceCampaign(clock, [ended], { unit: "rounds", amount: 10 }).instances[0], ended);
    }
  }
});

test("saved sigil grouping uses stable elemental identity and tier without altering recognition", () => {
  const recognition = rune => ({ matches: [{ rune }], strokeColors: {}, unrecognizedStrokeIndices: [] });
  const oldHeat = recognition({ ...force, name: "Renamed thermal rune", elementId: "heat", tier: "Fundamental" });
  assert.deepEqual(classifySavedSigil(oldHeat), { tier: "Fundamental", element: "heat", label: "Entropy" });
  for (const elementId of ["life", "space", "time"]) {
    const result = recognition({ ...force, name: "Renamed", elementId, tier: "Fundamental" });
    assert.equal(classifySavedSigil(result).tier, "Great");
    assert.match(classifySavedSigil(result).label, /Primordial/);
  }
  assert.equal(classifySavedSigil(oldHeat, true), undefined);
  assert.equal(classifySavedSigil({ ...oldHeat, unrecognizedStrokeIndices: [1] }), undefined);
  assert.equal(oldHeat.matches[0].rune.id, force.id);
});

test("independent, synthesized and redundant Force applications preserve recipient identity", () => {
  const constants = { matter: 3, force: 5, "force.distance": 5 };
  const effect = (name, net, spread) => ({ ...evaluateRune({ name }, scaleModifierCounts(net, spread), "", 1, constants), warnings: [] });
  const force = effect("Force", 3, -6);
  const crystal = effect("Matter", 3, -6);
  const base = alchemyContext(["f", "m1", "m2"], [force, crystal, crystal], []);
  const toA = application("f", "m1");
  const toB = application("f", "m2");
  const join = { ...application("m1", "m2"), kind: "synthesis" };

  function resolve(links) {
    const context = { ...base, duration: 3, links };
    const result = resolveManifestation(context);
    const rows = manifestationRows(result.resolution, result.combat, result.resolution.remaining, 3);
    return { result, rows, presented: groupManifestationRows(rows) };
  }
  const a = resolve([toA, toB]);
  assert.deepEqual(a.rows.map(row => row.state.ids), [["m1"], ["m2"]]);
  for (const row of a.rows) {
    assert.equal(row.state.quantity, 9);
    assert.equal(row.material, "Crystal");
    assert.equal(row.allocatedIntensity, 9);
    assert.equal(row.range, 5);
    assert.equal(row.power, 9);
    assert.equal(row.type, "bludgeoning");
    assert.equal(row.weight, 45);
    assert.equal(row.cells.length, 1);
    assert.equal(row.targetSlots, 1);
    assert.equal(row.duration, "3 rounds · Persistent");
  }
  assert.equal(a.presented.length, 1);
  assert.deepEqual(a.presented[0], a.rows);
  assert.equal(a.presented[0][0], a.rows[0]);
  assert.equal(describeManifestationGroup(a.presented[0]), "Creates and propels two independent 9-lb masses of crystal.");
  assert.equal(a.presented[0].reduce((total, row) => total + row.targetSlots, 0), 2);
  assert.equal(a.result.combat.power, 18);
  assert.equal(applicationCalculations(a.result.resolution, ["m1"]).find(row => row.label.endsWith("Force travel")).result, 5);
  assert.equal(applicationCalculations(a.result.resolution, ["m2"]).find(row => row.label.endsWith("Offensive Power")).result, 9);

  for (const links of [[join, toA], [toA, toB, join], [join, toB, toA]]) {
    const b = resolve(links);
    const [row] = b.rows;
    assert.equal(b.rows.length, 1);
    assert.deepEqual(row.state.ids, ["m1", "m2"]);
    assert.equal(row.state.quantity, 18);
    assert.equal(row.state.spread, -6);
    assert.equal(row.material, "Crystal");
    assert.equal(row.allocatedIntensity, 18);
    assert.equal(row.range, 5);
    assert.equal(row.power, 18);
    assert.equal(row.weight, 90);
    assert.equal(row.cells.length, 2);
    assert.equal(row.targetSlots, undefined);
    assert.equal(b.result.resolution.allocations.length, 1);
    assert.equal(describeManifestationGroup(b.presented[0]), "Creates and propels 18 lb of crystal.");
    assert.equal(synthesisCalculations(b.result.resolution).find(calc => calc.label.includes("concentration")).result, 9);
  }
  const staged = resolve([join, toA, { ...toB, stage: 2 }]);
  assert.deepEqual(staged.result.resolution.allocations.map(allocation => [allocation.stage, allocation.intensity]), [[1, 9], [2, 9]]);
  const cost = links => spellInk({ parts: base.ids.map(id => ({ id })), angle: 0, time: 0, family: "radial", links }, []);
  assert.ok(cost([join, toA, toB]) > cost([join, toA]));
});

test("thermal allocation uses distinct Water recipients across aliases and future stages", () => {
  const heat = alchemyEffect("Heat", 3, -3);
  const water = alchemyEffect("Water", 3, 0);
  const base = alchemyContext(["e", "w1", "w2", "w3"], [heat, water, water, water], []);
  const join = { ...application("w2", "w3", 2), kind: "synthesis" };
  const context = { ...base, links: [application("e", "w1", 1), join, application("e", "w2", 2), application("e", "w3", 2)] };
  const resolution = resolveManifestationStates(context);
  assert.deepEqual(resolution.allocations.map(entry => entry.intensity), [4.5, 4.5]);
  assert.deepEqual(resolution.remaining.map(state => [state.ids, state.quantity, state.thermal?.cumulative]), [
    [["w1"], 9, 4.5], [["w2", "w3"], 18, 4.5],
  ]);
});

test("Great Creation derivations include intrinsic Energy and keep the bare exception", () => {
  const great = evaluateRune({ name: "Great Matter", elementId: "matter", tier: "Great", intrinsicEnergy: 2 },
    new Map([["amplify", 1], ["attenuate", 1]]));
  const quantity = runeCalculations(great).entries.find(entry => entry.label.endsWith("Material quantity"));
  assert.equal(great.energy, 6);
  assert.equal(quantity.result, 6);
  assert.match(quantity.expression, /μ = κε = κ\(ν \+ α − β\)/);
  assert.match(quantity.substitution, /3 × \(2 \+ 1 − 1\)/);
  const bare = evaluateRune({ name: "Matter" }, new Map());
  assert.equal(runeCalculations(bare).entries.find(entry => entry.label.endsWith("Material quantity")).result, 1);
});

test("material affinity applies once to signed Synthesis and preserves independent Creation quantities", () => {
  const solve = (ids, effects, links, affinities) =>
    resolveManifestationStates({ ...alchemyContext(ids, effects, links), materialAffinities: affinities });
  const effects = [alchemyEffect("Space", -5, 0), alchemyEffect("Space", -1, 0), alchemyEffect("Time", 1, 0),
    ...["Water", "Matter", "Air"].map(element => alchemyEffect(element, 3, 2))];
  const ids = ["a", "b", "clock", "water", "matter", "air"];
  const edges = [{ ...application("a", "b"), kind: "synthesis" }];
  const neutral = solve(ids, effects, edges);
  assert.deepEqual(neutral, solve(ids, effects, edges, { space: 1, time: 1 }));
  const infused = solve(ids, effects, edges, { space: 1.25, time: .75, water: 2, matter: 2, air: 2 });
  const space = infused.final.find(state => state.ids.includes("a"));
  const clock = infused.final.find(state => state.ids.includes("clock"));
  assert.deepEqual([space.originalIntensity, space.intensity, space.spatial.alteration], [-12, -15, -465]);
  assert.equal(neutral.final.find(state => state.ids.includes("a")).spatial.alteration, -225);
  assert.deepEqual([clock.originalIntensity, clock.intensity, clock.temporal.rate], [4, 3, 2]);
  for (const id of ids.slice(3)) {
    assert.deepEqual(infused.final.find(state => state.ids.includes(id)), neutral.final.find(state => state.ids.includes(id)));
  }
  const cancelled = solve(["a", "b"], [alchemyEffect("Space", -4, 0), alchemyEffect("Space", 10, 0)], edges, { space: 2 });
  assert.equal(cancelled.final[0].intensity, 0);
  assert.equal(cancelled.final[0].spatial.alteration, 0);
});

test("staged applications allocate effective intensity once and preserve raw inputs", () => {
  const effects = [alchemyEffect("Heat", 6, 0), alchemyEffect("Water", 3, 1), alchemyEffect("Water", 3, 1)];
  const context = alchemyContext(["heat", "first", "second"], effects,
    [application("heat", "first", 1), application("heat", "second", 2)]);
  const neutral = resolveManifestationStates(context);
  const enhanced = resolveManifestationStates({ ...context, materialAffinities: { heat: 1.5, water: 2 } });
  assert.equal(enhanced.initial[0].input.intensity, neutral.initial[0].input.intensity);
  assert.deepEqual(enhanced.allocations.map(entry => entry.intensity), neutral.allocations.map(entry => entry.intensity * 1.5));
  const ward = resolveManifestationStates({ ...alchemyContext(["ward"], [alchemyEffect("Ward", 6, 0)]), materialAffinities: { ward: .5 } });
  assert.deepEqual([ward.final[0].originalIntensity, ward.final[0].defensivePower], [6, 3]);
});
