import { describeManifestationGroup, describeWardForm, groupManifestationRows, manifestationRows } from "./manifestationPresentation";
import { connectionStage } from "./inscription";
import { resolvePrismaticWard, resolveRefractingCloak, resolveWaterInteractions } from "./spellResolution";
import { interpret } from "./interpretation";
import { airVolumeLabel, elementalConstant, fmt, manifestationInterpretation, matterMassLabel, spatialInfluence } from "./elementalLaws";
import { combatProfile } from "./combat";
import type { PatternContext } from "./spellPatterns";
import { apertureManifestation, effectCoverage } from "./spellGeometry";
import { resolveManifestationStates } from "./manifestationState";
import type { ElementEffect } from "./interpretation";
import { wardBoundary } from "./wardBoundary";
import { describeSpatialInfluence } from "./spatialInfluence";

function describePropelledMatter(context: PatternContext, resolution = resolveManifestationStates(context),
  combat = combatProfile(context, undefined, undefined, resolution)) {
  const rows = manifestationRows(resolution, combat, resolution.remaining, context.duration ?? 0);
  if (!rows.length || !rows.every(row => row.state.effect.element === "matter" && row.movement && (row.state.quantity ?? 0) > 0)) {
    return undefined;
  }
  return groupManifestationRows(rows).map(describeManifestationGroup).join(" ");
}

export function describeWard(context: PatternContext, combat: ReturnType<typeof combatProfile>): string | undefined {
  const [effect] = context.effects;
  if (context.effects.length !== 1 || effect.element !== "ward" || effect.warnings.length) return undefined;
  if (combat.defense <= 0) return "This inscription provides no protection.";
  const spread = effect.spread ?? 0;
  const mode = context.apertureConservation ?? "area";
  return describeWardForm(spread, !!wardBoundary(spread, context.angle, mode)?.enclosedHexes, mode === "radius");
}

const interactionDescriptions: Readonly<Record<string, string>> = {
  "Thermal Darkness": "Suppresses light and alters the temperature of the affected region.",
  "Radiant Flame": "Produces fire that radiates light.",
  "Radiant Heat": "Light spreads alongside a warming effect.",
  "Frigid Light": "Light accompanies a freezing thermal effect.",
  "Cool Light": "Produces light and draws heat away.",
  "Damp Earth": "Water dampens the solid material.",
  "Damp Material": "Water dampens the solid material.",
  "Saturated Earth": "Water saturates the solid material.",
  "Mud": "Water and solid material mix into mud.",
  "Slurry": "Water suspends solid material in a flowing slurry.",
  "Muddy Water": "Fine material clouds the water.",
  "Humidity": "Water spreads through the air as humidity.",
  "Mist": "Water hangs in the air as a light mist.",
  "Fog": "Suspended droplets form a bank of fog.",
  "Dense Fog": "Suspended droplets thicken into a bank of fog that obscures sight through the affected area.",
  "Driving Rain": "Wind carries water as driving rain.",
  "Spray": "Air carries the water as a spray of droplets.",
  "Scattered Light": "Airborne droplets scatter light through the area.",
  "Airborne Dust": "Air lifts particles of solid material.",
  "Dust Cloud": "Air carries solid particles in a cloud of dust.",
  "Dense Dust Cloud": "Air holds a dense cloud of solid particles.",
  "Sandstorm": "Strong wind whips solid particles through the area, forming a moving cloud of particles.",
  "Violent Sandstorm": "Violent wind whips solid particles through the area, forming a moving cloud of particles.",
  "Refracted Light": "Light refracts as it passes through water.",
  "Illuminated Water": "Light illuminates the water.",
  "Darkened Water": "Light is suppressed in the water.",
  "Radiant Matter": "Solid material gives off intense light.",
  "Luminous Matter": "Solid material glows with light.",
  "Illuminated Matter": "Light falls on the solid material.",
  "Darkened Matter": "Light is suppressed around the solid material.",
  "Atmospheric Darkness": "Suppresses light throughout the affected air.",
  "Dimmed Air": "Dims light in the affected air.",
  "Radiant Air": "The affected air shines intensely.",
  "Luminous Air": "The affected air gives off light.",
  "Atmospheric Glow": "A faint glow spreads through the affected air.",
  "Magma": "Heat melts the solid material.",
  "Frozen Earth": "Cold freezes the solid material.",
  "Frigid Earth": "Cold leaves the solid material frigid.",
  "Freezing Wind": "Produces a freezing air current.",
  "Frigid Wind": "Produces a frigid air current.",
  "Firestorm": "Intense heat travels with the wind.",
  "Visual Illusion": "Light and Psychic magic create a visible illusion.",
  "Auditory Illusion": "Air and Psychic magic create the impression of sound.",
  "Tactile Illusion": "Matter and Psychic magic create the sensation of touching a solid surface.",
  "Illusory Immersion": "Psychic magic creates the sensation of being immersed in water.",
  "Illusory Moisture": "Psychic magic creates the sensation of dampness.",
  "Illusory Pain": "Psychic magic makes the target experience thermal pain.",
  "Illusory Cold": "Psychic magic creates the sensation of cold.",
  "Illusory Warmth": "Psychic magic creates the sensation of warmth.",
  "Thermal Illusion": "Psychic magic creates an impression of temperature.",
  "Thermal Ward": "A barrier incorporates the thermal effect.",
  "Water Ward": "A barrier incorporates the water effect.",
  "Reinforced Barrier": "A barrier incorporates solid material.",
  "Wind Ward": "A barrier incorporates moving air.",
  "Optical Ward": "A barrier incorporates the light effect.",
  "Vegetation": "Solid material, water, and light combine to produce vegetation.",
  "Pressurized Steam": "Force drives superheated steam through the affected area."
};

