import { connectionStage } from "./inscription";
import { resolvePrismaticWard, resolveRefractingCloak, resolveWaterInteractions } from "./spellResolution";
import { connectedGroups, interpret } from "./interpretation";
import { airVolumeLabel, fmt, matterMassLabel, matterProperties } from "./elementalLaws";
import { combatProfile } from "./combat";
import type { PatternContext } from "./spellPatterns";
import { creationConcentration, pooledManifestation, thermalManifestation } from "./spellGeometry";

const wardWords = {
  physical: { subject: "A magical barrier", incoming: "attacks" },
  mental: { subject: "A mental ward", incoming: "mental effects" },
};

export function describeMatterProjectiles({ ids, effects, links }: PatternContext): string | undefined {
  const groups = connectedGroups(ids, links);
  const masses = groups.flatMap(group => {
    if (group.length !== 2) return [];
    const members = group.map(id => ({ id, effect: effects[ids.indexOf(id)] }));
    const force = members.find(member => member.effect.element === "force");
    const matter = members.find(member => member.effect.element === "matter");
    if (!force || !matter || force.effect.warnings.length || matter.effect.warnings.length || matter.effect.energy <= 0 ||
        !links.some(link => link.a.id === force.id && link.b.id === matter.id)) return [];
    return [matterProperties(matter.effect).mass];
  });
  if (!masses.length || masses.length !== groups.length) return;
  if (masses.length === 1) return `You propel a ${fmt(masses[0])}-lb mass of solid matter.`;
  const count = ["zero", "one", "two", "three", "four", "five", "six", "seven"][masses.length] ?? String(masses.length);
  if (masses.every(mass => mass === masses[0])) {
    return `You propel ${count} independent ${fmt(masses[0])}-lb masses of solid matter.`;
  }
  const weights = new Intl.ListFormat("en-US").format([...masses].sort((a, b) => a - b).map(mass => `${fmt(mass)} lb`));
  return `You propel ${count} independent masses of solid matter weighing ${weights}.`;
}

export function describeWard(context: PatternContext, combat: ReturnType<typeof combatProfile>): string | undefined {
  const [effect] = context.effects;
  if (context.effects.length !== 1 || effect.element !== "ward" || effect.warnings.length) return undefined;
  const { subject, incoming } = combat.mental ? wardWords.mental : wardWords.physical;
  return `${subject} reduces the Power of ${incoming} it intercepts by the ward's Power, to a minimum of zero.`;
}

