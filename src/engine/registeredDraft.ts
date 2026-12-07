import { MATRIX_CENTER } from "./geometry";
import type { Inscription } from "./inscription";
import { inscriptionKey } from "./inscription";
import type { RegisteredSpell, Rule } from "./spellRecognition";

export function openRegisteredInscription(inscription: Inscription) {
  const parts = inscription.parts.map(part => {
    const sigil = part.sigil as typeof part.sigil & { id?: string; name?: string; notes?: string };
    return {
      id: part.id, x: MATRIX_CENTER, y: MATRIX_CENTER,
      sigil: {
        id: sigil.id ?? part.id, name: sigil.name ?? "Embedded sigil", notes: sigil.notes ?? "",
        diameter: sigil.diameter, strokes: sigil.strokes, temporalIndex: 0,
      },
    };
  });
  const links = inscription.links.flatMap(link => {
    const a = { id: link.a.id, target: link.b.id };
    const b = { id: link.b.id, target: link.a.id };
    const directed = { a, b, kind: "application" as const };
    return link.kind === "synthesis" ? [directed, { ...directed, a: b, b: a }] : [directed];
  });
  const family = inscription.family === "rectilinear" ? "rectilinear" as const : "radial" as const;
  return { parts, links, family, time: inscription.time, angle: inscription.angle };
}

export function replaceRegisteredInscription(
  registry: RegisteredSpell[], id: string, originalKey: string, inscription: Inscription, facts: Rule[],
): RegisteredSpell[] {
  const existing = registry.find(spell => spell.id === id);
  if (!existing?.inscription || inscriptionKey(existing.inscription) !== originalKey) {
    throw new Error("The registered inscription changed. Load it again before saving.");
  }
  const nextKey = inscriptionKey(inscription);
  if (registry.some(spell => spell.id !== id && spell.inscription && inscriptionKey(spell.inscription) === nextKey)) {
    throw new Error("That inscription already belongs to another registered spell.");
  }
  return registry.map(spell => spell.id === id ? { ...spell, inscription, facts } : spell);
}
