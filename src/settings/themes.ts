
export type ThemeId =
  | "forest"
  | "rose"
  | "silver"
  | "charcoal"
  | "midnight"
  | "ember"
  | "parchment";

export interface Theme {
  id: ThemeId;
  name: string;
  pageBackground: string;
  matrixBackground: string;
  panelBackground: string;
  accent: string;
  textPrimary: string;
  textSecondary: string;
  border: string;
  colorScheme: "light" | "dark";
}

export const THEMES: Record<ThemeId, Theme> = {
  forest: {
    id: "forest",
    name: "Forest",
    pageBackground: "#171c18",
    matrixBackground: "#202521",
    panelBackground: "#242c26",
    accent: "#c9b27b",
    textPrimary: "#e5dcc5",
    textSecondary: "#9eaa9e",
    border: "#414b40",
    colorScheme: "dark",
  },

  rose: {id:"rose",name:"Rose",pageBackground:"#30202b",matrixBackground:"#3b2936",panelBackground:"#48313f",accent:"#e2b5cf",textPrimary:"#f3e3ed",textSecondary:"#c8a9bb",border:"#705064",colorScheme:"dark"},
  silver: {id:"silver",name:"Silver",pageBackground:"#34323f",matrixBackground:"#403e4c",panelBackground:"#4b4859",accent:"#d7c9a4",textPrimary:"#e5e2ec",textSecondary:"#bdb9ce",border:"#77738c",colorScheme:"dark"},

  charcoal: {
    id: "charcoal",
    name: "Charcoal",
    pageBackground: "#151617",
    matrixBackground: "#1c1e20",
    panelBackground: "#252729",
    accent: "#c9b27b",
    textPrimary: "#e5e2da",
    textSecondary: "#a6a6a6",
    border: "#414345",
    colorScheme: "dark",
  },

  midnight: {
    id: "midnight",
    name: "Midnight",
    pageBackground: "#121a23",
    matrixBackground: "#19232e",
    panelBackground: "#202e3b",
    accent: "#c0cddd",
    textPrimary: "#e1e9f0",
    textSecondary: "#9aafc2",
    border: "#384c60",
    colorScheme: "dark",
  },

  ember: {
    id: "ember",
    name: "Ember",
    pageBackground: "#211614",
    matrixBackground: "#2b1e1c",
    panelBackground: "#362522",
    accent: "#d6a078",
    textPrimary: "#f0dfd1",
    textSecondary: "#bfa394",
    border: "#5a3d35",
    colorScheme: "dark",
  },

  parchment: {
    id: "parchment",
    name: "Parchment",
    pageBackground: "#ded0b1",
    matrixBackground: "#e8dcc0",
    panelBackground: "#f0e5ce",
    accent: "#79603c",
    textPrimary: "#493a26",
    textSecondary: "#74634b",
    border: "#b9a582",
    colorScheme: "light",
  },
};

export const THEME_AFFINITY: Record<ThemeId,string> = {forest:"air",rose:"psychic",silver:"force",charcoal:"matter",midnight:"water",ember:"heat",parchment:"light"};

export const THEME_LIST = Object.values(THEMES);

export function applyTheme(themeId: ThemeId): void {
  const theme = THEMES[themeId];
  const root = document.documentElement;

  root.style.setProperty(
    "--page-background",
    theme.pageBackground
  );

  root.style.setProperty(
    "--matrix-background",
    theme.matrixBackground
  );

  root.style.setProperty(
    "--panel-background",
    theme.panelBackground
  );

  root.style.setProperty(
    "--matrix-accent",
    theme.accent
  );

  root.style.setProperty(
    "--text-primary",
    theme.textPrimary
  );

  root.style.setProperty(
    "--text-secondary",
    theme.textSecondary
  );

  root.style.setProperty(
    "--border-color",
    theme.border
  );

  root.style.colorScheme = theme.colorScheme;
  root.dataset.theme = theme.id;

  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", theme.pageBackground);
}
