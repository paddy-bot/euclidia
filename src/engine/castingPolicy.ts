import { connectionStage, MAX_CIRCLE_SIGILS, MAX_CONNECTION_STAGE, type Inscription } from "./inscription";

export const PLAYER_CASTING_LIMITS = { sigils: 5, stages: 3 } as const;
export const GM_CASTING_LIMITS = { sigils: MAX_CIRCLE_SIGILS, stages: MAX_CONNECTION_STAGE } as const;
export const GM_CONSTRUCTION_LIMITS = { sigils: 15, stages: MAX_CONNECTION_STAGE } as const;
export const DEFAULT_INSTANT_SIGILS = 2;

export type CastingMode = "lab" | "preparation" | "instant";
export type CastingLimits = { sigils: number; stages: number };
type Complexity = Pick<Inscription, "parts" | "links">;

export function normalizeInstantSigils(value: unknown): number {
  return typeof value === "number" && Number.isInteger(value)
    ? Math.max(1, Math.min(PLAYER_CASTING_LIMITS.sigils, value))
    : DEFAULT_INSTANT_SIGILS;
}

export function normalizePlayerStages(value: unknown): number {
  return typeof value === "number" && Number.isInteger(value)
    ? Math.max(1, Math.min(PLAYER_CASTING_LIMITS.stages, value))
    : PLAYER_CASTING_LIMITS.stages;
}

export function playerCastingLimits(stages?: number): CastingLimits {
  return { ...PLAYER_CASTING_LIMITS, stages: normalizePlayerStages(stages) };
}

export function castingLimits(role: "player" | "gm", mode: CastingMode, instantSigils?: number, stages?: number): CastingLimits {
  if (role === "gm") return GM_CASTING_LIMITS;
  const limits = playerCastingLimits(stages);
  return mode === "instant" ? { ...limits, sigils: normalizeInstantSigils(instantSigils) } : limits;
}

export function complexityIssue(inscription: Complexity, limits: CastingLimits): string | undefined {
  if (inscription.parts.length > limits.sigils) return `This inscription exceeds the limit of ${limits.sigils} sigils.`;
  if (inscription.links.some(link =>
    (link.stage !== undefined && (!Number.isInteger(link.stage) || link.stage < 0)) ||
    connectionStage(link) > limits.stages)) {
    return `Connections must use stages 1 through ${limits.stages}.`;
  }
}
