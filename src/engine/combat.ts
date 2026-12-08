import { resolveRefractingCloak, resolveWaterInteractions, waterPropulsion } from "./spellResolution";
import { prismatic, type PatternContext } from "./spellPatterns";
import { DIRECT_DAMAGE_THRESHOLD, movementDistance } from "./elementalLaws";
import { resolveManifestationStates, type ManifestationResolution, type ResolvedManifestation } from "./manifestationState";

export function resolveClash(attack: number, defense: number) {
  const net = Math.max(0, attack) - Math.max(0, defense);
  return { net, remainingAttack: Math.max(0, net), remainingDefense: Math.max(0, -net), perfect: attack > 0 && net === 0 };
}

export const materialImpact = (allocatedForceIntensity: number) => Math.abs(allocatedForceIntensity);

export type ManifestationDamage = { ids: string[]; power: number; type: string };

export function combatProfile(context: PatternContext, _name?: string, water?: ReturnType<typeof resolveWaterInteractions>,
  resolution: ManifestationResolution = resolveManifestationStates(context)) {
  const empty = { power: 0, type: "", condition: "", defense: 0, wardPower: 0, wardIntensity: 0,
    wardDirections: 0, healing: 0, mental: false, movement: 0, manifestationDamage: [] as ManifestationDamage[] };
  if (context.effects.some(effect => effect.warnings.length)) return empty;
  const safeContext = { ...context, links: resolution.edges };
  const waterEvents = water ?? resolveWaterInteractions(safeContext, resolution);
  if (resolveRefractingCloak(safeContext, waterEvents)) return { ...empty, condition: "Invisible" };

  const wards = resolution.final.filter(state => state.effect.element === "ward" && state.effect.energy > 0);
  const wardPower = wards.reduce((sum, state) => sum + state.input.intensity * state.materialAffinity, 0);
  const defense = wards.reduce((sum, state) => sum + (state.defensivePower ?? 0), 0);
  const wardIntensity = defense;
  const wardDirections = Math.max(0, ...wards.map(state =>
    state.boundary?.sides ?? (state.boundary?.enclosedHexes ? 6 : 0)));
  const healing = resolution.final.reduce((sum, state) => sum + (state.restorativePower ?? 0), 0);
  const stateFor = new Map(resolution.final.flatMap(state => state.ids.map(id => [id, state] as const)));
  const paired = (first: string, second: string) => resolution.edges.some(edge =>
    edge.a.id === first && edge.b.id === second || edge.b.id === first && edge.a.id === second);
  const mental = wards.some(ward => ward.spread < 0);
  const ward = { defense, wardPower, wardIntensity, wardDirections };
  if (prismatic(safeContext, waterEvents)) {
    const light = resolution.final.filter(state => state.effect.element === "light")
      .reduce((sum, state) => sum + Math.max(0, state.effect.intensity), 0);
    return { ...empty, ...ward, mental, condition: light >= 1 ? "Blinded while exposed" : "Harmless spectral illumination" };
  }
  const conditions = new Set<string>();
  const damage = new Map<string, number>();
  const byManifestation = new Map<ResolvedManifestation, Map<string, number>>();
  const add = (recipient: ResolvedManifestation, type: string, rawPower: number, application = false) => {
    const final = stateFor.get(recipient.ids[0]) ?? recipient;
    const power = rawPower * (application && final.effect.element !== "ward" ? final.coverage.concentration : 1);
    if (power <= 0) return;
    damage.set(type, (damage.get(type) ?? 0) + power);
    const entries = byManifestation.get(final) ?? new Map<string, number>();
    entries.set(type, (entries.get(type) ?? 0) + power);
    byManifestation.set(final, entries);
  };
  const used = new Set(resolution.applications.filter(event => event.allocation.spent).flatMap(event => event.source.ids));
  for (const state of resolution.final) {
    const effect = state.effect;
    if (effect.element === "heat" && !state.ids.some(id => used.has(id))) {
      const linkedIllusion = resolution.edges.some(edge => {
        const target = stateFor.get(edge.b.id);
        return state.ids.includes(edge.a.id) && target?.interpretationStatus === "resolved" &&
          ["light", "force"].includes(target.effect.element);
      });
      if (!linkedIllusion && state.damageType) add(state, state.damageType, state.power ?? 0);
    }
    if (effect.element === "vitality" && state.damageType) add(state, state.damageType, state.power ?? 0);
    if (effect.element === "matter" && effect.energy > 0 && resolution.final.some(other =>
      other.effect.element === "water" && other.effect.energy > 0 &&
      other.ids.some(peer => state.ids.some(id => paired(id, peer))))) conditions.add("Potential difficult terrain");
  }
  for (const event of resolution.applications) {
    const target = event.before.effect;
    const power = event.allocation.power;
    if (event.kind === "kinetic") {
      if (target.element === "water") add(event.before, "bludgeoning", waterPropulsion(power).power, true);
      if (target.element === "matter") add(event.before, "bludgeoning", materialImpact(event.allocation.intensity), true);
      if (target.element === "air" && power >= 3) add(event.before, "thunder", power, true);
      if (target.element === "light" && power >= 4) add(event.before, "radiant", Math.min(power, event.before.input.intensity * event.before.materialAffinity), true);
    }
    if (event.kind === "thermal" && Math.abs(event.after.thermal?.q ?? 0) >= 5) {
      add(event.before, event.allocation.intensity < 0 ? "cold" : "fire", power, true);
    }
    if (event.kind === "radiance" && Math.abs(event.allocation.intensity) >= DIRECT_DAMAGE_THRESHOLD) {
      if (event.allocation.intensity > 0 && target.intensity > 0) add(event.before, "radiant", power, true);
      else if (event.allocation.intensity < 0) add(event.before, "cold", power, true);
    }
  }
  const standaloneTravel = resolution.final.length === 1 && resolution.final[0].effect.element === "force" &&
    resolution.final[0].interpretationStatus === "resolved" && resolution.final[0].effect.energy !== 0
    ? movementDistance(resolution.final[0].effect.projection) : 0;
  const movement = Math.max(standaloneTravel, ...resolution.final.map(state => state.kinetic?.travel ?? 0));
  const manifestationDamage = [...byManifestation].map(([state, entries]) => ({
    ids: state.ids, power: [...entries.values()].reduce((sum, value) => sum + value, 0), type: [...entries.keys()].join(" + "),
  }));
  return { ...empty, ...ward, healing, movement, mental, manifestationDamage,
    power: [...damage.values()].reduce((sum, power) => sum + power, 0),
    type: [...damage.keys()].join(" + "), condition: [...conditions].join("; ") };
}
