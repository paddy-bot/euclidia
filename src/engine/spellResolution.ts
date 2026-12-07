import { waterNature } from "./elementalLaws";
import { connectionStage, orderedConnectionStages } from "./inscription";
import type { PatternContext } from "./spellPatterns";

type WaterInteraction = { stage: number; source: string; target: string } & (
  | { kind: "thermal"; state: string }
  | { kind: "refract"; state: string; frozen: boolean }
  | { kind: "propel"; name: string; power: number }
);

export function waterPropulsion(intensity: number) {
  return {
    name: intensity >= 8 ? "Pressurized Jet" : intensity >= 3 ? "Water Jet" : "Current",
    power: intensity >= 3 ? intensity : 0,
  };
}

export function resolveWaterInteractions({ effects, ids, links }: Pick<PatternContext, "effects" | "ids" | "links">) {
  const interactions: WaterInteraction[] = [];
  const effectsById = new Map(ids.map((id, index) => [id, effects[index]]));
  const stages = orderedConnectionStages(links);
  for (const [target, water] of effectsById) {
    if (water?.element !== "water" || water.warnings.length) continue;
    const incoming = links.filter(link => link.b.id === target);
    if (!incoming.length) continue;
    let heat = 0;
    for (const stage of stages) {
      const active = incoming.filter(link => connectionStage(link) === stage)
        .map(link => ({ link, source: effectsById.get(link.a.id) }))
        .filter(({ source }) => source && !source.warnings.length);
      const thermal = active.filter(({ link, source }) => link.kind === "application" && source?.element === "heat");
      if (water.energy > 0 && thermal.length) {
        heat += thermal.reduce((sum, { source }) => sum + (source?.energy ?? 0), 0);
        interactions.push({ kind: "thermal", stage, source: thermal[0].link.a.id, target, state: waterNature(heat / water.energy) });
      }
      // Read the shared thermal result for the stage. This also preserves legacy same-stage Color Spray.
      for (const { link, source } of active) {
        if (link.kind === "application" && source?.element === "light" && source.energy > 0 && water.energy > 0) {
          const ratio = heat / water.energy;
          interactions.push({ kind: "refract", stage, source: link.a.id, target, state: waterNature(ratio), frozen: ratio <= -5 });
        }
        if (source?.element === "force") {
          interactions.push({ kind: "propel", stage, source: link.a.id, target, ...waterPropulsion(source.intensity) });
        }
      }
    }
  }
  return interactions.sort((a, b) => a.stage - b.stage);
}
