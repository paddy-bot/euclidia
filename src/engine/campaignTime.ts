import { creationBatches, creationTotals, type CreationBatch } from "./physicalCreation";
import type { Inscription } from "./inscription";
import type { ResolvedManifestation } from "./manifestationState";

import { completedApplications, secondsIn, SECONDS_PER_ROUND, temporalLensStops, type TimeUnit, type TimeSpan } from "./temporal";
import { continuedManifestations, type ContinuationPlan } from "./manifestationState";
export { temporalLensStops };
export type { TimeUnit, TimeSpan };
type ClockReading = Record<TimeUnit, number>;
type ProcessStatus = "casting" | "active" | "completed" | "terminated" | "interrupted";

export type CampaignClock = {
  world: ClockReading;
  paused: boolean;
  local: Record<string, ClockReading>;
};

export type ActiveMagic = {
  id: string;
  spellId: string;
  name: string;
  witch: string;
  witchId: string;
  inscription: Inscription;
  status: ProcessStatus;
  timing: {
    construction?: TimeSpan;
    casting: TimeSpan;
    duration: TimeSpan | "unbounded";
    applicationPeriod?: TimeSpan;
    physicalPersistence?: TimeSpan | "unbounded";
  };
  castingElapsed: number;
  manifestationElapsed: number;
  temporalFactor: number;
  applications: number;
  continuation?: ContinuationPlan;
  accumulatedIntensity?: number;
  inkSpent: number;
  material?: { id: string; name: string; unit: string; reliability: number };
  activatedAt: ClockReading;
  manifestedAt?: ClockReading;
  endedAt?: ClockReading;
  plannedState: ResolvedManifestation[];
  currentState: ResolvedManifestation[];
  physicalResult?: ResolvedManifestation[];
  creation?: { batches: CreationBatch[]; continuous: boolean };
};

export const newCampaignClock = (): CampaignClock => ({ world: { seconds: 0, rounds: 0 }, paused: false, local: {} });
export const LOCAL_WITCH_ID = "local-dossier";

export function timeLabel(span: TimeSpan) {
  const unit = span.unit === "rounds" ? "round" : "second";
  return `${Number(span.amount.toFixed(3))} ${unit}${span.amount === 1 ? "" : "s"}`;
}

export function recordedCreation(instance: ActiveMagic) {
  if (!instance.manifestedAt) return [];
  const { duration } = instance.timing;
  const elapsedSeconds = duration === "unbounded" ? 0 :
    secondsIn({ unit: duration.unit, amount: instance.manifestationElapsed });
  return creationTotals(instance.creation?.batches ?? creationBatches(instance.plannedState),
    instance.creation?.continuous ?? false, elapsedSeconds);
}

export function recordedPhysicalStates(instance: ActiveMagic) {
  const totals = new Map(recordedCreation(instance).flatMap(batch => batch.ids.map(id => [id, batch] as const)));
  return instance.currentState.flatMap(state => {
    const batch = state.ids.map(id => totals.get(id)).find(value => value !== undefined);
    if (batch?.perRound && batch.perRound > 0) {
      if (!batch.repetitions) return [];
      // The record totals the batches. Its geometry remains the per-batch magical footprint.
      return [{ ...state, quantity: batch.total,
        mass: state.mass === undefined ? undefined : state.mass * batch.repetitions,
        effect: { ...state.effect, energy: batch.total,
          mass: state.effect.mass === undefined ? undefined : state.effect.mass * batch.repetitions } }];
    }
    return state.thermal?.structuralChange || (state.thermal?.water?.ice ?? 0) > 0 ? [state] : [];
  });
}

function manifested(instance: ActiveMagic, at: ClockReading): ActiveMagic {
  const instantaneous = instance.timing.duration !== "unbounded" && instance.timing.duration.amount === 0;
  const currentState = instance.continuation
    ? continuedManifestations(instance.plannedState, instance.continuation, 0, instance.inscription.temporalMode ?? "persistence")
    : instance.plannedState;
  const next: ActiveMagic = { ...instance, currentState, manifestedAt: at,
    status: instantaneous ? "completed" : "active", ...(instantaneous ? { endedAt: at } : {}) };
  return { ...next, physicalResult: recordedPhysicalStates(next) };
}

export function activateMagic(input: Pick<ActiveMagic, "spellId" | "name" | "witch" | "witchId" | "inscription" | "inkSpent" | "plannedState" | "material" | "continuation">,
  clock: CampaignClock, castingSeconds: number): ActiveMagic {
  if (!Number.isFinite(castingSeconds) || castingSeconds < 0) throw new Error("Enter a nonnegative casting time.");
  const duration = temporalLensStops[input.inscription.time]?.[1];
  if (!duration) throw new Error("The Temporal Lens duration is invalid.");
  const applications = input.continuation?.applications.filter(application =>
    input.inscription.temporalMode === "continuation" || application.kind === "kinetic");
  const continuation = input.inscription.time > 0 && input.continuation && applications?.length
    ? { ...input.continuation, applications } : undefined;
  const batches = creationBatches(input.plannedState);
  const creation = batches.length ? { batches, continuous: duration.amount > 0 && input.inscription.temporalMode === "continuation" } : undefined;
  const instance: ActiveMagic = {
    ...input, continuation, creation, id: crypto.randomUUID(), status: "casting", activatedAt: clock.world,
    timing: { casting: { amount: castingSeconds, unit: "seconds" }, duration,
      ...(continuation ? { applicationPeriod: { amount: continuation.periodSeconds, unit: "seconds" } as const } : {}) }, castingElapsed: 0, manifestationElapsed: 0,
    temporalFactor: 1, applications: 0, currentState: [],
  };
  return castingSeconds === 0 ? manifested(instance, clock.world) : instance;
}

