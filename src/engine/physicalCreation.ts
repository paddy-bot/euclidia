import type { ResolvedManifestation } from "./manifestationState";
import { completedApplications, SECONDS_PER_ROUND } from "./temporal";

export type CreationBatch = {
  ids: string[];
  material: string;
  unit: "gal" | "lb" | "ft³";
  perRound: number;
};

export function creationBatches(states: readonly ResolvedManifestation[]): CreationBatch[] {
  return states.flatMap(({ ids, effect, material, quantity, interpretationStatus }) => {
    if (!quantity || effect.warnings.length || interpretationStatus === "undefined") return [];
    const unit = effect.element === "water" ? "gal" : effect.element === "matter" ? "lb" : effect.element === "air" ? "ft³" : undefined;
    return unit ? [{ ids, material: material ?? effect.element, unit, perRound: quantity }] : [];
  });
}

export function creationTotals(batches: readonly CreationBatch[], continuous: boolean, elapsedSeconds: number) {
  const repetitions = continuous ? completedApplications(elapsedSeconds, SECONDS_PER_ROUND) : 1;
  return batches.map(batch => ({ ...batch, repetitions, total: batch.perRound * repetitions }));
}
