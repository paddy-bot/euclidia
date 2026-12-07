import { DEFAULT_CONNECTION_STAGE_LIMIT, MAX_CONNECTION_STAGE } from "../engine/inscription";

export const MATRIX_DIAMETERS = [
  5,
] as const;

export type MatrixDiameter =
  typeof MATRIX_DIAMETERS[number];

/* Game settings */

export interface GameSettings {
  affinityMultiplier: number;
  sigilCapacity: number;
  connectionStageLimit: number;
  matrixDiameter: MatrixDiameter;
  unrestrictedPractice: boolean;
  feetPerUnit: number;
  maxInk: number;
  allowGrimoire: boolean;
  allowSpellDuplication: boolean;
  allowReference: boolean;
  showDetailedSpellData: boolean;
}

/* Default game rules */

export const DEFAULT_GAME_SETTINGS: GameSettings = {
  affinityMultiplier: 1,
  sigilCapacity: 2,
  connectionStageLimit: DEFAULT_CONNECTION_STAGE_LIMIT,
  matrixDiameter: 5,
  unrestrictedPractice: false,
  feetPerUnit: 5,
  maxInk: 1000,
  allowGrimoire: true,
  allowSpellDuplication: false,
  allowReference: true,
  showDetailedSpellData: false,
};

/* Persistent storage */

const STORAGE_KEY = "euclidia.game.v1";

const LEGACY_STORAGE_KEY =
  "euclidia.appearance.v1";

/* Load game settings */

export function loadGameSettings(): GameSettings {
  try {
    const raw =
      localStorage.getItem(STORAGE_KEY) ??
      localStorage.getItem(LEGACY_STORAGE_KEY);

    if (!raw) {
      return { ...DEFAULT_GAME_SETTINGS };
    }

    const saved = JSON.parse(raw);

    return {
      affinityMultiplier: typeof saved.affinityMultiplier === "number" && Number.isFinite(saved.affinityMultiplier) ? Math.max(1,Math.min(2,saved.affinityMultiplier)) : 1,
      showDetailedSpellData: saved.showDetailedSpellData === true,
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
      connectionStageLimit: Number.isInteger(saved.connectionStageLimit)
        ? Math.max(1, Math.min(MAX_CONNECTION_STAGE, saved.connectionStageLimit))
        : DEFAULT_CONNECTION_STAGE_LIMIT,
      sigilCapacity: Number.isInteger(saved.sigilCapacity) ? Math.max(1,Math.min(7,saved.sigilCapacity)) : 2,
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
