export const MATRIX_DIAMETERS = [
  5,
] as const;

export type MatrixDiameter =
  typeof MATRIX_DIAMETERS[number];

export type GeometryMode = "exact";

/* Game settings */

export interface GameSettings {
  affinityMultiplier: number;
  sigilCapacity: number;
  matrixDiameter: MatrixDiameter;
  geometryMode: GeometryMode;
  unrestrictedPractice: boolean;
  feetPerUnit: number;
  allowGrimoire: boolean;
  allowReference: boolean;
  showDetailedSpellData: boolean;
}

/* Default game rules */

export const DEFAULT_GAME_SETTINGS: GameSettings = {
  affinityMultiplier: 1,
  sigilCapacity: 2,
  matrixDiameter: 5,
  geometryMode: "exact",
  unrestrictedPractice: false,
  feetPerUnit: 5,
  allowGrimoire: true,
  allowReference: true,
  showDetailedSpellData: false,
};

/* Persistent storage */

const STORAGE_KEY = "witchcraft.game.v1";

const LEGACY_STORAGE_KEY =
  "witchcraft.appearance.v1";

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
      allowReference: saved.allowReference !== false,
      unrestrictedPractice: false,
      feetPerUnit: typeof saved.feetPerUnit === "number" && Number.isFinite(saved.feetPerUnit) && saved.feetPerUnit > 0 ? saved.feetPerUnit : 5,
      matrixDiameter:
        MATRIX_DIAMETERS.includes(
          saved.matrixDiameter
        )
          ? saved.matrixDiameter
          : DEFAULT_GAME_SETTINGS.matrixDiameter,

      geometryMode: "exact",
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