const interactionDescriptions: Readonly<Record<string, string>> = {
  "Thermal Darkness": "You suppress light while shifting the temperature of the darkened area.",
  "Radiant Flame": "You produce fire that radiates light.",
  "Radiant Heat": "Light spreads alongside a warming effect.",
  "Frigid Light": "You illuminate the area while drawing enough heat away to freeze it.",
  "Cool Light": "You illuminate the area while drawing heat away.",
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
  "Sandstorm": "Strong wind whips solid particles through the area, obscuring sight and scouring exposed targets.",
  "Violent Sandstorm": "Violent wind whips solid particles through the area, obscuring sight and scouring exposed targets.",
  "Refracted Light": "Light refracts as it passes through water.",
  "Illuminated Water": "Light illuminates the water.",
  "Darkened Water": "Light is suppressed in the water.",
  "Radiant Matter": "Solid material gives off intense light.",
  "Luminous Matter": "Solid material glows with light.",
  "Illuminated Matter": "Light falls on the solid material.",
  "Darkened Matter": "Light is suppressed around the solid material.",
  "Atmospheric Darkness": "You suppress light throughout the affected air.",
  "Dimmed Air": "You dim the light in the affected air.",
  "Radiant Air": "The affected air shines intensely.",
  "Luminous Air": "The affected air gives off light.",
  "Atmospheric Glow": "A faint glow spreads through the affected air.",
  "Magma": "Heat melts the solid material.",
  "Frozen Earth": "Cold freezes the solid material.",
  "Frigid Earth": "Cold leaves the solid material frigid.",
  "Freezing Wind": "You drive a freezing current of air.",
  "Frigid Wind": "You drive a frigid current of air.",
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

function describePair(context: PatternContext, combat: ReturnType<typeof combatProfile>): string | undefined {
  const [first, second] = context.effects;
  const elements = new Set([first.element, second.element]);
  const { results } = interpret(context.effects, context.ids, context.links);
  if (results.length !== 1) return undefined;
  const [{ name }] = results;

  if (name === "Mental Ward" && combat.mental) {
    return "A mental ward reduces the Power of mental effects it intercepts by the ward's Power, to a minimum of zero.";
  }
  if (elements.has("force")) {
    const target = first.element === "force" ? second : first;
    switch (target.element) {
      case "heat":
        if (target.intensity >= 5) return "You use magical force to propel fire.";
        if (target.intensity < 0) return "You direct a cooling effect with magical force.";
        return target.intensity > 0 ? "You direct heat with magical force." : undefined;
      case "water":
        return target.energy > 0 ? `You drive water forward as a ${name.toLowerCase()}.` : undefined;
      case "matter":
        return describeMatterProjectiles(context);
      case "air":
        return target.intensity > 0 ? `You drive air forward as a ${name.toLowerCase()}.` : undefined;
      case "light":
        return target.energy > 0 ? "You direct light with magical force." : undefined;
    }
  }
  if (elements.has("heat") && elements.has("water")) {
    if (name === "Superheated Steam") return "You heat water until it becomes superheated steam.";
    if (name === "Boiling Water") return "You bring water to a boil.";
    if (name === "Ice" || name === "Deep Freeze") return "You draw heat from water until it freezes.";
    if (name === "Cool Water" || name === "Chilled Water") return "You draw heat from water to cool it.";
    if (name === "Warm Water") return "You warm the water.";
  }
  return interactionDescriptions[name];
}

function coldWaterLight(context: PatternContext, water: ReturnType<typeof resolveWaterInteractions>) {
  if (context.effects.length !== 3 || context.links.length !== 2) return undefined;
  const cold = water.find(event => event.kind === "thermal");
  const light = water.find(event => event.kind === "refract");
  if (!cold || !light || cold.target !== light.target || cold.kind !== "thermal" || light.kind !== "refract") return undefined;
  if (!context.effects.some((effect, index) => context.ids[index] === cold.source && effect.energy < 0)) return undefined;
  return { state: cold.state, frozen: cold.state === "Ice" || cold.state === "Deep Freeze",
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
    { stage: cloak.cloakStage, connection: "Water \u2192 Ward", result: "The Ward shapes the refracting medium into a cloak that moves with the creature you touch." },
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
        const carried = event.state === "Ice" || event.state === "Deep Freeze" ? "ice"
          : event.state === "Superheated Steam" ? "superheated steam" : undefined;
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
    return [{ stage: interaction.stage, connection: (source?.energy ?? 0) < 0 ? "Cold \u2192 Water" : "Heat \u2192 Water",
      result: `The result is ${interaction.state.toLowerCase()}.` }];
  }
  if (interaction?.kind === "propel" && (target?.energy ?? 0) > 0) {
    return [{ stage: interaction.stage, connection: "Force \u2192 Water",
      result: interaction.power > 0 ? `Force drives the water forward as a ${interaction.name.toLowerCase()}.`
        : "Force drives a current. At Force intensity 3, it becomes a damaging water jet." }];
  }
  if (source?.element === "force" && target?.element === "heat") {
    const result = describePair(context, combat);
    if (result) return [{ stage: connectionStage(link), connection: target.intensity < 0 ? "Force \u2192 Cold" : "Force \u2192 Heat", result }];
  }
  const result = describePair(context, combat);
  return result && source && target ? [{ stage: connectionStage(link),
    connection: source.element + " \u2192 " + target.element, result }] : [];
}

export function describeManifestation(context: PatternContext, combat: ReturnType<typeof combatProfile>, water = resolveWaterInteractions(context)): string | undefined {
  const [effect] = context.effects;
  if (context.effects.some(item => item.warnings.length)) return undefined;
  if (resolveRefractingCloak(context, water)) {
    return (context.duration ?? 0) > 0
      ? "For the duration, a creature you touch becomes invisible as a refracting cloak bends light around it. The cloak moves with the creature."
      : "A refracting cloak briefly bends light around a creature you touch, concealing it from sight for an instant.";
  }
  if (resolvePrismaticWard(context, water)) {
    return "A shimmering barrier of prismatic light reduces the Power of attacks it intercepts by the ward's Power, to a minimum of zero.";
  }
  if (context.effects.length === 2 && context.links.length) {
    const jet = water.find(event => event.kind === "propel");
    if (jet?.kind === "propel" && context.effects.some(item => item.element === "water" && item.energy > 0)) {
      return `You drive water forward as a ${jet.name.toLowerCase()}.`;
    }
    return describePair(context, combat);
  }
  if (context.effects.length !== 1) {
    const projectiles = describeMatterProjectiles(context);
    if (projectiles) return projectiles;
    const sequence = describeColdWaterLight(context, water);
    if (sequence) return sequence;
    const stagedPropulsion = water.some(event => event.kind === "propel" &&
      water.some(thermal => thermal.kind === "thermal" && thermal.target === event.target));
    if (stagedPropulsion) {
      const stages = describeManifestationStages(context, combat, water);
      return stages.map(entry => entry.result).join(" ");
    }
    const { results } = interpret(context.effects, context.ids, context.links);
    const descriptions = results.flatMap(({ name }) => interactionDescriptions[name] ?? []);
    if (descriptions.length) return [...new Set(descriptions)].join(" ");
    const stages = describeManifestationStages(context, combat, water);
    return [...new Set(stages.map(entry => entry.result))].join(" ") || undefined;
  }
  if (context.links.length) return undefined;

  switch (effect.element) {
    case "heat":
      if (effect.intensity >= 5) return "You produce fire.";
      if (effect.intensity > 0) return "You warm the affected area.";
      if (effect.intensity < 0) return "You draw heat away, cooling the affected area.";
      return "No heat is added or removed.";
    case "water":
      return effect.energy < 0 ? "You draw moisture out of the affected target or area."
        : effect.energy > 0 ? "You conjure water." : "This inscription produces no water.";
    case "matter":
      return effect.energy > 0 ? "You conjure solid matter." : effect.energy < 0
        ? `${matterMassLabel(effect.energy)} of solid matter is destroyed.` : "This inscription produces no solid matter.";
    case "air":
      return effect.energy < 0 ? `You remove air from the affected space. ${airVolumeLabel(effect.energy)}.`
        : effect.energy > 0 ? "You conjure air in the affected space." : "The air remains unchanged.";
    case "light":
      if (effect.energy > 0) return context.projection + combat.movement === 0
        ? "You cause a target you touch to emit light." : "You create light.";
      if (effect.energy < 0) {
        const touch = context.projection + combat.movement === 0;
        const spreads = context.angle > 0;
        const lasting = (context.duration ?? 0) > 0;
        const origin = touch ? "an object or point you touch" : "a point within range";
        const effectText = spreads ? `magical darkness spreads from ${origin} and fills the area`
          : `magical darkness settles on ${origin}`;
        if (!lasting) return `For an instant, ${effectText}.`;
        const anchor = touch ? " If you touch an object, the darkness stays anchored to it and moves with it." : "";
        return `For the duration, ${effectText}.${anchor} Light of greater strength can dispel this darkness.`;
      }
      return "This inscription leaves the ambient light unchanged.";
    case "force":
      return effect.energy > 0 ? "You exert magical force to impart motion or apply pressure." : "This inscription exerts no force.";
    case "psychic":
      if (combat.type === "psychic") return "You exert a damaging influence on the mind.";
      return effect.intensity !== 0 ? "You exert magical influence on the mind." : "This inscription produces no mental influence.";
    case "vitality":
      if (effect.energy < 0) return "You sap vitality from a living target, causing plants to wilt or flesh to decay. The spell deals necrotic damage.";
      return combat.healing > 0 ? "You stimulate the target’s natural healing." : "This inscription provides no restorative Power.";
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

export function resolveManifestation(context: PatternContext) {
  const water = resolveWaterInteractions(context);
  const combat = combatProfile(context, undefined, water);
  const pooled = pooledManifestation(context.effects, context.ids, context.links);
  const describeEffect = (effect: PatternContext["effects"][number]) => {
    if (effect.element === "heat") {
      const { intensity, nature } = thermalManifestation(effect, context.angle, context.apertureConservation);
      return { ...effect, intensity, nature };
    }
    return creationConcentration(effect, context.angle, context.apertureConservation);
  };
  const projected = { ...context, effects: context.effects.map(describeEffect) };
  const refractingSigils = new Set(water.flatMap(event =>
    event.kind === "refract" && event.frozen ? [event.source] : []));
  const waterStates = new Map<string, string>();
  if (context.effects.every(effect => effect.element === "heat" || effect.element === "water")) {
    for (const event of water) {
      if (event.kind === "thermal") waterStates.set(event.target, event.state);
    }
  }
  return {
    combat,
    finalTargets: finalManifestationTargets(context),
    prismaticWard: resolvePrismaticWard(context, water),
    thermalTitle: [...new Set(waterStates.values())].join(" · "),
    invisibility: Boolean(resolveRefractingCloak(context, water)),
    refractingSigils,
    propelledWater: new Set(water.flatMap(event => event.kind === "propel" ? [event.target] : [])),
    description: pooled
      ? describeManifestation({ ...context, effects: [describeEffect(pooled)], ids: [context.ids[0]], links: [] }, combat, [])
      : describeManifestation(projected, combat, water),
    stages: describeManifestationStages(projected, combat, water),
  };
}
