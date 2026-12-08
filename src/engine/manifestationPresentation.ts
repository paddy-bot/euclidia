import type { ElementEffect } from "./interpretation";
import type { combatProfile } from "./combat";
import { elementDisplayName, fmt } from "./elementalLaws";
import { forceSupport, manifestationFootprint, type ManifestationResolution, type ResolvedManifestation } from "./manifestationState";
import { completedApplications, secondsIn, SECONDS_PER_ROUND, temporalLensStops, temporalModeLabel, type TemporalMode } from "./temporal";
import { describeSpatialInfluence } from "./spatialInfluence";

type Combat = ReturnType<typeof combatProfile>;

export function lifePowerSchedule(state: ResolvedManifestation, time: number, mode?: TemporalMode) {
  if (state.effect.element !== "vitality") return undefined;
  const power = state.power ?? state.restorativePower ?? 0;
  if (power <= 0) return undefined;
  const label = state.effect.intensity < 0 ? "Offensive Power" : "Restorative Power";
  const duration = temporalLensStops[time]?.[1];
  const rounds = time > 0 && mode === "continuation" && duration
    ? completedApplications(secondsIn(duration), SECONDS_PER_ROUND) : undefined;
  return { power, label, rounds, total: rounds === undefined ? undefined : power * rounds };
}

export function describeWardForm(spread: number, enclosed: boolean, focused: boolean, sustained = false) {
  if (spread < 0) return "A Mental Ward protects the mind.";
  if (enclosed) return spread === 0 ? "A Personal Ward surrounds the recipient."
    : "A Spatial Ward encloses the natural footprint.";
  return focused ? "A focused Ward protects part of the boundary."
    : sustained ? "Manifests a straight magical barrier sustained for the duration." : "Manifests a straight magical barrier.";
}

export function manifestationRows<T extends ElementEffect>(
  resolution: ManifestationResolution, combat: Combat, states: readonly ResolvedManifestation<T>[], time: number, mode?: TemporalMode,
) {
  const support = forceSupport(resolution);
  const duration = temporalLensStops[time]?.[0];
  return manifestationFootprint(states).footprints.map(footprint => {
    const { state, origin, travel, cells } = footprint;
    const intersects = (ids: readonly string[]) => ids.some(id => state.ids.includes(id));
    const impacts = combat.manifestationDamage.filter(damage => intersects(damage.ids));
    const allocations = support.assigned.filter(allocation => intersects(allocation.targetIds));
    const available = support.available.filter(source => intersects(source.ids));
    const movement = allocations.length > 0 || !!state.kinetic;
    const material = state.thermal?.label ?? state.material ?? elementDisplayName(state.effect.element);
    const power = impacts.reduce((total, impact) => total + impact.power, 0);
    const type = [...new Set(impacts.flatMap(impact => impact.type.split(" + ")))].join(" + ");
    const weight = [...allocations, ...available].reduce((total, entry) => total + entry.weight, 0);
    return {
      ...footprint, material, power, type, weight, hasForce: allocations.length + available.length > 0,
      defense: state.defensivePower ?? 0, healing: state.restorativePower ?? 0,
      allocatedIntensity: allocations.reduce((sum, entry) => sum + entry.intensity, 0),
      movement, range: origin + travel, duration: duration && time > 0 ? `${duration} · ${temporalModeLabel(mode)}` : duration,
      sustained: time > 0 && mode !== "continuation",
      time, temporalMode: mode,
      targetSlots: state.effect.element === "matter" && movement && cells.length === 1 && (state.quantity ?? 0) > 0 ? 1 : undefined,
    };
  });
}

type Row = ReturnType<typeof manifestationRows>[number];

export function groupManifestationRows<T extends Row>(rows: readonly T[]) {
  const groups = new Map<string, T[]>();
  for (const row of rows) {
    // Presentation equivalence only. Retain the original rows and state IDs.
    const key = JSON.stringify([row.state.effect.element, row.material, row.state.quantity, row.state.spread,
      row.state.intensity, row.state.effect.nature, row.state.thermal, row.state.optical, row.state.inherited,
      row.origin, row.travel, row.cells, row.state.boundary, row.power, row.defense, row.healing, row.weight, row.hasForce,
      row.allocatedIntensity, row.movement, row.duration, row.targetSlots]);
    const members = groups.get(key) ?? [];
    members.push(row);
    groups.set(key, members);
  }
  return [...groups.values()];
}

export function describeManifestationGroup(group: readonly Row[]) {
  const row = group[0];
  const count = group.length;
  const amount = row.state.quantity;
  const element = row.state.effect.element;
  const material = row.material.toLowerCase();
  if (row.state.spatial) return describeSpatialInfluence(row.state.spatial.alteration, row.time, row.temporalMode);
  if (element === "vitality") return `${row.state.effect.nature}.`;
  if (element === "ward" && row.defense > 0) {
    return describeWardForm(row.state.spread, !!row.state.boundary?.enclosedHexes, row.state.mode === "radius", row.sustained);
  }
  if (amount) {
    const unit = element === "matter" ? "lb" : element === "water" ? "gal" : "ft³";
    if (amount < 0) return `Removes up to ${fmt(-amount)} ${unit} of ${material}${count > 1 ?
      ` in each of ${count} independent manifestations` : ""}.`;
    const verb = row.movement && element !== "air" ? "Creates and propels" : "Creates";
    if (element === "air") {
      const form = row.state.kinetic?.airflow ? "directed airflow" : row.state.spread < 0
        ? "compressed air" : row.state.spread > 0 ? "dispersed air" : "air";
      return `Creates ${fmt(amount)} ${unit} of ${form}${count > 1 ? ` in each of ${count} independent manifestations` : ""}.`;
    }
    if (element === "matter" && count > 1) {
      const number = new Intl.NumberFormat("en-US").format(count);
      return `${verb} ${count === 2 ? "two" : count === 3 ? "three" : number} independent ${fmt(amount)}-lb masses of ${material}.`;
    }
    return `${verb} ${fmt(amount)} ${unit} of ${material}${count > 1 ? ` in each of ${count} independent manifestations` : ""}.`;
  }
  if (element === "force" && row.hasForce) return `Exerts ${row.state.duration > 0 ? "sustained " : ""}Force capable of moving up to ${fmt(row.weight)} lb${count > 1 ? " per manifestation" : ""}.`;
  if (row.state.interpretationStatus === "undefined") return `${row.material} has no established interpretation.`;
  const effect = row.state.thermal?.label ?? row.state.effect.nature ?? row.material;
  return `${count > 1 ? `${count} independent manifestations of` : "Manifests"} ${(effect || row.material).toLowerCase()}.`;
}