const thermalWording: Record<string, { effect: string; payload: string }> = {
  Comfortable: { effect: "the temperature stays unchanged", payload: "" },
  Warm: { effect: "a gentle warmth settles", payload: "gentle warmth" },
  Hot: { effect: "strong heat builds", payload: "strong heat" },
  Fire: { effect: "magical fire flares", payload: "fire" },
  "Intense Fire": { effect: "intense flames surge", payload: "intense flames" },
  Cool: { effect: "a gentle chill draws heat away", payload: "a gentle chill" },
  Chilled: { effect: "sharp cold draws heat away", payload: "sharp cold" },
  Freezing: { effect: "freezing cold draws heat away", payload: "freezing cold" },
  Frigid: { effect: "frigid cold draws heat away", payload: "frigid cold" },
};

function thermalScope(effect: ElementEffect, context: PatternContext, combat: ReturnType<typeof combatProfile>, touch = false) {
  const count = effectCoverage(effect, context.angle, context.apertureConservation).cells.length;
  const distance = context.projection + combat.movement;
  if (count > 0) {
    const area = count === 1 ? "one hex" : `${count} hexes`;
    if (context.angle > 0 && context.angle < 360) {
      return `across ${area} extending outward from ${distance > 0 ? `a point ${fmt(distance)} ft away` : "you"}`;
    }
    return distance > 0 ? `across ${area} centered ${fmt(distance)} ft from you`
      : `across ${area} centered on your position`;
  }
  if (distance > 0) return `at a point ${fmt(distance)} ft from you`;
  return touch ? "at the point you touch" : "at your position";
}

function describeThermal(effect: ElementEffect, context: PatternContext, combat: ReturnType<typeof combatProfile>, propelled = false) {
  const wording = thermalWording[effect.nature];
  if (!wording) return undefined;
  const duration = (context.duration ?? 0) > 0 ? "For the duration" : "For an instant";
  const action = propelled && wording.payload ? `Force directs ${wording.payload}` : wording.effect;
  return `${duration}, ${action} ${thermalScope(effect, context, combat)} (intensity ${fmt(effect.intensity)}).`;
}

const waterTransformationWording: Record<string, string> = {
  "Superheated Steam": "water becomes superheated steam",
  "Boiling Water": "water comes to a boil",
  "Warm Water": "water warms",
  "Cool Water": "water cools",
  "Chilled Water": "water becomes chilled",
  Ice: "water freezes into ice",
  "Deep Freeze": "water enters a deep freeze",
  "Water reaches freezing point": "water reaches its freezing point",
  "Partially frozen water": "some of the water freezes",
  "Completely frozen water": "water freezes into ice",
  "Extremely cold ice": "water freezes into extremely cold ice",
  "Water reaches boiling point": "water reaches its boiling point",
  "Partially vaporized water": "some of the water turns to steam",
  "Completely vaporized water": "water turns to steam",
  "Superheated steam": "water becomes superheated steam",
};

