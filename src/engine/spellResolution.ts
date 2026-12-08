import { thresholdName, thresholds } from "./elementalLaws";
import { connectionStage } from "./inscription";
import type { PatternContext } from "./spellPatterns";
import { resolveManifestationStates, type ManifestationResolution } from "./manifestationState";

type WaterInteraction = { stage: number; source: string; target: string } & (
  | { kind: "thermal"; state: string; heat: number; delta: number; gallons: number; frozen: boolean }
  | { kind: "refract"; state: string; frozen: boolean }
  | { kind: "propel"; name: string; power: number; state: string; frozen: boolean }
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

export function resolveWaterInteractions(
  context: Pick<PatternContext, "effects" | "ids" | "links" | "apertureConservation"> & Partial<Pick<PatternContext, "angle">>,
  resolution: ManifestationResolution = resolveManifestationStates({ family: "radial", projection: 0, angle: 0, ...context }),
) {
  const interactions: WaterInteraction[] = [];
  const thermalEvents = new Map<string, WaterInteraction & { kind: "thermal" }>();
  for (const { before, after, allocation, kind } of resolution.applications) {
    if (before.effect.element !== "water") continue;
    const { source, target, stage } = allocation;
    const water = after.thermal?.water;
    const state = water?.label ?? "Ambient-temperature water";
    if (kind === "thermal") {
      const key = JSON.stringify([stage, before.ids]);
      const existing = thermalEvents.get(key);
      if (existing) existing.delta += allocation.intensity;
      else {
        const event = { kind: "thermal" as const, stage, source, target, state,
          heat: after.thermal?.cumulative ?? 0, delta: allocation.intensity, gallons: after.quantity ?? 0, frozen: water?.ice === 1 };
        thermalEvents.set(key, event);
        interactions.push(event);
      }
    } else if (kind === "refraction") {
      interactions.push({ kind: "refract", stage, source, target, state, frozen: after.optical?.frozen ?? false });
    } else if (kind === "kinetic") {
      interactions.push({ kind: "propel", stage, source, target, ...waterPropulsion(allocation.power), state, frozen: water?.ice === 1 });
    }
  }
  return interactions.sort((a, b) => a.stage - b.stage);
}
