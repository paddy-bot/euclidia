export interface RunePoint {
  x: number;
  y: number;
}

export type Stroke = RunePoint[];

export const RUNE_CATEGORIES = [
  "Element",
  "Modifier",
  "Structural",
  "Advanced",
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

export interface Rune {
  id: string;
  name: string;
  description: string;
  category: RuneCategory;
  orientation: OrientationMode;
  diameter: number;
  strokes: Stroke[];
  temporalIndex: number;
  active: boolean;
  glowColor?: string;
}

export const ELEMENT_GLOW_COLORS: Record<string, string> = {
  fire: "#FF6847", heat: "#FF6847", water: "#4299FF", air: "#91D6A3",
  matter: "#B5A05A", light: "#FFE36B", dark: "#B36BFF", force: "#B8C5E8", psychic: "#BD79D8",
};
const CATEGORY_COLORS: Record<string, string> = {
  Element: "#79b8e8", Modifier: "#d7a86e",
  Structural: "#87c9a1", Advanced: "#bb92e0",
};
const MODIFIER_COLORS: Record<string,string> = {amplify:'#FF9F43',attenuate:'#64C8F0',condense:'#D98CE8',disperse:'#75D6A0',projection:'#E8D49A',displacement:'#E8D49A'};
export function getGlowColor(rune: Partial<Rune>): string {
  const modifier=rune.category==='Modifier'?MODIFIER_COLORS[rune.name?.trim().toLowerCase()??'']:undefined;
  if(modifier)return modifier;
  if (typeof rune.glowColor === "string" && /^#[0-9a-f]{6}$/i.test(rune.glowColor)) return rune.glowColor;
  return (rune.category === "Element" ? ELEMENT_GLOW_COLORS[rune.name?.trim().toLowerCase() ?? ""] : undefined)
    ?? CATEGORY_COLORS[rune.category ?? "Element"] ?? "#87c9a1";
}

const STORAGE_KEY = "witchcraft.sigils.v1";

export function loadRunes(): Rune[] {
  try {
    const saved = JSON.parse(
      localStorage.getItem(STORAGE_KEY) ?? "[]"
    ) as Partial<Rune>[];

    return saved.map(rune => ({
      description: "",
      temporalIndex: 0,
      active: false,
      ...rune,
      ...(rune.category === "Modifier" && rune.name?.trim().toLowerCase() === "projection" ? {name:"Displacement", description:"Displaces the origin of a manifestation by 10 feet per rune."} : {}),
      ...(rune.category === "Element" && ["earth", "materia"].includes(rune.name?.trim().toLowerCase() ?? "") ? {name:"Matter", description: rune.description && !["Manifests solid earthen matter, including soil and stone.", "Governs the creation and density of solid physical substances."].includes(rune.description) ? rune.description : "Governs the creation and manipulation of solid physical matter. Amplification increases its density, while attenuation produces lighter, less dense materials. Interactions with other elements allow for the transformation of matter into more complex substances, structures, and organic material."} : {}),
      ...(rune.category === "Element" && rune.name?.trim().toLowerCase() === "fire" ? {name:"Heat", description:"Governs thermal energy, allowing heating and cooling through temperature manipulation."} : {}),
      ...(rune.category === "Element" && rune.name?.trim().toLowerCase() === "force" ? {description:"Governs movement and resistance to movement. It can impart motion, exert pressure, or create protective wards. Direction is chosen when casting."} : {}),
      ...(rune.category === "Element" && rune.name?.trim().toLowerCase() === "psychic" && !rune.description ? {description:"Governs thought, perception, emotion, consciousness and mental influence."} : {}),
      orientation: rune.orientation === "Independent" ? "Independent" : "Sensitive",
      category: RUNE_CATEGORIES.includes(
        rune.category as RuneCategory
      )
        ? rune.category
        : "Element",
    })) as Rune[];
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
    STORAGE_KEY,
    JSON.stringify(runes)
  );
}

export function deleteRune(id: string) {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(
      loadRunes().filter(rune => rune.id !== id)
    )
  );
}

export function setAllRunesActive(active: boolean) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(
    loadRunes().map(rune => ({ ...rune, active }))
  ));
}