function describePair(context: PatternContext, combat: ReturnType<typeof combatProfile>, water: ReturnType<typeof resolveWaterInteractions> = []) {
  const effects = context.effects.map(effect => apertureManifestation(effect, context.angle, context.apertureConservation));
  const [first, second] = effects;
  const elements = new Set([first.element, second.element]);
  if (elements.has("heat") && elements.has("water")) {
    const transformed = water.find(event => event.kind === "thermal");
    const action = transformed && waterTransformationWording[transformed.state];
    const target = effects.find(effect => effect.element === "water");
    if (action && target) {
      const duration = (context.duration ?? 0) > 0 ? "For the duration" : "For an instant";
      return `${duration}, ${action} ${thermalScope(target, context, combat, true)}.`;
    }
  }
  const { results } = interpret(effects, context.ids, context.links, water);
  if (results.length !== 1) return undefined;
  const [{ name }] = results;

  if (elements.has("force")) {
    const target = first.element === "force" ? second : first;
    switch (target.element) {
      case "heat":
        return describeThermal(target, context, combat, true);
      case "water":
        return target.energy > 0 ? `Force projects water as a ${name.toLowerCase()}.` : undefined;
      case "matter":
        return describePropelledMatter(context);
      case "air":
        return target.energy > 0 ? "Force directs the created airflow." : undefined;
      case "light":
        return target.energy > 0 ? "Force directs the light." : undefined;
    }
  }
  if (elements.has("heat") && elements.has("water")) {
    if (name === "Superheated Steam") return "Water reaches the superheated steam state.";
    if (name === "Boiling Water") return "Water reaches its boiling point.";
    if (name === "Ice" || name === "Deep Freeze") return "Water freezes.";
    if (name === "Cool Water" || name === "Chilled Water") return "Water cools.";
    if (name === "Warm Water") return "Water temperature rises.";
  }
  return interactionDescriptions[name];
}

function coldWaterLight(context: PatternContext, water: ReturnType<typeof resolveWaterInteractions>) {
  if (context.effects.length !== 3 || context.links.length !== 2) return undefined;
  const cold = water.find(event => event.kind === "thermal");
  const light = water.find(event => event.kind === "refract");
  if (!cold || !light || cold.target !== light.target || cold.kind !== "thermal" || light.kind !== "refract") return undefined;
  if (!context.effects.some((effect, index) => context.ids[index] === cold.source && effect.energy < 0)) return undefined;
  return { state: cold.state, frozen: cold.frozen,
    coldStage: cold.stage, lightStage: light.stage };
}

function describeColdWaterLight(context: PatternContext, water: ReturnType<typeof resolveWaterInteractions>): string | undefined {
  const sequence = coldWaterLight(context, water);
  if (!sequence || sequence.coldStage === sequence.lightStage) return undefined;
  const { frozen, coldStage, lightStage } = sequence;
  if (lightStage < coldStage) {
    return `You refract light through the water, then ${frozen ? "freeze" : "cool"} it.`;
  }
  return frozen ? "You freeze the water, then refract light through the ice."
    : "You cool the water, then refract light through it.";
}

