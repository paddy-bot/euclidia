import { hexWidth } from "./hexGrid";
import type { ElementEffect } from "./interpretation";
import type { SpellEdge } from "./spellPatterns";
import { connectedGroups } from "./interpretation";
import { matterFootprintBudget, sigilFootprint, targetsMaterialByFootprint } from "./sigilFootprint";
import { elementalConstant, elementalFamily, lifeInfluence, lightNature, materialConcentration, psychicNature, spatialNature, temporalNature, thermalEffect } from "./elementalLaws";
import type { ApertureConservation } from "./aperture";
export type { ApertureConservation } from "./aperture";

export function manifestationOutlines<T extends ElementEffect>(effects: readonly T[], ids: readonly string[], finalTargets: readonly string[]) {
  if (!finalTargets.length) return effects;
  return effects.filter((effect, index) => finalTargets.includes(ids[index]) ||
    (effect.element === "ward" && effect.energy > 0 && !effect.warnings.length));
}

export function pooledManifestationArea(
  effects: readonly ElementEffect[],
  links: readonly SpellEdge[],
) {
  const first = effects[0];
  if (effects.length < 2 || !first.element || effects.some(effect =>
    effect.warnings.length || effect.element !== first.element ||
    (first.element !== "psychic" && effect.projection !== first.projection)
  )) return undefined;
  if (!(["psychic", "space", "time"].includes(first.element) || ["Power", "Creation"].includes(elementalFamily(first.element) ?? "")) ||
    (first.element === "matter" && (!first.material || effects.some(effect => effect.material !== first.material))) ||
    !links.length || links.some(link => link.kind !== "synthesis")) return undefined;

  const stages = new Set(links.map(link => Math.max(1, link.stage ?? 1)));
  if (stages.size !== 1) return undefined;

  return effects.reduce((total, effect) => total + effect.area, 0);
}

export function pooledManifestation<T extends ElementEffect>(effects: readonly T[], ids: string[], links: readonly SpellEdge[]) {
  if (ids.length !== effects.length || connectedGroups(ids, [...links]).length !== 1) return undefined;
  const area = pooledManifestationArea(effects, links);
  if (area === undefined) return undefined;
  const sigilEnergy = effects.reduce((total, effect) => total + (effect.sigilEnergy ?? effect.energy), 0);
  const first = effects[0];
  const spread = first.element === "matter" ? first.spread ?? 0 : effects.reduce((total, effect) => total + (effect.spread ?? 0), 0);
  const energy = effects.reduce((total, effect) => total + effect.energy, 0);
  const mass = first.element === "matter" ? Math.abs(energy) : first.mass;
  const footprintCounts = effects.map(effect => sigilFootprint(effect.spread ?? 0, effect.element, footprintBudget(effect)).hexCount);
  const footprintHexCount = first.element === "matter"
    ? energy === 0 ? 0 : footprintCounts.reduce((total, count) => total + count, 0)
    : targetsMaterialByFootprint(first.element) ? Math.max(...footprintCounts)
      : footprintCounts.reduce((total, count) => total + count, 0);
  const intensity = targetsMaterialByFootprint(first.element) ? materialConcentration(energy, spread, footprintHexCount)
    : effects.reduce((total, effect) => total + effect.intensity, 0);
  const projection = first.element === "psychic"
    ? effects.reduce((total, effect) => total + effect.projection, 0) : first.projection;
  return { ...first, area, energy, sigilEnergy, mass, spread, footprintHexCount, intensity, projection };
}

export function manifestationHexDistance(q: number, r: number, aperture: number) {
  if (q === 0 && r === 0) return 0;
  if (aperture === 30 && (r !== 0 || q < 0)) return Infinity;
  if (aperture < 360) {
    const heading = Math.abs(Math.atan2(1.5 * r, hexWidth * (q + r / 2)));
    if (aperture === 0 || heading > aperture * Math.PI / 360 + 1e-10) return Infinity;
  }
  return Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r));
}

