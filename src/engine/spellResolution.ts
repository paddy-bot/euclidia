import { iceRatio, thresholdName, thresholds, waterNature } from "./elementalLaws";
import { connectionStage, orderedConnectionStages } from "./inscription";
import type { PatternContext } from "./spellPatterns";

type WaterInteraction = { stage: number; source: string; target: string } & (
  | { kind: "thermal"; state: string; heat: number; delta: number; gallons: number }
  | { kind: "refract"; state: string; frozen: boolean }
  | { kind: "propel"; name: string; power: number; state: string }
);

export function waterPropulsion(intensity: number) {
  return {
    name: thresholdName(intensity, thresholds.waterPropulsion),
    power: intensity >= thresholds.waterPropulsion[1][1]! ? intensity : 0,
  };
}

export function resolveRefractingCloak(context: PatternContext, water = resolveWaterInteractions(context)) {
  if (context.family !== "radial" || context.angle !== 0 || context.projection !== 0 ||
      context.effects.length !== 4 || context.links.length !== 3 ||
      context.effects.some(effect => effect.warnings.length)) return undefined;

  const effectFor = (id: string) => context.effects[context.ids.indexOf(id)];
  const cold = water.find(event => event.kind === "thermal" && (effectFor(event.source)?.energy ?? 0) < 0);
  if (!cold || cold.kind !== "thermal") return undefined;
  const light = water.find(event => event.kind === "refract" && event.target === cold.target && event.stage > cold.stage);
  if (!light) return undefined;
  const cloak = context.links.find(link => {
    const ward = effectFor(link.b.id);
    return link.kind === "application" && link.a.id === light.target && ward?.element === "ward" &&
      ward.energy > 0 && connectionStage(link) > light.stage;
  });
  if (cloak) return { state: cold.state, coldStage: cold.stage, lightStage: light.stage, cloakStage: connectionStage(cloak) };
}

export function resolvePrismaticWard(context: PatternContext, water = resolveWaterInteractions(context)) {
  if (context.angle === 0) return undefined;
  return context.links.find(link => {
    const ward = context.effects[context.ids.indexOf(link.b.id)];
    return link.kind === "application" && ward?.element === "ward" && ward.energy > 0 &&
      !ward.warnings.length && water.some(event => event.kind === "refract" && event.frozen &&
        event.target === link.a.id && event.stage < connectionStage(link));
  })?.b.id;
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
        .filter(({ source }) => source && source.energy !== 0 && !source.warnings.length);
      const thermal = active.filter(({ link, source }) => link.kind === "application" && source?.element === "heat");
      if (water.energy > 0 && thermal.length) {
        const delta = thermal.reduce((sum, { source }) => sum + (source?.energy ?? 0), 0);
        heat += delta;
        interactions.push({
          kind: "thermal", stage, source: thermal[0].link.a.id, target,
          state: waterNature(heat / water.energy), heat, delta, gallons: water.energy,
        });
      }
      // Read the shared thermal result for the stage. This also preserves legacy same-stage Color Spray.
      for (const { link, source } of active) {
        if (link.kind === "application" && source?.element === "light" && source.energy > 0 && water.energy > 0) {
          const ratio = heat / water.energy;
          interactions.push({ kind: "refract", stage, source: link.a.id, target, state: waterNature(ratio), frozen: ratio <= iceRatio });
        }
        if (source?.element === "force" && water.energy > 0) {
          interactions.push({
            kind: "propel", stage, source: link.a.id, target,
            ...waterPropulsion(source.intensity), state: waterNature(heat / water.energy),
          });
        }
      }
    }
  }
  return interactions.sort((a, b) => a.stage - b.stage);
}
