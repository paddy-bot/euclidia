import { combatProfile, materialImpact } from "./combat";
import { DISPLACEMENT_FEET, fmt, forceLiftingCapacity } from "./elementalLaws";
import type { evaluateRune } from "./evaluation";
import type { ElementEffect } from "./interpretation";
import { targetsMaterialByFootprint } from "./sigilFootprint";
import { effectCoverage } from "./spellGeometry";
import type { ApertureConservation } from "./spellGeometry";
import type { wardBoundary } from "./wardBoundary";
import { experiencedTime, spatialSchedule } from "./spatialInfluence";
import { temporalModeLabel, type TemporalMode } from "./temporal";
import type { ResolvedManifestation } from "./manifestationState";
import { apertureModeLabel } from "./aperture";
import { forceMovement } from "./materialAlchemy";
import { forceSupport, resolveManifestationStates, type ManifestationResolution } from "./manifestationState";

type EvaluatedRune = ReturnType<typeof evaluateRune> & { warnings?: string[] };
export type Calculation = {
  label: string;
  expression: string;
  substitution: string;
  result: number | string;
  unit?: string;
  latex?: string;
  substitutionLatex?: string;
};

export type TheoryTrace = { title: string; sections: { title: string; entries: Calculation[] }[] };

export function spaceCalculations(state: ResolvedManifestation, time = 0, mode?: TemporalMode, includeTiming = true): Calculation[] {
  if (!state.spatial) return [];
  const { coefficient, growth, alteration } = state.spatial;
  const { cumulative, rounds } = spatialSchedule(alteration, time, mode);
  const entries: Calculation[] = [
    { label: "Space · Scale", expression: "κₛ = spatial scale", substitution: "", result: coefficient, unit: "ft" },
    { label: "Space · Growth", expression: "λₛ = growth per unit of Intensity", substitution: "", result: growth === 1 / 3 ? "1/3" : growth },
    { label: "Space · Signed alteration", expression: "Δd = κₛ × sgn(ιθ) × (2^(λₛ × |ιθ|) − 1)",
      latex: String.raw`\Delta d=\kappa_s\operatorname{sgn}(\iota_\theta)(2^{\lambda_s|\iota_\theta|}-1)`,
      substitution: `ιθ = ${fmt(state.effect.intensity)}`,
      result: alteration ?? "Outside numerical precision", ...(alteration !== undefined && { unit: rounds === undefined ? "ft" : "ft per round" }) },
  ];
  if (includeTiming) entries.push({ label: "Space · Temporal application", expression: "Temporal Lens behavior",
    substitution: "", result: time > 0 ? temporalModeLabel(mode) : "Instantaneous" });
  if (cumulative !== undefined) entries.push({ label: "Space · Potential cumulative alteration", expression: "Δd total = Δd × completed rounds",
    substitution: `${fmt(alteration ?? 0)} × ${rounds}`, result: cumulative, unit: "ft" });
  return entries;
}

export function timeCalculations(state: ResolvedManifestation, time = 0): Calculation[] {
  if (!state.temporal) return [];
  const { rate, growth } = state.temporal;
  return [
    { label: "Time · Growth", expression: "λₜ = growth per unit of Intensity", substitution: "", result: growth === 1 / 3 ? "1/3" : growth },
    { label: "Time · Relative temporal rate", expression: "τ = 2^(λₜ × ιθ)",
      latex: String.raw`\tau=2^{\lambda_t\iota_\theta}`, substitution: `ιθ = ${fmt(state.effect.intensity)}`, result: rate ?? "Outside numerical precision" },
    ...(time > 0 ? [{ label: "Time · Experienced duration", expression: "Experienced time = external duration × τ",
      substitution: "", result: experiencedTime(rate, time) ?? "Outside numerical precision", unit: "seconds" }] : []),
  ];
}

