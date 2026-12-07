import type { combatProfile } from "./combat";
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

export function describeManifestation(context: PatternContext, combat: ReturnType<typeof combatProfile>): string | undefined {
  const [effect] = context.effects;
  if (context.effects.length !== 1 || context.links.length || effect.warnings.length) return undefined;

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
      if (effect.energy > 0) return "You create light.";
      if (effect.energy < 0) return "You suppress ambient light.";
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