export function describeManifestationStages(context: PatternContext, combat: ReturnType<typeof combatProfile>, water = resolveWaterInteractions(context)) {
  if (context.effects.some(effect => effect.warnings.length)) return [];
  const cloak = resolveRefractingCloak(context, water);
  if (cloak) return [
    { stage: cloak.coldStage, connection: "Cold \u2192 Water", result: `The result is ${cloak.state.toLowerCase()}.` },
    { stage: cloak.lightStage, connection: "Light \u2192 Water", result: "Light refracts through the cooled medium." },
    { stage: cloak.cloakStage, connection: "Water \u2192 Ward", result: "The Ward maintains the refracting medium within its resolved coverage." },
  ];
  const sequence = coldWaterLight(context, water);
  if (sequence) {
    const { state, coldStage, lightStage } = sequence;
    const medium = lightStage < coldStage ? "the water" : `the ${sequence.frozen ? "ice" : state.toLowerCase()}`;
    return [
      { stage: coldStage, connection: "Cold \u2192 Water", result: `The result is ${state.toLowerCase()}.` },
      { stage: lightStage, connection: "Light \u2192 Water", result: `Light refracts through ${medium}.` },
    ].sort((a, b) => a.stage - b.stage);
  }

  if (context.effects.length !== 2 || context.links.length !== 1) {
    const thermalStages = water.flatMap(event => {
      if (event.kind === "thermal") {
        const thermalLabel = event.delta === 0 ? "Balanced Heat and Cold" : event.delta < 0 ? "Cold" : "Heat";
        return [{ stage: event.stage, connection: thermalLabel + " \u2192 Water",
          result: "The result is " + event.state.toLowerCase() + "." }];
      }
      if (event.kind === "refract") {
        return [{ stage: event.stage, connection: "Light \u2192 Water",
          result: event.frozen ? "Light refracts through the ice." : "Light refracts through the water." }];
      }
      if (event.kind === "propel") {
        const carried = event.frozen ? "ice"
          : event.state === "Superheated steam" ? "superheated steam" : undefined;
        return [{ stage: event.stage, connection: "Force \u2192 Water",
          result: carried ? `Force drives ${carried} forward.` : `Force drives the water forward as a ${event.name.toLowerCase()}.` }];
      }
      return [];
    });
    const otherStages = context.links.flatMap(link => {
      if (link.kind !== "application" || water.some(event =>
        event.source === link.a.id && event.target === link.b.id && event.stage === connectionStage(link))) return [];
      const effects = [link.a.id, link.b.id].map(id => context.effects[context.ids.indexOf(id)]);
      if (effects.some(effect => !effect)) return [];
      const [source, target] = effects;
      if (target.element === "water" && source.element === "heat") return [];
      const pair = { ...context, ids: [link.a.id, link.b.id], effects, links: [link] };
      const result = describePair(pair, combatProfile(pair));
      return result ? [{ stage: connectionStage(link),
        connection: source.element + " \u2192 " + target.element, result }] : [];
    });
    return [...thermalStages, ...otherStages].sort((a, b) => a.stage - b.stage);
  }
  const [link] = context.links;
  if (link.kind !== "application") return [];
  const source = context.effects[context.ids.indexOf(link.a.id)];
  const target = context.effects[context.ids.indexOf(link.b.id)];
  const [interaction] = water;
  if (interaction?.kind === "thermal") {
    return [{ stage: interaction.stage, connection: (source?.energy ?? 0) < 0 ? "Entropy (cooling) \u2192 Water" : "Entropy (warming) \u2192 Water",
      result: `The result is ${interaction.state.toLowerCase()}.` }];
  }
  if (interaction?.kind === "propel" && (target?.energy ?? 0) > 0) {
    return [{ stage: interaction.stage, connection: "Force \u2192 Water",
      result: interaction.power > 0 ? `Force drives the water forward as a ${interaction.name.toLowerCase()}.`
        : "Force drives a current. At Force intensity 3, it becomes a damaging water jet." }];
  }
  if (source?.element === "force" && target?.element === "heat") {
    const result = describePair(context, combat);
    if (result) return [{ stage: connectionStage(link), connection: target.intensity < 0 ? "Force \u2192 cooling Entropy" : "Force \u2192 warming Entropy", result }];
  }
  const result = describePair(context, combat);
  return result && source && target ? [{ stage: connectionStage(link),
    connection: source.element + " \u2192 " + target.element, result }] : [];
}

export function describeManifestation(context: PatternContext, combat: ReturnType<typeof combatProfile>, water = resolveWaterInteractions(context)): string | undefined {
  const effects = context.effects.map(effect => apertureManifestation(effect, context.angle, context.apertureConservation));
  const [effect] = effects;
  if (context.effects.some(item => item.warnings.length)) return undefined;
  if (resolveRefractingCloak(context, water)) {
    return (context.duration ?? 0) > 0
      ? "A refracting cloak bends light within the Ward’s resolved coverage for the duration."
      : "A refracting cloak bends light within the Ward’s resolved coverage for an instant.";
  }
  if (resolvePrismaticWard(context, water)) {
    return "A shimmering barrier of prismatic light reduces the Power of attacks it intercepts by the ward's Power, to a minimum of zero.";
  }
  if (context.effects.length === 2 && context.links.length) {
    const jet = water.find(event => event.kind === "propel");
    if (jet?.kind === "propel" && context.effects.some(item => item.element === "water" && item.energy > 0)) {
      return `Force projects water as a ${jet.name.toLowerCase()}.`;
    }
    return describePair(context, combat, water);
  }
  if (context.effects.length !== 1) {
    const projectiles = describePropelledMatter(context);
    if (projectiles) return projectiles;
    const sequence = describeColdWaterLight(context, water);
    if (sequence) return sequence;
    const stagedPropulsion = water.some(event => event.kind === "propel" &&
      water.some(thermal => thermal.kind === "thermal" && thermal.target === event.target));
    if (stagedPropulsion) {
      const stages = describeManifestationStages(context, combat, water);
      return stages.map(entry => entry.result).join(" ");
    }
    const { results } = interpret(effects, context.ids, context.links, water);
    const descriptions = results.flatMap(({ name }) => interactionDescriptions[name] ?? []);
    if (descriptions.length) return [...new Set(descriptions)].join(" ");
    const stages = describeManifestationStages(context, combat, water);
    return [...new Set(stages.map(entry => entry.result))].join(" ") || undefined;
  }
  if (context.links.length) return undefined;
  if (manifestationInterpretation(effect.element, effect.sigilEnergy ?? effect.energy) === "undefined") {
    return "This signed result has no established elemental interpretation.";
  }

  switch (effect.element) {
    case "heat":
      return describeThermal(effect, context, combat);
    case "water":
      return effect.energy < 0 ? `Removes up to ${fmt(-effect.energy)} ${effect.energy === -1 ? "gallon" : "gallons"} of water.`
        : effect.energy > 0 ? "Creates water." : "This inscription produces no water.";
    case "matter":
      return effect.energy > 0 ? effect.material ? `Creates ${fmt(effect.energy)} lb of ${effect.material.toLowerCase()}.` : "Creates solid matter." : effect.energy < 0
        ? `${matterMassLabel(effect.energy)} of solid matter is destroyed.` : "This inscription produces no solid matter.";
    case "air":
      return effect.energy < 0 ? `${airVolumeLabel(effect.energy)}.`
        : effect.energy > 0 ? "Creates air." : "The air remains unchanged.";
    case "light":
      if (effect.energy > 0) return "Produces light.";
      if (effect.energy < 0) return context.angle > 0
        ? "Suppresses ambient light across the affected area." : "Suppresses light at the resolved point.";
      return "This inscription leaves the ambient light unchanged.";
    case "force":
      return effect.energy > 0 ? "Exerts directed Force." : "This inscription exerts no force.";
    case "psychic":
      return effect.intensity !== 0 ? "Produces Psychic influence." : "This inscription produces no mental influence.";
    case "vitality":
      return `${apertureManifestation(effect, context.angle, context.apertureConservation).nature}.`;
    case "space": {
      const adjusted = apertureManifestation(effect, context.angle, context.apertureConservation);
      const spatial = spatialInfluence(adjusted.intensity, adjusted.outputConstant ?? elementalConstant("space", adjusted.balance), adjusted.balance?.["space.growth"]);
      return describeSpatialInfluence(spatial.alteration, context.duration, context.temporalMode);
    }
    case "time":
      return `${apertureManifestation(effect, context.angle, context.apertureConservation).nature}.`;
    case "ward":
      return combat.defense > 0 ? describeWard(context, combat) : "This inscription provides no protection.";
    default:
      return undefined;
  }
}