export function wardChannelCalculations(boundary: ReturnType<typeof wardBoundary>, aperture: number, defense: number): Calculation[] {
  if (!boundary?.channel) return [];
  const { originalLengthFeet, areaSquareFeet, heightFeet, lengthFeet } = boundary.channel;
  return [
    { label: "Ward · Unchanneled length", expression: "L₀ = natural edges × feet per edge",
      latex: String.raw`L_0=n\frac{5}{\sqrt{3}}`, substitution: `${boundary.originalLength} × 5 ÷ √3`, result: originalLengthFeet, unit: "ft" },
    { label: "Ward · Conserved surface area", expression: "A = L₀ × H₀", latex: String.raw`A=L_0H_0`,
      substitution: `${fmt(originalLengthFeet)} × 5`, result: areaSquareFeet, unit: "ft²" },
    { label: "Ward · Barrier height", expression: "H = H₀ × θ ÷ 30°", latex: String.raw`H=H_0\frac{\theta}{30^\circ}`,
      substitution: `5 × ${aperture} ÷ 30`, result: heightFeet, unit: "ft" },
    { label: "Ward · Barrier length", expression: "L = A ÷ H", latex: String.raw`L=\frac{A}{H}`,
      substitution: `${fmt(areaSquareFeet)} ÷ ${fmt(heightFeet)}`, result: lengthFeet, unit: "ft" },
    { label: "Ward · Defensive Power", expression: "Π = Π₀", latex: String.raw`\Pi=\Pi_0`, substitution: "", result: defense },
  ];
}

export function forceSupportCalculations(resolution: ManifestationResolution): Calculation[] {
  const { available, assigned } = forceSupport(resolution);
  const solution = (label: string, { intensity, coefficient, weight }: Pick<(typeof available)[number], "intensity" | "coefficient" | "weight">): Calculation => ({
    label, expression: "Maximum movable weight = Force coefficient × |Force intensity|",
    latex: String.raw`W_{\max}=\kappa_F\left|\iota_F\right|`,
    substitution: `${fmt(coefficient)} × |${fmt(intensity)}|`, result: weight, unit: "lb",
  });
  return [
    ...available.map(value => solution("Available Force · Movable weight", value)),
    ...assigned.map(value => solution(`Stage ${value.stage} · Allocated Force movable weight`, value)),
  ];
}

export function synthesisCalculations(resolution: ManifestationResolution): Calculation[] {
  return resolution.events.flatMap(({ kind, stage, source, before, after }): Calculation[] => {
    if (kind !== "synthesis" || !after) return [];
    if (after.quantity === undefined || source.quantity === undefined || before.quantity === undefined) {
      if (after.intensity === undefined || source.intensity === undefined || before.intensity === undefined) return [];
      return [{ label: `Stage ${stage} · Synthesized intensity`, expression: "ι = ι₁ + ι₂",
        latex: String.raw`\iota=\iota_1+\iota_2`,
        substitution: `${fmt(source.input.intensity)} + (${fmt(before.input.intensity)})`, result: after.input.intensity }];
    }
    const naturalCells = (state: typeof source) => effectCoverage(state.input, 0).cells.length;
    return [
      { label: `Stage ${stage} · Synthesized Matter quantity`, expression: "μ = sum of signed quantities",
        latex: String.raw`\mu=\mu_1+\mu_2`, substitution: `${fmt(source.quantity)} + (${fmt(before.quantity)})`,
        result: after.quantity, unit: after.effect.element === "matter" ? "lb" : after.effect.element === "water" ? "gal" : "ft³" },
      ...(after.effect.element === "matter" ? [{
        label: `Stage ${stage} · Preserved material and Spread`, expression: "σ = shared Spread",
        substitution: `σ = ${fmt(after.spread)}`, result: after.material ?? "Matter",
      }] : []),
      ...(after.quantity === 0 ? [] : [{
        label: `Stage ${stage} · Synthesized Matter footprint`, expression: "χ₀ = resolved natural footprint",
        latex: after.effect.element === "matter" ? String.raw`\chi_0=\chi_{0,1}+\chi_{0,2}`
          : String.raw`\chi_0=\max(\chi_{0,1},\chi_{0,2})`,
        substitution: after.effect.element === "matter" ? `${naturalCells(source)} + ${naturalCells(before)}`
          : `max(${naturalCells(source)}, ${naturalCells(before)})`, result: naturalCells(after), unit: "hexes",
      }, ...(after.coverage.cells.length ? [{
        label: `Stage ${stage} · Synthesized concentration`, expression: "ρ = μ ÷ χθ",
        substitution: `${fmt(after.quantity)} ÷ ${after.coverage.cells.length}`, result: after.quantity / after.coverage.cells.length,
        unit: after.effect.element === "matter" ? "lb/hex" : after.effect.element === "water" ? "gal/hex" : "ft³/hex",
      }] : [])]),
    ];
  });
}

