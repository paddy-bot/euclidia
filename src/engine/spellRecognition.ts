import { loadInscriptionMaterials, type InscriptionMaterial } from "./inscriptionMaterials";
import { currentRuneJSON, isPermanentLibrary, readSavedLibrary, writeSavedLibraries } from "./runeRegistryClient";
import { bindSpell } from "./runeDependencies";
import { loadRunes } from "./runes";
import { evaluate } from "./evaluation";
import { recognizeRunes } from "./recognition";
import { loadGameSettings } from "../settings/game";
import { movementDistance, originDistance } from "./elementalLaws";
import {inscriptionKey,type Inscription} from "./inscription";
import {combatProfile} from "./combat";
import { resolveManifestationStates, unresolvedInteractions } from "./manifestationState";
import type {PatternContext} from './spellPatterns';
import { experiencedTime, spatialSchedule } from "./spatialInfluence";
export type Rule={label:string;key:string;value:string;op:'='|'>='|'<='|'>'};
export type DiscoveryAttribution = { proposalId: string; discoverers: string[]; date: string; interpretation: string };
export type RegisteredSpell={id:string;name:string;description:string;active:boolean;private?:boolean;rules:Rule[];facts?:Rule[];source?:"dm"|"player";submissionId?:string;discovery?:DiscoveryAttribution;dependencyReview?:string;interpretationReview?:string;inscription?:Inscription};
export const SPELL_REGISTRY_KEY='euclidia.spellRegistry.v1';
let registryCache: { records: string; runes: string; math: string; items: RegisteredSpell[] } | undefined;

export function loadRegistry(): RegisteredSpell[] {
 const records = readSavedLibrary(SPELL_REGISTRY_KEY) ?? "[]";
 const permanent = isPermanentLibrary(SPELL_REGISTRY_KEY);
 const settings = permanent ? loadGameSettings() : undefined;
 const runeSnapshot = currentRuneJSON();
 const materials = settings ? loadInscriptionMaterials() : [];
 const math = JSON.stringify(settings ? [settings.feetPerUnit, settings.elementConstants, materials] : null);
 if (records === registryCache?.records && runeSnapshot === registryCache.runes && math === registryCache.math) {
   return [...registryCache.items];
 }

 const items: RegisteredSpell[] = JSON.parse(records);
 const runes = settings ? loadRunes().map(rune => ({ ...rune, active: true })) : loadRunes().filter(rune => rune.active);
 const resolved = settings
   ? items.map(spell => ({ ...spell, facts: registeredFacts(spell, runes, settings, materials.find(material => material.id === spell.inscription?.materialId)?.affinities) }))
   : items.filter(spell => spell.active && !spell.private && !!spell.inscription && bindSpell(spell, runes).complete);
 registryCache = { records, runes: runeSnapshot, math, items: resolved };
 return [...resolved];
}
export async function saveRegistry(items: RegisteredSpell[]) { await writeSavedLibraries([{ key: SPELL_REGISTRY_KEY, after: JSON.stringify(items) }]); }
export function facts(c: PatternContext): Record<string, string> {
  const resolution = resolveManifestationStates(c);
  const effects = resolution.initial.map(state => state.effect);
  const combat = combatProfile(c, undefined, undefined, resolution);
  const result: Record<string, string> = {
    elements: effects.map(effect => effect.element).sort().join(" + "),
    connections: resolution.edges.map(link => `${effects[c.ids.indexOf(link.a.id)].element}${link.kind === "application" ? " → " : " ↔ "}${effects[c.ids.indexOf(link.b.id)].element}`).sort().join(", "),
    family: c.family, angle: String(c.angle), "aperture conservation": c.apertureConservation ?? "area",
    duration: String(c.duration ?? 0), origin: String(c.projection),
    travel: String(movementDistance(effects.filter(effect => effect.element === "force").reduce((sum, effect) => sum + effect.projection, 0))),
    effect: effects.map(effect => `${effect.element}:${effect.nature}`).sort().join(" + "),
    damage: combat.type, condition: combat.condition,
    "offensive power": String(combat.power), "defensive power": String(combat.defense),
    area: resolution.final.map(state => state.coverage.cells.length).sort((a, b) => a - b).join(", "),
  };
  for (const effect of effects) {
    if (effects.filter(other => other.element === effect.element).length === 1) {
      result[effect.element + " intensity"] = String(effect.intensity);
      result[effect.element + " energy"] = String(effect.energy);
    }
  }
  const space = resolution.remaining.flatMap(state => state.spatial ? [state.spatial.alteration] : []);
  if (space.length) {
    result["spatial alteration (ft)"] = space.join(", ");
    if ((c.duration ?? 0) > 0 && c.temporalMode === "continuation") {
      result["potential cumulative spatial alteration (ft)"] = space.map(alteration =>
        spatialSchedule(alteration, c.duration, c.temporalMode).cumulative ?? "Outside numerical precision").join(", ");
    }
  }
  const times = resolution.remaining.filter(state => state.effect.element === "time");
  if (times.length) {
    result["relative temporal rate"] = times.map(state => state.temporal?.rate ?? "Outside numerical precision").join(", ");
    if ((c.duration ?? 0) > 0) result["experienced time (seconds)"] = times.map(state =>
      experiencedTime(state.temporal?.rate, c.duration ?? 0) ?? "Outside numerical precision").join(", ");
  }
  const unresolved = unresolvedInteractions(resolution);
  if (unresolved.length) result["unresolved interactions"] = String(unresolved.length);
  return result;
}
export function candidateRules(c:PatternContext):Rule[]{return Object.entries(facts(c)).map(([key,value])=>({key,label:key,value,op:'='}))}
export function registeredFacts(
  spell: RegisteredSpell, runes: ReturnType<typeof loadRunes>, settings: Pick<ReturnType<typeof loadGameSettings>, "feetPerUnit" | "elementConstants">,
  materialAffinities?: InscriptionMaterial["affinities"],
) {
  const drawing = spell.inscription;
  if (!drawing || spell.dependencyReview) return spell.facts;
  const effects = drawing.parts.map(({ sigil }) => {
    const point = sigil as typeof sigil & { temporalIndex?: number };
    const recognition = recognizeRunes(sigil.strokes, runes, point.temporalIndex);
    return evaluate(recognition, sigil.strokes, point.temporalIndex ?? 0, sigil.diameter, settings.feetPerUnit,
      0, "", 1, settings.elementConstants);
  });
  if (effects.some(effect => effect.warnings.length)) return spell.facts;
  const links: PatternContext["links"] = drawing.links.flatMap(link => link.kind === "application" || link.kind === "synthesis"
    ? [{ ...link, kind: link.kind }] : []);
  return candidateRules({ ids: drawing.parts.map(part => part.id), effects, links,
    angle: drawing.angle, apertureConservation: drawing.apertureConservation, family: drawing.family,
    projection: originDistance(effects), duration: drawing.time, temporalMode: drawing.temporalMode, materialAffinities });
}
export function recognizeSpell(c:PatternContext, inscription:Inscription, includePrivate = false){if(c.effects.some(e=>e.warnings.length))return undefined;const signature=inscriptionKey(inscription);const matches=loadRegistry().filter(p=>p.active&&!p.dependencyReview&&(includePrivate||!p.private)&&p.inscription&&inscriptionKey(p.inscription)===signature);return matches.length===1?matches[0]:undefined}


export function findRegisteredNameConflict(spells: readonly RegisteredSpell[], name: string, editingId?: string) {
 const key = name.trim().toLowerCase();
 return spells.find(spell => spell.id !== editingId && spell.name.trim().toLowerCase() === key);
}
