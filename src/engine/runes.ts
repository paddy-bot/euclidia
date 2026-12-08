import { DISPLACEMENT_FEET } from "./elementalLaws";
import { generateMatrixPoints } from "./geometry";

export interface RunePoint {
  x: number;
  y: number;
}

export type Stroke = RunePoint[];

export const RUNE_CATEGORIES = [
  "Element",
  "Modifier",
] as const;

export const ORIENTATION_MODES = [
  "Sensitive",
  "Independent",
] as const;

export type RuneCategory =
  typeof RUNE_CATEGORIES[number];

export type OrientationMode =
  typeof ORIENTATION_MODES[number];

export const ORIENTATION_LABELS: Record<OrientationMode, string> = {
  Sensitive: "Fixed Orientation",
  Independent: "Free Rotation",
};

export const RUNE_TIERS = ["Fundamental", "Great"] as const;

export interface Rune {
  id: string;
  name: string;
  description: string;
  category: RuneCategory;
  tier?: typeof RUNE_TIERS[number];
  intrinsicEnergy?: number;
  orientation: OrientationMode;
  diameter: number;
  strokes: Stroke[];
  temporalIndex: number;
  active: boolean;
  glowColor?: string;
  canGoNegative?: boolean;
}

const runeVertices = generateMatrixPoints(5);

export function runeVertexCategory(point: RunePoint): RuneCategory | undefined {
  const vertex = runeVertices.find(v => Math.hypot(v.x - point.x, v.y - point.y) < 1e-5);
  if (!vertex) return undefined;
  return vertex.id.startsWith("m") ? "Modifier" : "Element";
}

export function inferRuneCategory(strokes: Stroke[]): RuneCategory | undefined {
  let category: RuneCategory | undefined;
  for (const point of strokes.flat()) {
    const region = runeVertexCategory(point);
    if (!region || (category && region !== category)) return undefined;
    category = region;
  }
  return category;
}

export const ELEMENT_GLOW_COLORS: Record<string, string> = {
  fire: "#FF6847", heat: "#FF6847", water: "#4299FF", air: "#91D6A3",
  matter: "#B5A05A", light: "#FFE36B", dark: "#B36BFF", force: "#B8C5E8", ward: "#D9C996", psychic: "#BD79D8",
};
const CATEGORY_COLORS: Record<string, string> = {
  Element: "#79b8e8", Modifier: "#d7a86e",
};
const MODIFIER_COLORS: Record<string,string> = {amplify:'#FF9F43',attenuate:'#64C8F0',condense:'#D98CE8',disperse:'#75D6A0',projection:'#E8D49A',displacement:'#E8D49A'};
export function getGlowColor(rune: Partial<Rune>): string {
  const modifier=rune.category==='Modifier'?MODIFIER_COLORS[rune.name?.trim().toLowerCase()??'']:undefined;
  if(modifier)return modifier;
  if (typeof rune.glowColor === "string" && /^#[0-9a-f]{6}$/i.test(rune.glowColor)) return rune.glowColor;
  return (rune.category === "Element" ? ELEMENT_GLOW_COLORS[rune.name?.trim().toLowerCase() ?? ""] : undefined)
    ?? CATEGORY_COLORS[rune.category ?? "Element"] ?? "#87c9a1";
}

export const RUNE_STORAGE_KEY = "euclidia.sigils.v1";

export function isDisplacementRune(rune: Pick<Rune, "category" | "name">): boolean {
  return rune.category === "Modifier" && rune.name.trim().toLowerCase() === "displacement";
}

export const DISPLACEMENT_DESCRIPTION =
  `Each rune adds ${DISPLACEMENT_FEET} ft to the manifestation's origin offset or directed travel.`;

export function loadRunes(storage?: Pick<Storage, "getItem">): Rune[] {
  try {
    const saved = JSON.parse(
      (storage ?? localStorage).getItem(RUNE_STORAGE_KEY) ?? "[]"
    ) as Partial<Rune>[];

    return saved.map(rune => {
      const category = inferRuneCategory(rune.strokes ?? []) ?? (rune.category === "Modifier" ? "Modifier" : "Element");
      const name = rune.name?.trim().toLowerCase();
      return {
        description: "",
        temporalIndex: 0,
        active: false,
        ...rune,
        ...(category === "Modifier" && name === "projection" ? {name:"Displacement", description: DISPLACEMENT_DESCRIPTION} : {}),
        ...(category === "Modifier" && name === "displacement" ? { description: DISPLACEMENT_DESCRIPTION } : {}),
        ...(category === "Element" && ["earth", "materia"].includes(rune.name?.trim().toLowerCase() ?? "") ? {name:"Matter", description: rune.description && !["Manifests solid earthen matter, including soil and stone.", "Governs the creation and density of solid physical substances."].includes(rune.description) ? rune.description : "Governs the creation and manipulation of solid physical matter. Amplification increases its density, while attenuation produces lighter, less dense materials. Interactions with other elements allow for the transformation of matter into more complex substances, structures, and organic material."} : {}),
        ...(category === "Element" && rune.name?.trim().toLowerCase() === "fire" ? {name:"Heat", description:"Governs thermal energy, allowing heating and cooling through temperature manipulation."} : {}),
        ...(category === "Element" && rune.name?.trim().toLowerCase() === "force" &&
          (!rune.description || rune.description === "Governs movement and resistance to movement. It can impart motion, exert pressure, or create protective wards. Direction is chosen when casting.") ? {description:"Governs directed movement, pressure, and propulsion. Direction is chosen when casting."} : {}),
        ...(category === "Element" && rune.name?.trim().toLowerCase() === "psychic" && !rune.description ? {description:"Governs thought, perception, emotion, consciousness and mental influence."} : {}),
        orientation: rune.orientation === "Independent" ? "Independent" : "Sensitive",
        category,
      };
    }) as Rune[];
  } catch {
    return [];
  }
}

export function saveRune(rune: Rune) {
  const runes = loadRunes();

  const index = runes.findIndex(
    item => item.id === rune.id
  );

  if (index === -1) {
    runes.push(rune);
  } else {
    runes[index] = rune;
  }

  localStorage.setItem(
    RUNE_STORAGE_KEY,
    JSON.stringify(runes)
  );
}

export function deleteRune(id: string) {
  localStorage.setItem(
    RUNE_STORAGE_KEY,
    JSON.stringify(
      loadRunes().filter(rune => rune.id !== id)
    )
  );
}

export function setAllRunesActive(active: boolean) {
  localStorage.setItem(RUNE_STORAGE_KEY, JSON.stringify(
    loadRunes().map(rune => ({ ...rune, active }))
  ));
}