export function applicationCalculations(resolution: ManifestationResolution, recipientIds?: readonly string[]): Calculation[] {
  const applications = recipientIds ? resolution.applications.filter(event => event.before.ids.some(id => recipientIds.includes(id)))
    : resolution.applications;
  return applications.flatMap(({ kind, allocation, source, before, after }): Calculation[] => {
    const label = `Stage ${allocation.stage}`;
    if (kind === "thermal" && after.thermal && after.quantity) {
      return [{ label: `${label} · Specific thermal influence`, expression: "q = cumulative influence ÷ |quantity|",
        substitution: `${fmt(after.thermal.cumulative)} ÷ |${fmt(after.quantity)}|`, result: after.thermal.q }];
    }
    const material = targetsMaterialByFootprint(before.effect.element);
    if (kind !== "kinetic" || (!material && before.effect.element !== "heat")) return [];
    const movement = forceMovement(allocation.intensity, material ? "material" : "nonmaterial", before.mass, source.effect.balance);
    const entries: Calculation[] = [{
      label: `${label} · Allocated Force intensity`, expression: "ι = reserved intensity for this recipient",
      substitution: "", result: allocation.intensity,
    }];
    const movable = forceLiftingCapacity(allocation.intensity, source.effect.balance);
    entries.push({ label: `${label} · Allocated movable weight`,
      expression: "Maximum movable weight = Force coefficient × |allocated intensity|",
      latex: String.raw`W_{\max}=\kappa_F\left|\iota_F\right|`,
      substitution: `${fmt(movable.coefficient)} × |${fmt(allocation.intensity)}|`, result: movable.weight, unit: "lb" });
    if (movement.specificForce !== undefined && before.mass !== undefined) entries.push({
      label: `${label} · Specific Force`, expression: "Specific Force = allocated intensity ÷ mass",
      substitution: `${fmt(allocation.intensity)} ÷ ${fmt(before.mass)}`, result: movement.specificForce,
    });
    entries.push({ label: `${label} · Force travel`, expression: material ? "Travel = coefficient × |specific Force|" : "Travel = coefficient × |allocated intensity|",
      substitution: movement.travel !== undefined ? `${fmt(movement.coefficient)} × ${fmt(Math.abs(movement.specificForce ?? allocation.intensity))}` : "",
      result: movement.travel ?? (before.effect.element === "air" ? "Airflow travel model is unresolved." : "Movement distance depends on target mass."),
      unit: movement.travel === undefined ? undefined : "ft" });
    if (before.effect.element === "matter") {
      const intensity = allocation.intensity;
      if (intensity !== 0) entries.push({
        label: `${label} · Offensive Power`, expression: "Π = |allocated Force intensity|",
        substitution: `|${fmt(intensity)}|`, result: materialImpact(intensity),
      });
    }
    return entries;
  });
}

export function scaleModifierCounts(net: number, spread: number) {
  const counts = new Map<string, number>();
  if (net !== 0) counts.set(net > 0 ? "amplify" : "attenuate", Math.abs(net));
  if (spread !== 0) counts.set(spread > 0 ? "disperse" : "condense", Math.abs(spread));
  return counts;
}