export function advanceCampaign(clock: CampaignClock, instances: ActiveMagic[], interval: TimeSpan,
  localRates: Readonly<Record<string, number>> = {}, manifestationRates: Readonly<Record<string, number>> = {}) {
  if (clock.paused) throw new Error("Resume the campaign clock before advancing time.");
  if (!Number.isFinite(interval.amount) || interval.amount <= 0 ||
      (interval.unit === "rounds" && !Number.isSafeInteger(interval.amount))) {
    throw new Error("Enter a positive interval. Advance rounds in whole numbers.");
  }
  const timeAt = (delta: number): ClockReading => ({ ...clock.world, [interval.unit]: clock.world[interval.unit] + delta });
  const world = timeAt(interval.amount);
  const local = { ...clock.local };
  const positiveRate = (rate: number) => {
    if (!Number.isFinite(rate) || rate <= 0) throw new Error("Temporal rates must be finite and positive.");
    return rate;
  };
  if (!Number.isFinite(world[interval.unit])) throw new Error("The campaign time is outside the supported range.");
  for (const id of new Set([...Object.keys(local), ...Object.keys(localRates), ...instances.map(instance => instance.witchId)])) {
    const reading = local[id] ?? clock.world;
    const value = reading[interval.unit] + interval.amount * positiveRate(localRates[id] ?? 1);
    if (!Number.isFinite(value)) throw new Error("The local time is outside the supported range.");
    local[id] = { ...reading, [interval.unit]: value };
  }
  const updated = instances.map(instance => {
    if (instance.status !== "casting" && instance.status !== "active") return instance;
    const castingRate = positiveRate(localRates[instance.witchId] ?? 1);
    const manifestationRate = positiveRate(manifestationRates[instance.id] ?? 1);
    let worldAvailable = interval.amount;
    let next = { ...instance, temporalFactor: instance.status === "casting" ? castingRate : manifestationRate };
    if (next.status === "casting") {
      if (next.timing.casting.unit !== interval.unit) return next;
      const available = worldAvailable * castingRate;
      const needed = next.timing.casting.amount - next.castingElapsed;
      if (available < needed) return { ...next, castingElapsed: next.castingElapsed + available };
      next = manifested({ ...next, castingElapsed: next.timing.casting.amount }, timeAt(needed / castingRate));
      worldAvailable -= needed / castingRate;
    }
    const { duration } = next.timing;
    if (next.status !== "active") return next;
    next.temporalFactor = manifestationRate;
    const available = worldAvailable * manifestationRate;
    if (!Number.isFinite(available)) throw new Error("The manifestation time is outside the supported range.");
    if (duration === "unbounded") {
      return next.timing.casting.unit === interval.unit ? { ...next, manifestationElapsed: next.manifestationElapsed + available } : next;
    }
    const hasPeriodicInfluence = next.plannedState.some(state =>
      state.effect?.element === "vitality" || state.spatial !== undefined || state.temporal !== undefined);
    const continuousInfluence = hasPeriodicInfluence && next.inscription.temporalMode === "continuation";
    if (duration.unit !== interval.unit && !next.continuation && !next.creation?.continuous && !hasPeriodicInfluence) return next;
    const durationPerClockUnit = duration.unit === interval.unit ? 1
      : interval.unit === "rounds" ? SECONDS_PER_ROUND : 1 / SECONDS_PER_ROUND;
    const durationAvailable = available * durationPerClockUnit;
    const remaining = duration.amount - next.manifestationElapsed;
    const elapsed = Math.min(duration.amount, next.manifestationElapsed + durationAvailable);
    if (next.continuation) {
      const applications = completedApplications(secondsIn({ amount: elapsed, unit: duration.unit }), next.continuation.periodSeconds);
      if (applications !== next.applications) {
        const currentState = continuedManifestations(next.plannedState, next.continuation, applications,
          next.inscription.temporalMode ?? "persistence");
        next = { ...next, applications, currentState };
      }
    } else if (continuousInfluence) {
      next.applications = completedApplications(secondsIn({ amount: elapsed, unit: duration.unit }), SECONDS_PER_ROUND);
    }
    next = { ...next, manifestationElapsed: elapsed };
    next.physicalResult = recordedPhysicalStates(next);
    if (durationAvailable < remaining) return next;
    const endedAt = timeAt(interval.amount - (durationAvailable - remaining) / (manifestationRate * durationPerClockUnit));
    return { ...next, status: "completed" as const, endedAt, manifestationElapsed: duration.amount };
  });
  return { clock: { ...clock, world, local }, instances: updated };
}
