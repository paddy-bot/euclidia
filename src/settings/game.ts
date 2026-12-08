import { DEFAULT_INK_BALANCE, type InkBalance } from "../engine/ink";
import { matterSpectrum, type MatterIdentity } from "../engine/materialAlchemy";
import type { ElementConstants } from "../engine/elementalLaws";
import { DEFAULT_INSTANT_SIGILS, GM_CONSTRUCTION_LIMITS, PLAYER_CASTING_LIMITS, normalizeInstantSigils, normalizePlayerStages } from "../engine/castingPolicy";

export const MATRIX_DIAMETERS = [
  5,
] as const;

export type MatrixDiameter =
  typeof MATRIX_DIAMETERS[number];

/* Game settings */

export interface GameSettings extends InkBalance {
  elementConstants: ElementConstants;
  materialDescriptions: Partial<Record<MatterIdentity, string>>;
  affinityMultiplier: number;
  instantSigilCapacity: number;
  playerConnectionStageLimit: number;
  gmSigilCapacity: number;
  gmConnectionStageLimit: number;
  matrixDiameter: MatrixDiameter;
  unrestrictedPractice: boolean;
  feetPerUnit: number;
  maxInk: number;
  allowGrimoire: boolean;
  allowSpellDuplication: boolean;
  allowReference: boolean;
  allowResurrection: boolean;
}

/* Default game rules */

export const DEFAULT_GAME_SETTINGS: GameSettings = {
  elementConstants: {},
  materialDescriptions: {},
  affinityMultiplier: 1,
  instantSigilCapacity: DEFAULT_INSTANT_SIGILS,
  playerConnectionStageLimit: PLAYER_CASTING_LIMITS.stages,
  gmSigilCapacity: GM_CONSTRUCTION_LIMITS.sigils,
  gmConnectionStageLimit: GM_CONSTRUCTION_LIMITS.stages,
  matrixDiameter: 5,
  unrestrictedPractice: false,
  feetPerUnit: 5,
  maxInk: 100,
  ...DEFAULT_INK_BALANCE,
  allowGrimoire: true,
  allowSpellDuplication: false,
  allowReference: true,
  allowResurrection: false,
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
      ? Object.fromEntries(Object.entries(constants).filter(([key, value]) =>
        typeof value === "number" && Number.isFinite(value) && (value >= 0 || key.startsWith("thermal.water.")))) as ElementConstants
      : {};
    return {
      elementConstants,
      materialDescriptions: Object.fromEntries(matterSpectrum.flatMap(material => {
        const text = saved.materialDescriptions?.[material];
        return typeof text === "string" && text.trim() ? [[material, text.trim()]] : [];
      })),
      affinityMultiplier: typeof saved.affinityMultiplier === "number" && Number.isFinite(saved.affinityMultiplier) ? Math.max(1,Math.min(2,saved.affinityMultiplier)) : 1,
      allowGrimoire: saved.allowGrimoire !== false,
      allowSpellDuplication: saved.allowSpellDuplication === true,
      allowReference: saved.allowReference !== false,
      allowResurrection: saved.allowResurrection === true,
      unrestrictedPractice: false,
      feetPerUnit: typeof saved.feetPerUnit === "number" && Number.isFinite(saved.feetPerUnit) && saved.feetPerUnit > 0 ? saved.feetPerUnit : 5,
      maxInk: Number.isFinite(saved.maxInk) && saved.maxInk >= 0 ? saved.maxInk : DEFAULT_GAME_SETTINGS.maxInk,
      durationMultiplier: Number.isInteger(saved.durationMultiplier) && saved.durationMultiplier >= 1 && saved.durationMultiplier <= 20
        ? saved.durationMultiplier : DEFAULT_INK_BALANCE.durationMultiplier,
      inkCostDivisor: Number.isInteger(saved.inkCostDivisor) && saved.inkCostDivisor >= 1 && saved.inkCostDivisor <= 100
        ? saved.inkCostDivisor : DEFAULT_INK_BALANCE.inkCostDivisor,
      matrixDiameter:
        MATRIX_DIAMETERS.includes(
          saved.matrixDiameter
        )
          ? saved.matrixDiameter
          : DEFAULT_GAME_SETTINGS.matrixDiameter,
      playerConnectionStageLimit: normalizePlayerStages(saved.playerConnectionStageLimit),
      gmSigilCapacity: Number.isInteger(saved.gmSigilCapacity)
        ? Math.max(1, Math.min(GM_CONSTRUCTION_LIMITS.sigils, saved.gmSigilCapacity)) : GM_CONSTRUCTION_LIMITS.sigils,
      gmConnectionStageLimit: Number.isInteger(saved.gmConnectionStageLimit)
        ? Math.max(1, Math.min(GM_CONSTRUCTION_LIMITS.stages, saved.gmConnectionStageLimit)) : GM_CONSTRUCTION_LIMITS.stages,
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
