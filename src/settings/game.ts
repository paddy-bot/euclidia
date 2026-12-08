import type { ElementConstants } from "../engine/elementalLaws";
import { DEFAULT_INSTANT_SIGILS, PLAYER_CASTING_LIMITS, normalizeInstantSigils, normalizePlayerStages } from "../engine/castingPolicy";

export const MATRIX_DIAMETERS = [
  5,
] as const;

export type MatrixDiameter =
  typeof MATRIX_DIAMETERS[number];

/* Game settings */

export interface GameSettings {
  elementConstants: ElementConstants;
  affinityMultiplier: number;
  instantSigilCapacity: number;
  playerConnectionStageLimit: number;
  matrixDiameter: MatrixDiameter;
  unrestrictedPractice: boolean;
  feetPerUnit: number;
  maxInk: number;
  allowGrimoire: boolean;
  allowSpellDuplication: boolean;
  allowReference: boolean;
}

/* Default game rules */

export const DEFAULT_GAME_SETTINGS: GameSettings = {
  elementConstants: {},
  affinityMultiplier: 1,
  instantSigilCapacity: DEFAULT_INSTANT_SIGILS,
  playerConnectionStageLimit: PLAYER_CASTING_LIMITS.stages,
  matrixDiameter: 5,
  unrestrictedPractice: false,
  feetPerUnit: 5,
  maxInk: 1000,
  allowGrimoire: true,
  allowSpellDuplication: false,
  allowReference: true,
};

/* Persistent storage */

const STORAGE_KEY = "euclidia.game.v1";

const LEGACY_STORAGE_KEY =
  "euclidia.appearance.v1";

/* Load game settings */

export function loadGameSettings(storage: Pick<Storage, "getItem"> = localStorage): GameSettings {
  try {
    const raw =
      storage.getItem(STORAGE_KEY) ??
      storage.getItem(LEGACY_STORAGE_KEY);

    if (!raw) {
      return { ...DEFAULT_GAME_SETTINGS };
    }

    const saved = JSON.parse(raw);

    const constants = saved.elementConstants;
    const elementConstants = constants && typeof constants === "object" && !Array.isArray(constants)
      ? Object.fromEntries(Object.entries(constants).filter(([, value]) =>
        typeof value === "number" && Number.isFinite(value) && value >= 0)) as ElementConstants
      : {};
    return {
      elementConstants,
      affinityMultiplier: typeof saved.affinityMultiplier === "number" && Number.isFinite(saved.affinityMultiplier) ? Math.max(1,Math.min(2,saved.affinityMultiplier)) : 1,
      allowGrimoire: saved.allowGrimoire !== false,
      allowSpellDuplication: saved.allowSpellDuplication === true,
      allowReference: saved.allowReference !== false,
      unrestrictedPractice: false,
      feetPerUnit: typeof saved.feetPerUnit === "number" && Number.isFinite(saved.feetPerUnit) && saved.feetPerUnit > 0 ? saved.feetPerUnit : 5,
      maxInk: Number.isSafeInteger(saved.maxInk) && saved.maxInk >= 0 ? saved.maxInk : DEFAULT_GAME_SETTINGS.maxInk,
      matrixDiameter:
        MATRIX_DIAMETERS.includes(
          saved.matrixDiameter
        )
          ? saved.matrixDiameter
          : DEFAULT_GAME_SETTINGS.matrixDiameter,
      playerConnectionStageLimit: normalizePlayerStages(saved.playerConnectionStageLimit),
      instantSigilCapacity: normalizeInstantSigils(saved.instantSigilCapacity ?? saved.sigilCapacity),
    };
  } catch {
    return { ...DEFAULT_GAME_SETTINGS };
  }
}

/* Save game settings */

export function saveGameSettings(
  settings: GameSettings
): void {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(settings)
  );
}
