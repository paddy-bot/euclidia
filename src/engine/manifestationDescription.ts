import { connectionStage } from "./inscription";
import { resolveWaterInteractions } from "./spellResolution";
import { interpret } from "./interpretation";
import { combatProfile } from "./combat";
import type { PatternContext } from "./spellPatterns";

const wardWords = {
  physical: { subject: "A magical barrier", incoming: "attacks" },
  mental: { subject: "A mental ward", incoming: "mental effects" },
};

export function describeWard(context: PatternContext, combat: ReturnType<typeof combatProfile>): string | undefined {
  const [effect] = context.effects;
  if (context.effects.length !== 1 || effect.element !== "ward" || effect.warnings.length) return undefined;
  const { subject, incoming } = combat.mental ? wardWords.mental : wardWords.physical;
  return `${subject} reduces the Power of ${incoming} it intercepts by the ward's Power, to a minimum of zero.`;
}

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
        return target.energy > 0 ? "You propel solid matter with magical force." : undefined;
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
  return undefined;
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
  const sequence = coldWaterLight(context, water);
  if (sequence) {
    const { state, coldStage, lightStage } = sequence;
    const medium = lightStage < coldStage ? "the water" : `the ${sequence.frozen ? "ice" : state.toLowerCase()}`;
    return [
      { stage: coldStage, connection: "Cold \u2192 Water", result: `The result is ${state.toLowerCase()}.` },
      { stage: lightStage, connection: "Light \u2192 Water", result: `Light refracts through ${medium}.` },
    ].sort((a, b) => a.stage - b.stage);
  }

  if (context.effects.length !== 2 || context.links.length !== 1) return [];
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
  return [];
}

export function describeManifestation(context: PatternContext, combat: ReturnType<typeof combatProfile>, water = resolveWaterInteractions(context)): string | undefined {
  const [effect] = context.effects;
  if (context.effects.some(item => item.warnings.length)) return undefined;
  if (context.effects.length === 2 && context.links.length) {
    const jet = water.find(event => event.kind === "propel");
    if (jet?.kind === "propel" && context.effects.some(item => item.element === "water" && item.energy > 0)) {
      return `You drive water forward as a ${jet.name.toLowerCase()}.`;
    }
    return describePair(context, combat);
  }
  if (context.effects.length !== 1) return describeColdWaterLight(context, water);
  if (context.links.length) return undefined;

  switch (effect.element) {
    case "heat":
      if (effect.intensity >= 5) return "You produce fire.";
      if (effect.intensity > 0) return "You warm the affected area.";
      if (effect.intensity < 0) return "You draw heat away, cooling the affected area.";
      return "You create a comfortable thermal effect.";
    case "water":
      return effect.energy > 0 ? "You conjure water." : "This inscription produces no water.";
    case "matter":
      return "You conjure solid matter.";
    case "air":
      return effect.intensity > 0 ? "You generate a flow of air." : "This inscription produces no wind.";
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
      return "You exert magical force to impart motion or apply pressure.";
    case "psychic":
      return effect.intensity > 0 ? "You exert magical influence on the mind." : "This inscription produces no mental influence.";
    case "ward":
      return describeWard(context, combat);
    default:
      return undefined;
  }
}

export function resolveManifestation(context: PatternContext) {
  const water = resolveWaterInteractions(context);
  const combat = combatProfile(context, undefined, water);
  const refractingSigils = new Set(water.flatMap(event =>
    event.kind === "refract" && event.frozen ? [event.source] : []));
  return {
    combat,
    refractingSigils,
    propelledWater: new Set(water.flatMap(event => event.kind === "propel" ? [event.target] : [])),
    description: describeManifestation(context, combat, water),
    stages: describeManifestationStages(context, combat, water),
  };
}