export function runeCalculations(
  evaluated: EvaluatedRune, aperture = 0, conservation: ApertureConservation = "area",
  equilibrium?: { score: number; discountPercent: number },
  includeForceSupport = true,
) {
  const entries: Calculation[] = [];
  const add = (label: string, expression: string, substitution: string, result: Calculation["result"], unit?: string) =>
    entries.push({ label, expression, substitution, result, unit });
  const effect: ElementEffect = { ...evaluated, warnings: evaluated.warnings ?? [] };
  const { element, counts, runeFamily, intrinsicEnergy, sigilEnergy, spread, outputConstant, footprint } = evaluated;
  let descriptor = evaluated.descriptor;
  if (!element || effect.warnings.length) return { entries, descriptor: "", warnings: effect.warnings, power: undefined, damageType: "", state: undefined };

  const projection = element === "force" ? 0 : evaluated.range;
  const context = {
    ids: ["sigil"], effects: [effect], links: [], angle: aperture, family: "radial",
    projection, apertureConservation: conservation,
  };
  const resolution = resolveManifestationStates(context);
  const state = resolution.initial[0];
  const combat = combatProfile(context, undefined, undefined, resolution);
  if (element === "space") add("Space · Intrinsic Energy", "ν = Primordial intrinsic Energy", "", intrinsicEnergy);
  add("First Law · Energy", "ε = ν + α − β", `${fmt(intrinsicEnergy)} + ${counts.amplify} − ${counts.attenuate}`, evaluated.rawEnergy);
  if (evaluated.affinity !== 1) {
    add("Current affinity setting", "ε = ε × φ", `${fmt(evaluated.rawEnergy)} × ${fmt(evaluated.affinity)}`, sigilEnergy);
  }
  add("Second Law · Spread", "σ = δ − γ", `${counts.disperse} − ${counts.condense}`, spread);

  const material = targetsMaterialByFootprint(element);
  const unit = element === "water" ? "gal" : element === "matter" ? "lb" : "ft³";
  if (material) {
    add("Fourth Law · Material quantity",
      evaluated.unmodifiedFundamental ? "μ = 1 for bare Fundamental Creation" : "μ = κε = κ(ν + α − β)",
      evaluated.unmodifiedFundamental ? "" : `${fmt(outputConstant)} × (${fmt(intrinsicEnergy)} + ${counts.amplify} − ${counts.attenuate})`, effect.energy, unit);
  }
  const hasBaselineLayer = runeFamily === "Creation" || (["light", "vitality", "space", "time"].includes(element) && spread > 0);
  const layers = footprint.hexCount === 0 ? 0 : footprint.radius + 1;
  const { coverage, effect: adjusted } = state;
  const concentration = coverage.concentration;
  const actualCount = coverage.cells.length;
  if (element === "matter" && effect.energy !== 0 && spread <= 0) {
    add("Natural Matter footprint", "χ₀ = 1 for nonzero Matter at nonpositive Spread", `σ = ${spread}`, footprint.hexCount, "hex");
  } else if (element !== "ward") {
    add("Sixth Law · Hexagonal layers", hasBaselineLayer ? "η = max(0, σ + 1)" : "η = max(0, σ)",
      hasBaselineLayer ? `max(0, ${spread} + 1)` : `max(0, ${spread})`, layers);
    add("Sixth Law · Unrestricted hex budget", layers ? "χ₀ = 3η(η − 1) + 1" : "χ₀ = 0 for a point or touch effect",
      layers ? `3 × ${layers} × (${layers} − 1) + 1` : "η = 0", footprint.hexCount, "hexes");
  }
  if (element !== "ward" && aperture > 0 && footprint.hexCount > 0) {
    add("Seventh Law · Affected hexes", "χθ = selected hex count at aperture θ", `${aperture}° · ${apertureModeLabel(conservation)}`,
      actualCount, "hexes");
    if (actualCount && concentration !== 1) {
      add("Seventh Law · Aperture concentration", "ζ = χ₀ ÷ χθ for a hex footprint",
        `${footprint.hexCount} ÷ ${actualCount}`, concentration);
    }
  }

  if (material) {
    if (actualCount > 0) {
      add("Fifth Law · Concentration", "ρ = μ ÷ χθ", `${fmt(effect.energy)} ÷ ${actualCount}`, adjusted.intensity, `${unit}/hex`);
    } else {
      add("Fifth Law · Point or touch", "χθ = 0", "", "Per-hex concentration is undefined. The legacy point interaction scale is pending review.");
    }
  } else {
    const formula = spread < 0 ? "ι = ε × |σ|" : spread > 0 ? "ι = ε ÷ σ" : "ι = ε";
    const values = spread < 0 ? `${fmt(sigilEnergy)} × ${Math.abs(spread)}`
      : spread > 0 ? `${fmt(sigilEnergy)} ÷ ${spread}` : fmt(sigilEnergy);
    add("Third Law · Intensity", formula, values, effect.intensity);
  }

  if ((runeFamily === "Power" || ["light", "psychic", "vitality", "space", "time"].includes(element)) && aperture > 0 && concentration !== 1) {
    add("Seventh Law · Adjusted intensity", "ιθ = ι × ζ", `${fmt(effect.intensity)} × ${fmt(concentration)}`, adjusted.intensity);
  }
  if (state.interpretationStatus === "undefined") {
    if (element === "time") add("Chronomancy", "Temporal Factor scaling is pending", "", "No temporal effect is defined.");
    else add("Law of Signed Evaluation", "Negative values retain their sign", "", "Physical interpretation is undefined.");
  } else if (element === "heat") {
    descriptor = adjusted.nature;
    add("Eighth Law · Thermal Power", "Π = thermal scale(ιθ)", `ιθ = ${fmt(adjusted.intensity)}`, combat.power);
  } else if (element === "psychic" || element === "light") {
    descriptor = adjusted.nature;
    add("Eighth Law · Influence", "Classification follows signed adjusted intensity",
      `ιθ = ${fmt(adjusted.intensity)}`, descriptor);
  } else if (element === "vitality") {
    descriptor = adjusted.nature;
    add("Life · Biological influence", "Π = κL × |ιθ|",
      `${fmt(outputConstant)} × |${fmt(adjusted.intensity)}|`, combat.power || combat.healing,
      adjusted.intensity < 0 ? "offensive Power" : adjusted.intensity > 0 ? "restorative Power" : "Power");
  } else if (state.spatial) {
    descriptor = adjusted.nature;
    entries.push(...spaceCalculations(state, 0, undefined, false));
  } else if (state.temporal) {
    descriptor = adjusted.nature;
    entries.push(...timeCalculations(state));
  } else if (element === "void") {
    add("Current Void scale · Under review", "Configured output = ε × output coefficient",
      `${fmt(sigilEnergy)} × ${fmt(outputConstant)}`, effect.energy);
  } else if (element === "ward") {
    descriptor = combat.wardPower <= 0 ? "No Protection" : spread < 0 ? "Mental Ward"
      : spread === 0 ? "Personal Ward" : "Spatial Ward";
    add("Ward · Base Defensive Power", "Π₀ = ι", "", combat.wardPower);
    if (state.boundary?.channel) {
      entries.push(...wardChannelCalculations(state.boundary, aperture, combat.defense));
    } else if (state.boundary) {
      const { originalLength, length, sides } = state.boundary;
      add("Ward · Protected boundary", conservation === "radius" ? "Π = Π₀ × L₀ ÷ Lf" : "Lc = L₀",
        `${length} of ${originalLength} natural segments`, length, "segments");
      if (sides !== undefined) add("Ward · Protected sides", "n = ⌈θ ÷ 60°⌉ for a restricted aperture", "", sides);
      add("Ward · Defensive Power", "Π = Π₀ × L₀ ÷ L", `${fmt(combat.wardPower)} × ${originalLength} ÷ ${length}`, combat.defense);
    }
  }

  if (evaluated.range > 0) add("Displacement", "λ = displacement count × feet per rune",
    `${evaluated.projection} × ${DISPLACEMENT_FEET}`, evaluated.range, "ft");
  if (includeForceSupport) entries.push(...forceSupportCalculations(resolution));
  if (equilibrium) {
    add("Law of Geometric Equilibrium", "ω = ink-weighted balance and symmetry", "", equilibrium.score);
    add("Current ink discount", "Discount = existing equilibrium scale", `ω = ${fmt(equilibrium.score)}`, equilibrium.discountPercent, "%");
  }
  if (evaluated.saturation.totalExcess > 0) add("Runic Saturation · Total excess", "ξ = Σ max(0, count − 6)",
    evaluated.saturation.modifiers.map(({ type, count, excess }) => `${type} ${count} → ${excess} excess`).join(" · "),
    evaluated.saturation.totalExcess);
  const power = state.interpretationStatus === "undefined" ? undefined
    : ["heat", "force"].includes(element) ? combat.power : element === "ward" ? combat.defense
    : element === "vitality" ? combat.power || combat.healing : undefined;
  return { entries, descriptor, warnings: effect.warnings, power, damageType: combat.type, state };
}
