import { MATRIX_CENTER } from "./geometry";
import type { Inscription } from "./inscription";
import { inscriptionKey, legacyInscriptionKey } from "./inscription";
import type { RegisteredSpell, Rule } from "./spellRecognition";
import { complexityIssue, GM_CASTING_LIMITS } from "./castingPolicy";

export function openRegisteredInscription(inscription: Inscription) {
  const parts = inscription.parts.map(part => {
    const sigil = part.sigil as typeof part.sigil & { id?: string; name?: string; notes?: string; temporalIndex?: number };
    return {
      id: part.id, x: part.x ?? MATRIX_CENTER, y: part.y ?? MATRIX_CENTER,
      sigil: {
        id: sigil.id ?? part.id, name: sigil.name ?? "Embedded sigil", notes: sigil.notes ?? "",
        diameter: sigil.diameter, strokes: sigil.strokes, temporalIndex: sigil.temporalIndex ?? 0,
      },
    };
  });
  const links = inscription.links.flatMap(link => {
    const a = { id: link.a.id, target: link.b.id };
    const b = { id: link.b.id, target: link.a.id };
    return [{ a, b, kind: link.kind === "synthesis" ? "synthesis" as const : "application" as const,
      ...(link.stage === undefined ? {} : { stage: link.stage }) }];
  });
  const family = inscription.family === "rectilinear" ? "rectilinear" as const : "radial" as const;
  return { parts, links, family, time: inscription.time, angle: inscription.angle, materialId: inscription.materialId,
    apertureConservation: inscription.apertureConservation ?? "area", temporalMode: inscription.temporalMode ?? "persistence" };
}

export function replaceRegisteredInscription(
  registry: RegisteredSpell[], id: string, originalKey: string, inscription: Inscription, facts: Rule[],
): RegisteredSpell[] {
  const issue = complexityIssue(inscription, GM_CASTING_LIMITS);
  if (issue) throw new Error(issue);
  const existing = registry.find(spell => spell.id === id);
  const previous = existing?.inscription;
  const matchesLegacyKey = previous && previous.apertureConservation !== "radius" && previous.temporalMode !== "continuation" && previous.links.every(link => link.stage === undefined) &&
    legacyInscriptionKey(previous) === originalKey;
  if (!previous || (inscriptionKey(previous) !== originalKey && inscriptionKey(previous, true) !== originalKey && !matchesLegacyKey)) {
    throw new Error("The registered inscription changed. Load it again before saving.");
  }
  const nextKey = inscriptionKey(inscription);
  if (registry.some(spell => spell.id !== id && spell.inscription && inscriptionKey(spell.inscription) === nextKey)) {
    throw new Error("That inscription already belongs to another registered spell.");
  }
  return registry.map(spell => spell.id === id ? { ...spell, inscription, facts } : spell);
}
