import { fmt } from "./elementalLaws";
import { formatDistance } from "./gameplayScale";
import { completedApplications, secondsIn, SECONDS_PER_ROUND, temporalLensStops, type TemporalMode } from "./temporal";

export function applySpatialAlteration(distance: number, alteration: number) {
  return Math.max(0, distance + alteration);
}

export function spatialSchedule(alteration: number | undefined, time = 0, mode?: TemporalMode) {
  const stop = temporalLensStops[time];
  const rounds = time > 0 && mode === "continuation" && stop
    ? completedApplications(secondsIn(stop[1]), SECONDS_PER_ROUND) : undefined;
  const total = rounds === undefined || alteration === undefined ? undefined : alteration * rounds;
  return { rounds, cumulative: total !== undefined && Number.isFinite(total) ? total : undefined };
}

export function spatialDistanceLabel(distance: number) {
  const magnitude = Math.abs(distance);
  return magnitude >= 5280 ? formatDistance(magnitude) : `${fmt(magnitude)} ft`;
}

export function describeSpatialInfluence(alteration: number | undefined, time = 0, mode?: TemporalMode) {
  if (alteration === undefined) return "Spatial alteration exceeds supported numerical precision.";
  if (alteration === 0) return "Produces no spatial alteration.";
  const expands = alteration > 0;
  const change = expands ? "expands" : "contracts";
  const magnitude = spatialDistanceLabel(alteration).replace(/ ft$/, " feet").replace(/ mi$/, " miles");
  const duration = temporalLensStops[time]?.[0];
  if (!duration || time === 0) return `Momentarily ${change} spatial distance by up to ${magnitude}.`;
  if (mode === "continuation") return `${expands ? "Expands" : "Contracts"} spatial distance by up to ${magnitude} each round for ${duration}.`;
  return `Maintains a spatial ${expands ? "expansion" : "contraction"} of up to ${magnitude} for ${duration}.`;
}

export function experiencedTime(rate: number | undefined, time: number) {
  if (rate === undefined || time <= 0 || !temporalLensStops[time]) return undefined;
  const seconds = secondsIn(temporalLensStops[time][1]) * rate;
  return Number.isFinite(seconds) && seconds > 0 ? seconds : undefined;
}
