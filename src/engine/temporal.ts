export const temporalModes = ["persistence", "continuation"] as const;
export type TemporalMode = typeof temporalModes[number];
export type TimeUnit = "seconds" | "rounds";
export type TimeSpan = { amount: number; unit: TimeUnit };
export const SECONDS_PER_ROUND = 6;

export function temporalModeLabel(mode?: TemporalMode) {
  return mode === "continuation" ? "Continuous" : "Persistent";
}

export function secondsIn(span: TimeSpan) {
  return span.amount * (span.unit === "rounds" ? SECONDS_PER_ROUND : 1);
}

export const continuedTravel = (perApplication: number, completed: number) => perApplication * completed;

export function completedApplications(seconds: number, period: number) {
  return Math.floor((seconds + Number.EPSILON * Math.max(1, seconds)) / period);
}

const rounds = (amount: number): TimeSpan => ({ amount, unit: "rounds" });
const seconds = (amount: number): TimeSpan => ({ amount, unit: "seconds" });

// Existing duration stops, in their original units.
export const temporalLensStops = [
  ["Instantaneous", seconds(0)], ["1 round", rounds(1)], ["2 rounds", rounds(2)],
  ["3 rounds", rounds(3)], ["5 rounds", rounds(5)], ["1 minute", seconds(60)],
  ["5 minutes", seconds(300)], ["10 minutes", seconds(600)], ["30 minutes", seconds(1800)],
  ["1 hour", seconds(3600)], ["4 hours", seconds(14400)], ["8 hours", seconds(28800)], ["24 hours", seconds(86400)],
] as const;