export function finalManifestationTargets(context: PatternContext) {
  const validIds = new Set(context.ids.filter((_, index) => {
    const effect = context.effects[index];
    return effect?.element && !effect.warnings.length;
  }));
  const links = context.links.filter(link =>
    link.kind === "application" && validIds.has(link.a.id) && validIds.has(link.b.id));
  const finalStage = Math.max(0, ...links.map(connectionStage));
  return [...new Set(links.filter(link => connectionStage(link) === finalStage).map(link => link.b.id))];
}

export function resolveManifestation<T extends ElementEffect>(context: Omit<PatternContext, "effects"> & { effects: T[] }) {
  const resolution = resolveManifestationStates(context);
  const safeContext = { ...context, links: resolution.edges };
  const water = resolveWaterInteractions(safeContext, resolution);
  const combat = combatProfile(safeContext, undefined, water, resolution);
  const pooled = resolution.final.length === 1 && resolution.final[0].ids.length > 1 ? resolution.final[0].input : undefined;
  const refractingSigils = new Set(water.flatMap(event =>
    event.kind === "refract" && event.frozen ? [event.source] : []));
  const waterStates = new Map<string, string>();
  if (context.effects.every(effect => effect.element === "heat" || effect.element === "water")) {
    for (const event of water) {
      if (event.kind === "thermal") waterStates.set(event.target, event.state);
    }
  }
  return {
    combat, pooled, resolution, water,
    interpretation: interpret(resolution.initial.map(state => state.effect), context.ids, resolution.edges, water),
    finalTargets: finalManifestationTargets(safeContext),
    prismaticWard: resolvePrismaticWard(safeContext, water),
    thermalTitle: [...new Set(waterStates.values())].join(" · "),
    invisibility: Boolean(resolveRefractingCloak(safeContext, water)),
    refractingSigils,
    propelledWater: new Set(water.flatMap(event => event.kind === "propel" ? [event.target] : [])),
    description: resolution.remaining.some(state => state.spatial) ? resolution.remaining.map(state => state.spatial
      ? describeSpatialInfluence(state.spatial.alteration, context.duration, context.temporalMode)
      : `${state.effect.nature}.`).join(" ") : describePropelledMatter(safeContext, resolution, combat) ?? (pooled
      ? describeManifestation({ ...context, effects: [pooled], ids: [context.ids[0]], links: [] }, combat, [])
      : describeManifestation(safeContext, combat, water)),
    stages: describeManifestationStages(safeContext, combat, water),
  };
}