export function manifestationHexes(count: number, aperture: number, maxRadius = Infinity) {
  if (aperture === 30) return Array.from({ length: Math.min(count, maxRadius + 1) }, (_, q) => ({ q, r: 0 }));
  const cells: { q: number; r: number }[] = [];
  for (let ring = 0; cells.length < count && ring <= maxRadius; ring++) {
    for (let r = -ring; r <= ring; r++) {
      const first = Math.max(-ring, -r - ring), last = Math.min(ring, -r + ring);
      const columns = Math.abs(r) === ring
        ? Array.from({ length: last - first + 1 }, (_, index) => first + index)
        : [first, last];
      for (const q of columns) {
        if (manifestationHexDistance(q, r, aperture || 360) === ring) cells.push({ q, r });
      }
    }
  }
  return cells.slice(0, count);
}

export function manifestationCoverage(
  count: number, radius: number, aperture: number, conservation: ApertureConservation = "area",
) {
  const bounded = conservation === "radius" && aperture > 0 && aperture < 360;
  const cells = manifestationHexes(count, aperture, bounded ? radius : Infinity);
  return { cells, concentration: cells.length === 0 ? 1 : count / cells.length };
}

export function effectApertureConcentration(
  effect: ElementEffect, aperture: number, conservation: ApertureConservation = "area",
) {
  if (conservation === "area" || aperture === 0 || aperture === 360) return 1;
  return effectCoverage(effect, aperture, conservation).concentration;
}

function footprintBudget(effect: ElementEffect) {
  return effect.footprintHexCount ?? (effect.element === "matter" ? matterFootprintBudget(effect.energy, effect.spread ?? 0) : undefined);
}

export function effectCoverage(effect: ElementEffect, aperture: number, conservation: ApertureConservation = "area") {
  const footprint = sigilFootprint(effect.spread ?? 0, effect.element, footprintBudget(effect));
  return manifestationCoverage(footprint.hexCount, footprint.radius, aperture, conservation);
}

export function creationConcentration<T extends ElementEffect>(
  effect: T, aperture: number, conservation: ApertureConservation = "area",
): T {
  if (!targetsMaterialByFootprint(effect.element) || conservation === "area" || aperture === 0 || aperture === 360) return effect;
  const actualHexCount = effectCoverage(effect, aperture, conservation).cells.length;
  return { ...effect, intensity: materialConcentration(effect.energy, effect.spread ?? 0, actualHexCount) };
}

export function thermalManifestation(
  effect: ElementEffect, aperture: number, conservation: ApertureConservation = "area",
) {
  const intensity = effect.intensity * effectApertureConcentration(effect, aperture, conservation);
  return { intensity, ...thermalEffect(intensity) };
}

export function apertureManifestation<T extends ElementEffect>(
  effect: T, aperture: number, conservation: ApertureConservation = "area",
): T {
  if (effect.element === "heat") {
    const { intensity, nature } = thermalManifestation(effect, aperture, conservation);
    return { ...effect, intensity, nature };
  }
  if (effect.element === "vitality") {
    const intensity = effect.intensity * effectApertureConcentration(effect, aperture, conservation);
    return { ...effect, intensity, nature: lifeInfluence(intensity, effect.outputConstant ?? elementalConstant("vitality", effect.balance)).label };
  }
  if (["force", "psychic", "light", "space", "time"].includes(effect.element)) {
    const coefficient = effectApertureConcentration(effect, aperture, conservation);
    const intensity = effect.intensity * coefficient;
    if (coefficient === 1 && effect.element === "force") return effect;
    return { ...effect, intensity, nature: effect.element === "psychic" ? psychicNature(intensity)
      : effect.element === "light" ? lightNature(intensity) : effect.element === "space" ? spatialNature(intensity)
      : effect.element === "time" ? temporalNature(intensity) : effect.nature };
  }
  return creationConcentration(effect, aperture, conservation);
}
