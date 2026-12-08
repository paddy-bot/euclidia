import type { ThemeId } from "./themes";

import { THEMES } from "./themes";

export const MATRIX_THEMES = ["Classic", "Arcane", "Astral", "Runic", "Eclipse"] as const;
type MatrixTheme = (typeof MATRIX_THEMES)[number];

/* Personal appearance settings */

export interface AppearanceSettings {
  theme: ThemeId;
  matrixTheme: MatrixTheme;
  grid: "vertices" | "lines" | "both";
  circleWeight: number;
  annulus: number;
  ticks: boolean;
  axes: boolean;
  diamonds: boolean;
  lineWeight: number;
  glow: number;
  animate: boolean;
}

/* Default appearance */

export const DEFAULT_APPEARANCE: AppearanceSettings = {
  theme: "forest", matrixTheme: "Classic", grid: "vertices", circleWeight: 1, annulus: 16, ticks: true, axes: false, diamonds: false, lineWeight: 2.5, glow: 1, animate: true,
};

/* Persistent storage */

const STORAGE_KEY = "euclidia.appearance.v2";

const LEGACY_STORAGE_KEY =
  "euclidia.appearance.v1";

/* Load appearance settings */

export function loadAppearance(): AppearanceSettings {
  try {
    const raw =
      localStorage.getItem(STORAGE_KEY) ??
      localStorage.getItem(LEGACY_STORAGE_KEY);

    if (!raw) {
      return { ...DEFAULT_APPEARANCE };
    }

    const saved = JSON.parse(raw);
    if(saved.theme === "amethyst") saved.theme = "rose";

    const validTheme =
      typeof saved.theme === "string" &&
      Object.prototype.hasOwnProperty.call(
        THEMES,
        saved.theme
      );

    return {
      ...DEFAULT_APPEARANCE, ...saved, grid: "vertices", ticks: false, axes: false, diamonds: false, circleWeight: 1, annulus: 16,
      matrixTheme: MATRIX_THEMES.includes(saved.matrixTheme) ? saved.matrixTheme : DEFAULT_APPEARANCE.matrixTheme,
      theme: validTheme
        ? saved.theme
        : DEFAULT_APPEARANCE.theme,
    };
  } catch {
    return { ...DEFAULT_APPEARANCE };
  }
}

/* Save appearance settings */

export function saveAppearance(
  settings: AppearanceSettings
): void {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(settings)
  );
}
