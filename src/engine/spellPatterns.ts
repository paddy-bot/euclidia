import type { ApertureConservation } from "./spellGeometry";
import { resolveWaterInteractions } from "./spellResolution";
import type { ElementEffect } from "./interpretation";
import type { InscriptionMaterial } from "./inscriptionMaterials";
import type { TemporalMode } from "./temporal";
export type SpellEdge = {
  a: { id: string };
  b: { id: string };
  kind: "synthesis" | "application";
  stage?: number;
};
export type PatternContext = {
  ids: string[];
  effects: ElementEffect[];
  links: SpellEdge[];
  angle: number;
  apertureConservation?: ApertureConservation;
  family: string;
  projection: number;
  duration?: number;
  temporalMode?: TemporalMode;
  materialAffinities?: InscriptionMaterial["affinities"];
};
export function prismatic(context: PatternContext, water = resolveWaterInteractions(context)) {
  return water.some(interaction => interaction.kind === "refract" && interaction.frozen);
}
