import { saturationLabel } from "../engine/saturation";
import MatrixOrnaments from "./MatrixOrnaments";
import { hexPolygon, hexWidth, wardHexBoundary } from "../engine/hexGrid";
import type { ElementConstants } from "../engine/elementalLaws";
import MatrixDrawing, { type DrawingMode } from "./MatrixDrawing";
import { SigilDrawing, SigilThumbnail } from "./SigilDrawing";
import CastingCircleHelp from "./CastingCircleHelp";
import { describeMatterProjectiles, resolveManifestation } from "../engine/manifestationDescription";
import { resolveRefractingCloak } from "../engine/spellResolution";
import { castInstantSpell, prepareSpell, wasDraftPrepared, withPreparedSpellLock, type PreparedSpell } from "../engine/preparedSpells";
import { castingCircleLayout } from "../engine/castingCircleLayout";
import SigilLibraryGroups from "./SigilLibraryGroups";

import { inscriptionKey, type Inscription } from "../engine/inscription";
import { castingLimits, complexityIssue, type CastingMode } from "../engine/castingPolicy";
import { openRegisteredInscription, replaceRegisteredInscription } from "../engine/registeredDraft";
import SpellPreview from "./SpellPreview";
import {RegistryEditor, SubmissionEditor} from "./SpellRegistry";
import {candidateRules,type Rule} from "../engine/spellRecognition";
import Lens from "./Lens";
import {spellInk} from "../engine/ink";
import {psychicNature,airAmountLabel,airNature,airVolumeLabel,elementalOutput,matterProperties, fmt,isSelfWard,originDistance,lightNature,movementDistance,matterEffect,matterMassLabel,thermalNature,wardDirectionCount,waterEffect} from "../engine/elementalLaws";
import { thermalColor } from "../engine/thermalColor";
import {loadRegistry, recognizeSpell, saveRegistry, type RegisteredSpell} from "../engine/spellRecognition";
import {connectedGroups,interpret} from "../engine/interpretation";
import {Fragment,useState,useRef,useEffect,useMemo} from "react";
import {formatDistance} from "../engine/gameplayScale";
import { ElementScaleFormulas, SpellThresholds } from "./CalculationTables";
import {manifestationHexes, manifestationOutlines, pooledManifestation} from "../engine/spellGeometry";
import { sigilFootprint, targetsMaterialByFootprint } from "../engine/sigilFootprint";
import {readLocal,type RecordedSigil} from "./PlayerBook";
import {generateMatrixPoints, getGridSpacing, MATRIX_CENTER, MATRIX_RADIUS, SIGIL_GRID_DISPLAY_SCALE, SPELL_TEMPORAL_RADIUS} from "../engine/geometry";
import {durations,evaluate} from "../engine/evaluation";
import {recognizeRunes} from "../engine/recognition";
import {loadRunes, type RunePoint} from "../engine/runes";
type Part={id:string;sigil:RecordedSigil;x:number;y:number};
type Port={id:string;target:string};
type RegisteredEdit = { id: string; name: string; originalKey: string };
type Link={a:Port;b:Port;kind:"synthesis"|"application";stage?:number};
const gold="var(--matrix-accent)";

type PreparedCastControls = {
  spell: PreparedSpell;
  busy: boolean;
  error?: string;
  onClose: () => void;
  onCast: () => void;
};

export default function SpellWorkshop({scope="practice",allowPreparation=false,allowSpellDuplication=false,onPreparedRegisteredSpell,onPreparedSpell,instantSigilCapacity,instantMaxInk=1000,onInstantCast,diameter=5,draftKey,preparedCast,preparedDrawing,onPreparedDrawingOpened,connectionStageLimit,elementConstants,feet=5,affinityElement="",affinityMultiplier=1}:{scope?:"practice"|"player"|"dm";allowPreparation?:boolean;allowSpellDuplication?:boolean;onPreparedRegisteredSpell?:()=>void;onPreparedSpell?:()=>void;instantSigilCapacity?:number;instantMaxInk?:number;onInstantCast?:(spell:PreparedSpell)=>void;diameter?:number;draftKey?:string;preparedCast?:PreparedCastControls;preparedDrawing?:Inscription;onPreparedDrawingOpened?:()=>void;connectionStageLimit?:number;elementConstants?:ElementConstants;feet?:number;affinityElement?:string;affinityMultiplier?:number}){
 const instant = instantSigilCapacity !== undefined;
 const inspectingPrepared = !!preparedCast;
 const compactCasting = instant || inspectingPrepared;
 const [arrayControls, setArrayControls] = useState<HTMLDivElement | null>(null);
 const [drawingSigil, setDrawingSigil] = useState<string | null>(null);
 const [instantError, setInstantError] = useState("");
 const [drawStart, setDrawStart] = useState<RunePoint | null>(null);
 const [drawMode, setDrawMode] = useState<DrawingMode>("draw");
 function finishSigil() {
   setDrawingSigil(null);
   setDrawStart(null);
   setDrawMode("draw");
 }
 function selectConnectionTool() {
   finishSigil();
   setMode("application");
   setPort(null);
 }
 const role = scope === "player" ? "player" : "gm";
 const prefix = `euclidia.${scope === "practice" ? "practice" : scope+"Workshop"}`;
 const [registration,setRegistration]=useState<{rules:Rule[];inscription:Inscription}|null>(null);
 const [saved,setSaved]=useState(()=>readLocal<RecordedSigil[]>(`${prefix}Sigils.v1`,[]));
 const [draft] = useState(() => {
   const empty = { id: crypto.randomUUID(), fromPrepared: false, registeredEdit: null as RegisteredEdit | null, parts: [] as Part[], links: [] as Link[],
     family: "radial" as "radial" | "rectilinear", time: 0, angle: 0 };
   if (preparedCast) return { ...empty, ...openRegisteredInscription(preparedCast.spell.inscription), fromPrepared: true };
   if (preparedDrawing && !complexityIssue(preparedDrawing, castingLimits(role, "lab", undefined, connectionStageLimit))) {
     return { ...empty, ...openRegisteredInscription(preparedDrawing), fromPrepared: true };
   }
   const stored = readLocal(draftKey ?? `${prefix}SpellDraft.v1`, empty);
   if (scope === "player" && stored.id) {
     try {
       if (wasDraftPrepared(localStorage, stored.id)) return empty;
     } catch { /* Keep the draft available if the Grimoire cannot be read. */ }
   }
   return { ...stored, id: stored.id ?? empty.id };
 });
 useEffect(() => {
   if (preparedDrawing) onPreparedDrawingOpened?.();
 }, [preparedDrawing, onPreparedDrawingOpened]);
 const [fromPrepared, setFromPrepared] = useState(draft.fromPrepared ?? false);
 const [draftId, setDraftId] = useState(draft.id);
 const [registeredEdit, setRegisteredEdit] = useState(draft.registeredEdit ?? null);
 const [library, setLibrary] = useState<"sigils" | "registered">("sigils");
 const [registered, setRegistered] = useState<RegisteredSpell[]>([]);
 const [replacementId, setReplacementId] = useState<string | null>(null);
 const [registryError, setRegistryError] = useState("");
 const [preparationName, setPreparationName] = useState<string | null>(null);
 const [preparationNotes, setPreparationNotes] = useState("");
 const [preparationMessage, setPreparationMessage] = useState("");
 const [preparationError, setPreparationError] = useState("");
 const saving = useRef(false);
 const [preparing, setPreparing] = useState(false);
 const [parts,setParts]=useState<Part[]>(()=>draft.parts.map(p=>({...p,sigil:draft.registeredEdit || draft.fromPrepared ? p.sigil : saved.find(s=>s.id===p.sigil.id)??p.sigil})));const [links,setLinks]=useState<Link[]>(()=>draft.links.flatMap(l=>l.kind==="application"?[l]:[{...l,kind:"application" as const},{...l,a:l.b,b:l.a,kind:"application" as const}]));const [port,setPort]=useState<Port|null>(null);
 const castingMode: CastingMode = instant ? "instant" : inspectingPrepared || preparationName !== null ? "preparation" : "lab";
 const limits = castingLimits(role, castingMode, instantSigilCapacity, connectionStageLimit);
 const capacity = limits.sigils;
 const stageLimit = limits.stages;
 const [family,setFamily]=useState<"radial"|"rectilinear">(draft.family);
 const [time,setTime]=useState(draft.time);const [angle,setAngle]=useState(draft.angle);const [mode,setMode]=useState<"application"|"erase">("application");
 
 const snapshot = useMemo(() => ({ draftId, fromPrepared, registeredEdit, parts, links, family, time, angle }),
   [draftId, fromPrepared, registeredEdit, parts, links, family, time, angle]);
 const history = useRef<{ undo: typeof snapshot[]; redo: typeof snapshot[] }>({ undo: [], redo: [] });

 function rememberEdit() {
   history.current.undo.push(snapshot);
   history.current.redo = [];
 }

 useEffect(() => {
   function key(event: KeyboardEvent) {
     if (event.target instanceof HTMLElement &&
       (event.target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(event.target.tagName) || event.target.closest("dialog"))) return;
     const letter = event.key.toLowerCase();
     if ((event.ctrlKey || event.metaKey) && !event.altKey && (letter === "z" || letter === "y")) {
       event.preventDefault();
       const redo = letter === "y" || event.shiftKey;
       const previous = history.current[redo ? "redo" : "undo"].pop();
       if (!previous) return;
       history.current[redo ? "undo" : "redo"].push(snapshot);
       setDraftId(previous.draftId);
       setFromPrepared(previous.fromPrepared);
       setRegisteredEdit(previous.registeredEdit);
       setParts(previous.parts);
       setDrawStart(null);
       if (drawingSigil && !previous.parts.some(part => part.id === drawingSigil)) {
         setDrawingSigil(null);
         setDrawMode("draw");
       }
       setLinks(previous.links);
       setFamily(previous.family);
       setTime(previous.time);
       setAngle(previous.angle);
       setPort(null);
       setReplacementId(null);
       setRegistration(null);
       setPreparationName(null);
       setRegistryError("");
       return;
     }
     if (drawingSigil) return;
     if (!event.ctrlKey && !event.metaKey && !event.altKey) {
       if (letter === "e") { setMode("erase"); setPort(null); }
       if (letter === "c" || letter === "a") { setMode("application"); setPort(null); }
     }
     if (event.key === "Escape") setPort(null);
   }
   window.addEventListener("keydown", key);
   return () => window.removeEventListener("keydown", key);
 }, [drawingSigil, snapshot]);
 const svg=useRef<SVGSVGElement>(null);const [runes,setRunes]=useState(loadRunes);
 const savedRecognition = useMemo(() => new Map(
   saved.map(sigil => [sigil, recognizeRunes(sigil.strokes, runes)] as const),
 ), [saved, runes]);
 const recognition = useMemo(() => {
   const results = new Map(savedRecognition);
   for (const { sigil } of parts) {
     results.set(sigil, savedRecognition.get(sigil) ?? recognizeRunes(sigil.strokes, runes));
   }
   return results;
 }, [savedRecognition, parts, runes]);
 useEffect(()=>{if(inspectingPrepared)return;try{localStorage.setItem(draftKey ?? `${prefix}SpellDraft.v1`,JSON.stringify({id:draftId,fromPrepared,registeredEdit,parts,links,family,time,angle}));}catch{}},[inspectingPrepared,prefix,draftKey,draftId,fromPrepared,registeredEdit,parts,links,family,time,angle]);
 const recognized=(s:RecordedSigil)=>recognition.get(s)!;
 const n=parts.length;
 const {positioned,radius,outer,endpoint,route}=castingCircleLayout(parts);
 const drawingSlot = positioned.find(part => part.id === drawingSigil);
 const drawingScale = radius / MATRIX_RADIUS * SIGIL_GRID_DISPLAY_SCALE;
 const shape = angle === 0 ? "Point" : angle === 360 ? "Hex area" : "Directional hex area";
 function add(sigil: RecordedSigil) {
   if (replacementId) {
     rememberEdit();
     setParts(current => current.map(part => part.id === replacementId ? { ...part, sigil } : part));
     setReplacementId(null);
   } else if (parts.length < capacity) {
     rememberEdit();
     const partId = crypto.randomUUID();
     setParts(current => [...current, { id: partId, sigil, x: 220, y: 220 }]);
     setPort(null);
     return partId;
   }
 }

 function remove(id: string) {
   rememberEdit();
   setParts(current => current.filter(part => part.id !== id));
   setLinks(current => current.filter(link => link.a.id !== id && link.b.id !== id));
   setPort(null);
   setReplacementId(null);
   setRegistration(null);
   setPreparationName(null);
   setRegistryError("");
 }
 const neighbors=(id:string,target:string)=>id!==target&&parts.some(p=>p.id===id)&&parts.some(p=>p.id===target)&&!(n===7&&parts.findIndex(p=>p.id===id)!==6&&parts.findIndex(p=>p.id===target)!==6&&!outer(id,target));
 function connect(p:Port){if(mode==='erase')return;if(!port){setPort(p);return;}if(port.id===p.target&&port.target===p.id){const kind=mode;if(!links.some(q=>q.a.id===port.id&&q.b.id===p.id)){rememberEdit();setLinks(l=>[...l.filter(q=>!(q.a.id===port.id&&q.b.id===p.id)),{a:port,b:p,kind,stage:0}]);}setPort(null);}else setPort(p);}
 const visibleLinks = links.filter(({ a, b }) =>
   a.id !== b.id && parts.some(part => part.id === a.id) && parts.some(part => part.id === b.id)
 );



 const effects=useMemo(()=>{const base=parts.map(p=>evaluate(recognition.get(p.sigil)!,p.sigil.strokes,0,p.sigil.diameter,feet,0,"",1,elementConstants));const pure=base.length>0&&base.every(e=>e.element===affinityElement&&!e.warnings.length);return parts.map(p=>evaluate(recognition.get(p.sigil)!,p.sigil.strokes,0,p.sigil.diameter,feet,0,pure?affinityElement:"",affinityMultiplier,elementConstants));},[parts,recognition,feet,affinityElement,affinityMultiplier,elementConstants]);
 const ink=spellInk({ parts, links: visibleLinks, angle, time, family }, effects.map(effect => effect.ink));

 const renderGeometry = (effect: typeof effects[number], groupProjection: number,
   overlays: readonly (typeof effects[number] & { footprintHexCount?: number })[] = [effect], travel = 0, targetsByTouch = false) => {
   const projection = groupProjection + travel;
   const step = 5;
   const originColumn = Math.round(projection / step);
   const halfAngle = angle * Math.PI / 360;
   const hasWard = overlays.some(overlay => overlay.element === "ward");
   const wardDirections = wardDirectionCount(angle);
   const footprints = overlays.map(overlay => {
     const hexes = overlay.footprintHexCount ?? sigilFootprint(overlay.spread, overlay.element).hexCount;
     const cells = manifestationHexes(Math.max(1, hexes), overlay.element === "ward" ? 360 : angle);
     const column = overlay.element === "ward"
       ? (movementDistance(overlay.projection) + travel) / step : originColumn;
     return { overlay, hexes, cells, column };
   });
   const affected = footprints.flatMap(footprint => footprint.cells);
   const columns = footprints.flatMap(({ cells, column }) => cells.map(({ q, r }) => column + q + r / 2));
   const left = Math.min(0, originColumn, ...columns) - 1;
   const right = Math.max(0, originColumn, ...columns) + 1;
   const rows = Math.max(...affected.map(({ r }) => Math.abs(r))) + 1;
   const scale = Math.min(210 / (right - left + 1), 84 / (rows * 1.5 / hexWidth + 1));
   const hexSize = scale / hexWidth;
   const x = (column: number) => 120 + (column - (left + right) / 2) * scale;
   const y = (row: number) => 92 + 1.5 * row * hexSize;
   const originX = x(originColumn);
   const transform = (q: number, r: number) => `translate(${x(q + r / 2)} ${y(r)}) scale(${hexSize})`;
   const cells: { q: number; r: number; key: string }[] = [];
   if (scale >= 3) {
     for (let r = -rows; r <= rows; r++) {
       for (let q = Math.ceil(left - r / 2); q <= Math.floor(right - r / 2); q++) {
         cells.push({ q, r, key: `${q}:${r}` });
       }
     }
   }
   const hexes = Math.max(...footprints.map(footprint => footprint.hexes));
   const coverageLabel = `${wardDirections} ${wardDirections === 1 ? "direction" : "directions"} covered`;
   const touch = projection === 0 && !hexes;
   const apertureRadius = Math.max(10, Math.min(22, hexSize * 0.8));
   const apertureX = apertureRadius * Math.cos(halfAngle);
   const apertureY = apertureRadius * Math.sin(halfAngle);
   const viewHalfWidth = Math.max(
     (right - left + 1) * scale / 2,
     Math.abs(x(0) - 120) + 14,
     Math.abs(originX - 120) + (angle > 0 && !hasWard ? apertureRadius : 0),
   ) + 6;
   const viewHalfHeight = Math.max(31, (1.5 * rows + 1) * hexSize);
   const viewTop = y(0) - viewHalfHeight - 5;
   const captionY = y(0) + viewHalfHeight + 11;
   const scaleLabelY = captionY + (hasWard || angle > 0 ? 11 : 0);
   const miles = projection >= 5280;
   const fmtDistance = (distance: number) => formatDistance(distance, miles);
   const description = effect.element === "ward"
     ? !hexes
       ? isSelfWard(angle, groupProjection, travel) ? "A mental ward on the caster"
         : projection === 0 ? "A directional ward on the caster" : "A ward at the destination"
       : wardDirections === 6 ? "An enclosing ward along the hex perimeter" : "Ward on the affected hexes"
     : hexes ? `Affects ${hexes} ${hexes === 1 ? "hex" : "hexes"}`
       : touch ? (targetsByTouch ? "Affects the touched target" : "Affects the caster") : "Affects the destination";

   return <>
     <svg viewBox={`${120 - viewHalfWidth} ${viewTop} ${2 * viewHalfWidth} ${scaleLabelY + 5 - viewTop}`}
       width="100%" style={{ display: "block", maxHeight: hasWard ? 480 : 560 }} role="img"
       aria-label={`Manifestation hex grid, ${hasWard ? coverageLabel : `${angle} degree aperture`}, ${hexes ? `${hexes} affected hexes` : "point effect"}`}>
       <g fill="none" stroke={gold} strokeWidth=".5" opacity=".25">
         {cells.map(({ q, r, key }) => <polygon key={key} points={hexPolygon} transform={transform(q, r)} vectorEffect="non-scaling-stroke" />)}
       </g>
       {footprints.sort((a, b) => b.hexes - a.hexes).map(({ overlay, hexes, cells: footprint, column }, index) => {
         if (overlay.element === "ward" && hexes > 0) {
           const boundary = wardHexBoundary(footprint, wardDirections);
           return boundary.length > 1 && <polyline key={index} points={boundary.map(point => point.join(",")).join(" ")}
             transform={`translate(${x(column)} ${y(0)}) scale(${hexSize})`} fill="none"
             stroke={overlay.color} strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />;
         }
         return <g key={index} stroke={overlay.color}>
           {footprint.map(({ q, r }) => {
             const key = `${q}:${r}`;
             const position = transform(q + column, r);
             return hexes ? <polygon key={key} points={hexPolygon} transform={position}
               fill={overlay.color} fillOpacity=".18" strokeWidth="1" vectorEffect="non-scaling-stroke" /> : null;
           })}
         </g>;
       })}
       {groupProjection > 0 && <path d={`M${x(0)} 92H${x(groupProjection / step)}`} stroke={gold} strokeDasharray="4 3" />}
       {travel > 0 && <path d={`M${x(groupProjection / step)} 92H${originX}m-6 -4l6 4l-6 4`} stroke={gold} fill="none" />}
       {angle > 0 && !hasWard && <g transform={`translate(${originX} 92)`} stroke={gold} fill="none" strokeDasharray="3 2">
         {angle === 360
           ? <circle r={apertureRadius} />
           : <path d={`M0 0L${apertureX} ${-apertureY}A${apertureRadius} ${apertureRadius} 0 ${angle > 180 ? 1 : 0} 1 ${apertureX} ${apertureY}Z`} />}
       </g>}
       <circle cx={x(0)} cy={92} r="3" fill={gold} />
       {footprints.map(({ overlay, column }, index) =>
         <circle key={index} cx={x(column)} cy={92} r="2" fill={overlay.color} />)}
       <g fill="var(--text-secondary)" fontSize="8" textAnchor="middle">
         <text x="120" y={scaleLabelY}>{fmtDistance(step)} per hex &middot; overhead view</text>
         <text x={x(0)} y={projection === 0 && angle > 0 ? 62 : 86}>Caster</text>
         {!hasWard && angle > 0 && <text x="120" y={captionY}>{angle}° aperture</text>}
         {hasWard && <text x="120" y={captionY}>{coverageLabel}</text>}
       </g>
     </svg>
     <p><strong>{description}</strong></p>
     {groupProjection > 0 && <p>Origin displaced {fmtDistance(groupProjection)} from caster.</p>}
     {travel > 0 && <p>Travel distance: {fmtDistance(travel)} (direction chosen at casting).</p>}
   </>;
 };
 const groups=connectedGroups(parts.map(p=>p.id),visibleLinks);
 const circleContext = { ids: parts.map(part => part.id), effects, links: visibleLinks, angle, family, projection: originDistance(effects), duration: time };
 const circleInscription = { parts: positioned, links: visibleLinks, family, time, angle };
 const restriction = complexityIssue({ parts, links }, limits);
 const preparedChanged = inspectingPrepared && JSON.stringify({ parts, links, family, time, angle }) !==
   JSON.stringify({ parts: draft.parts, links: draft.links, family: draft.family, time: draft.time, angle: draft.angle });
 const registeredCircle = parts.length ? recognizeSpell(circleContext, circleInscription) : undefined;
 const projectileDescription = groups.length > 1 ? describeMatterProjectiles(circleContext) : undefined;
 const geometryIssue = effects.flatMap((effect, index) =>
   effect.warnings.map(warning => `Sigil ${index + 1} (${parts[index].sigil.name}): ${warning}`)
 ).join(" ");
 const saturationIssues = effects.flatMap((effect, index) => effect.saturation.totalExcess > 0
   ? [{ id: parts[index].id, message: `Sigil ${index + 1} (${parts[index].sigil.name}): ${saturationLabel(effect.saturation)}` }]
   : []);
 const validCircle = !restriction && parts.length > 0 && !effects.some(effect => effect.warnings.length);
 const canRegisterCircle = import.meta.env.MODE !== "player" && scope !== "practice" &&
   !registeredEdit && !registeredCircle && validCircle;
 const canRegisterVariant = scope === "dm" && !!registeredEdit && !registeredCircle && validCircle &&
   inscriptionKey(circleInscription) !== registeredEdit.originalKey;
 const cloak = resolveRefractingCloak(circleContext);
 const canPrepare = allowPreparation && (!fromPrepared || allowSpellDuplication) && scope === "player" && parts.length > 0 &&
   !restriction && !effects.some(effect => effect.warnings.length);

 function startRegistration() {
   setRegistration({ rules: candidateRules(circleContext), inscription: circleInscription });
 }

 function clearDraft() {
   setDraftId(crypto.randomUUID());
   setFromPrepared(false);
   setRegisteredEdit(null);
   setReplacementId(null);
   setRegistryError("");
   setParts([]);
   setLinks([]);
   setPort(null);
   setTime(0);
   setAngle(0);
   setPreparationName(null);
   setPreparationError("");
   setRegistration(null);
 }

 function loadRegistered(spell: RegisteredSpell) {
   if (!spell.inscription) return;
   const opened = openRegisteredInscription(spell.inscription);
   clearDraft();
   history.current = { undo: [], redo: [] };
   setRegisteredEdit({ id: spell.id, name: spell.name, originalKey: inscriptionKey(spell.inscription) });
   setParts(opened.parts);
   setLinks(opened.links);
   setFamily(opened.family);
   setTime(opened.time);
   setAngle(opened.angle);
   setMode("application");
   setLibrary("sigils");
 }

 function saveRegistryUpdate() {
   if (!registeredEdit || restriction || !parts.length || effects.some(effect => effect.warnings.length)) return;
   const ids = parts.map(part => part.id);
   const projection = originDistance(effects);
   const facts = candidateRules({ ids, effects, links: visibleLinks, angle, family, projection, duration: time });
   const inscription = { parts: positioned, links: visibleLinks, family, time, angle };
   setRegistryError("");
   try {
     const updated = replaceRegisteredInscription(loadRegistry(), registeredEdit.id, registeredEdit.originalKey, inscription, facts);
     saveRegistry(updated);
     history.current = { undo: [], redo: [] };
     setRegisteredEdit({ ...registeredEdit, originalKey: inscriptionKey(inscription) });
     setRegistered(updated);
   } catch (error) {
     setRegistryError(error instanceof Error ? error.message : "Could not update the registered spell.");
   }
 }

 function describeCast(registeredSpell?: RegisteredSpell) {
   const manifestations = groups.map(ids => {
     const es = ids.map(id => effects[parts.findIndex(part => part.id === id)]);
     const edges = visibleLinks.filter(link => ids.includes(link.a.id) && ids.includes(link.b.id));
     const projection = originDistance(es);
     const { combat, description, invisibility } = resolveManifestation({ ids, effects: es, links: edges, angle, family, projection, duration: time });
     const results = interpret(es, ids, edges).results;
     const effectName = combat.mental ? "Mental Ward" : results.map(result => result.name).join(" \u00b7 ") || es.map(effect => effect.nature).join(" \u00b7 ");
     const rawPower = Math.max(combat.power, combat.healing);
     const damageType = combat.power >= combat.healing && combat.type ? ` · ${combat.type}` : "";
     const power = rawPower > 0 ? `Power: ${Math.max(1, Math.round(rawPower))}${damageType}` : "";
     const defense = combat.wardPower > 0 ? `Defensive Power: ${fmt(combat.defense)}` : "";
     const pooled = pooledManifestation(es, ids, edges);
     const quantities = invisibility ? [] : (pooled ? [pooled] : es).flatMap(effect => {
       if (effect.element === "water") return [elementalOutput(effect)];
       if (effect.element === "matter") return [`${fmt(matterProperties(effect).mass)} lb matter`];
       if (effect.element === "air") return [airVolumeLabel(effect.energy)];
       if (effect.element === "light") return [`${fmt(Math.abs(effect.energy) * 100)} lumens ${effect.energy < 0 ? "suppressed" : "generated"}`];
       return [];
     });
     return [registeredSpell || projectileDescription ? "" : description || effectName, ...quantities, power, defense, combat.condition,
       projection > 0 ? `Origin ${fmt(projection)} ft away` : "",
       combat.movement > 0 ? `Travel ${fmt(combat.movement)} ft` : ""].filter(Boolean).join(" · ");
   });
   return manifestations;
 }

 async function activateInstantSpell() {
   if (!instant || !parts.length || saving.current) return;
   setInstantError("");
   const issue = complexityIssue(circleInscription, limits);
   if (issue || effects.some(effect => effect.warnings.length)) {
     setInstantError(issue ?? geometryIssue);
     return;
   }
   saving.current = true;
   setPreparing(true);
   try {
     const spell = {
       id: crypto.randomUUID(),
       name: registeredCircle?.name ?? "Instant Spell",
       inscription: circleInscription,
       strokeColors: Object.fromEntries(parts.map(part => [part.id, recognized(part.sigil).strokeColors])),
       manifestations: registeredCircle?.description ? [registeredCircle.description] : [projectileDescription, ...describeCast()].filter((line): line is string => !!line),
       inkCost: ink,
     };
     await withPreparedSpellLock(() => castInstantSpell(localStorage, spell, instantMaxInk, capacity, stageLimit));
     finishSigil();
     clearDraft();
     if (draftKey) { try { localStorage.removeItem(draftKey); } catch { /* The cast has already been recorded. */ } }
     onInstantCast?.(spell);
   } catch (error) {
     setInstantError(error instanceof Error ? error.message : "Could not cast the inscription.");
   } finally {
     saving.current = false;
     setPreparing(false);
   }
 }

 async function savePreparation(registeredSpell?: RegisteredSpell) {
   const name = (registeredSpell?.name ?? preparationName)?.trim();
   if (!canPrepare || !name || saving.current) return;
   saving.current = true;
   setPreparing(true);
   setPreparationError("");
   setPreparationMessage("");
   const inscription = { parts: positioned, links: visibleLinks, family, time, angle };
   const strokeColors = Object.fromEntries(parts.map(part => [part.id, recognized(part.sigil).strokeColors]));
   const authoredDescription = registeredSpell?.description.trim();
   const manifestations = describeCast(registeredSpell);
   try {
     await withPreparedSpellLock(() => prepareSpell(localStorage, draftId, {
       id: crypto.randomUUID(), name, inscription, strokeColors,
       manifestations: [registeredSpell ? authoredDescription : projectileDescription, ...manifestations].filter((line): line is string => !!line),
       inkCost: ink,
       ...(!registeredSpell && preparationNotes.trim() ? { notes: preparationNotes.trim() } : {}),
     }));
     clearDraft();
     setPreparationMessage(`${name} saved to your Grimoire.`);
     onPreparedSpell?.();
     if (registeredSpell) onPreparedRegisteredSpell?.();
   } catch (error) {
     setPreparationError(error instanceof Error ? error.message : "Could not save the prepared spell.");
   } finally {
     saving.current = false;
     setPreparing(false);
   }
 }
 const conditionSentences: Record<string, string> = {
   "Harmless spectral illumination": "The shimmering colors are harmless.",
   "Blinded while exposed": "Creatures are blinded while exposed.",
   Blinded: "The spell blinds affected creatures.",
   Obscured: "The spell obscures the affected area.",
   Prone: "Affected creatures are knocked prone.",
   "Forced movement": "The spell pushes affected targets.",
   "Potential difficult terrain": "The affected area may become difficult terrain.",
 };
 const preview=<>{groups.map((ids,i)=>{const members=ids.map(id=>parts.findIndex(p=>p.id===id));const es=members.map(j=>effects[j]);const p=originDistance(es);const edges=visibleLinks.filter(l=>ids.includes(l.a.id)&&ids.includes(l.b.id));const context={ids,effects:es,links:edges,angle,family,projection:p,duration:time};const {combat,description,invisibility,thermalTitle,prismaticWard,finalTargets}=resolveManifestation(context);const pooledEffect = pooledManifestation(es, ids, edges);const generatedTitle = invisibility ? "Invisibility" : prismaticWard ? "Prismatic Wall" : thermalTitle || (combat.mental ? "Mental Ward"
   : interpret(es, ids, edges).results.map(result => result.name).join(", ")
     || [...new Set((pooledEffect ? [pooledEffect] : es).filter(effect => !effect.warnings.length).map(effect =>
       effect.element === "water" ? waterEffect(effect.energy) :
       effect.element === "matter" ? matterEffect(effect.energy) :
       effect.element === "air" ? airNature(effect.energy) :
       effect.element === "heat" ? thermalNature(effect.intensity) :
       effect.element === "psychic" ? psychicNature(effect.intensity) :
       effect.element === "light" ? lightNature(effect.intensity) : effect.nature))].filter(Boolean).join(", "));
   const title = registeredCircle ? i === 0 ? registeredCircle.name : undefined
     : i === 0 || !projectileDescription ? generatedTitle : undefined;
   const rawPower=Math.max(combat.power,combat.healing);const power = rawPower > 0 ? Math.max(1, Math.round(rawPower)) : 0;
   const combined = pooledEffect ? [pooledEffect] : es;
   const usesDirectDamageFormulas = combined.length === 1 && ["heat", "psychic"].includes(combined[0].element);
   const outlines = pooledEffect ? [{ ...pooledEffect, color: pooledEffect.element === "heat" ? thermalColor(pooledEffect.intensity) : pooledEffect.color }]
     : manifestationOutlines(es, ids, finalTargets);
   const geometryEffect = outlines.reduce((largest, effect) => effect.area > largest.area ? effect : largest);
   const previewOrigin = es.every(effect => effect.element === "ward")
     ? Math.max(...outlines.map(effect => movementDistance(effect.projection))) : p;
   const distance = previewOrigin + combat.movement;
   const targetsByTouch = distance === 0 && outlines.every(effect =>
     (effect.element === "light" && effect.spread <= 0) ||
     (targetsMaterialByFootprint(effect.element) && (pooledEffect?.footprintHexCount ?? sigilFootprint(effect.spread, effect.element).hexCount) === 0));
   const range = invisibility ? "Touch" : distance > 0 ? formatDistance(distance, distance >= 5280)
     : targetsByTouch ? "Touch" : outlines.every(effect => targetsMaterialByFootprint(effect.element)) ? "Caster's hex" : "Self";
   const gallons = combined.reduce((total, effect) =>
     total + (effect.element === "water" && !effect.warnings.length ? effect.energy : 0), 0);
   const waterVolume = fmt(gallons) + (gallons === 1 ? " gallon of water" : " gallons of water");
   const generatedDescription = gallons > 0 && !invisibility
     ? description === "You conjure water." || !description
       ? "You conjure " + waterVolume + "."
       : /\bwater\b/i.test(description)
         ? description.replace(/\bwater\b/i, waterVolume)
         : description + " The spell affects " + waterVolume + "."
     : description;
   const conditionProse = combat.condition.split("; ").map(condition => conditionSentences[condition]).filter(Boolean);
   const manifestationDescription = registeredCircle ? i === 0 ? registeredCircle.description.trim() : ""
     : projectileDescription ? i === 0 ? projectileDescription : ""
     : [generatedDescription, ...conditionProse].filter(Boolean).join(" ");
   const sigilCounts = new Map<string, number>();
   for (const member of members) {
     const name = parts[member].sigil.name;
     sigilCounts.set(name, (sigilCounts.get(name) ?? 0) + 1);
   }
   const sigilSummary = Array.from(sigilCounts, ([name, count]) =>
     count === 1 ? name : `${name} ×${count}`
   ).join(", ");
   return <div key={ids.join("-")} className="spell-math"><div className="spell-manifestation-text">
     <dl className="manifestation-summary">
       {title && <><dt>Name</dt><dd className="manifestation-name">
         <span className={registeredCircle ? "registered-spell-title" : undefined}>{title}</span>
         {registeredCircle && <span role="img" aria-label="Registered spell"> ★</span>}
       </dd></>}
       {i === 0 && <><dt>Ink cost</dt><dd>{ink.toFixed(2)} units</dd></>}
       <dt>Sigils</dt><dd>{sigilSummary}</dd>
       <dt>Duration</dt><dd>{durations[time]}</dd>
       <dt>Range</dt><dd>{range}</dd>
       {!invisibility && combined.filter(effect => effect.element === "air" && !effect.warnings.length).map((effect, index) =>
         <Fragment key={`air-${index}`}><dt>Volume</dt><dd>{airAmountLabel(effect.energy)}</dd>
           <dt>Effect</dt><dd>{airNature(effect.energy)}</dd></Fragment>)}
       {!invisibility && combined.filter(effect => effect.element === "matter" && !effect.warnings.length).map((effect, index) => {
         const { density } = matterProperties(effect);
         return <Fragment key={index}>
           <dt>Mass</dt><dd>{matterMassLabel(effect.energy)}</dd>
           <dt>Effect</dt><dd>{matterEffect(effect.energy)}</dd>
           {effect.energy > 0 && <><dt>Density</dt><dd>{fmt(density)} lb/ft³</dd></>}
         </Fragment>;
       })}
     </dl>
     {(power > 0 || usesDirectDamageFormulas) && <p>{usesDirectDamageFormulas || (combat.power >= combat.healing && combat.type) ? "Damage Power" : "Power"}: {power}{power > 0 && combat.power >= combat.healing && combat.type &&
       <>, {combat.type} damage</>}</p>}
     {combat.wardPower > 0 && <p>Defensive Power: {fmt(combat.defense)}</p>}
     {!invisibility && combined.filter(e => e.element === "light").map((e, j) =>
       <p key={j}>{fmt(Math.abs(e.energy) * 100) + (e.energy < 0 ? " lumens suppressed" : " lumens generated")}</p>)}
     {registeredCircle && gallons > 0 && !invisibility && <p>{waterVolume}</p>}
     {!invisibility && combined.filter(e => e.element === "water" && e.energy < 0).map((e, j) =>
       <p key={j}>{elementalOutput(e)}</p>)}
     {manifestationDescription && <p>{manifestationDescription}</p>}
</div><div className="spell-manifestation-geometry">{!invisibility && renderGeometry(geometryEffect, previewOrigin, outlines, combat.movement, targetsByTouch)}</div><details className="spell-manifestation-math calculations-disclosure"><summary>Calculations</summary>
 <div className="calculations-content">
   <SpellThresholds context={context} elementConstants={elementConstants} />
   {(pooledEffect ? [pooledEffect] : members.length === 1 ? es : []).map(effect => {
     if (usesDirectDamageFormulas) return <ElementScaleFormulas key={ids[0]} element={effect.element}
       net={effect.netAmplification} signed={effect.canGoNegative}
       energy={effect.sigilEnergy} spread={effect.spread} constant={effect.outputConstant}
       affinity={effect.affinity} intrinsicEnergy={effect.intrinsicEnergy} footprintHexCount={pooledEffect?.footprintHexCount} damagePower={power} />;
     const matter = effect.element === "matter" && effect.energy > 0 ? matterProperties(effect) : undefined;
     return <p key={ids[0]}>
       <strong>{pooledEffect ? "Combined manifestation" : sigilSummary}</strong><br />
       Energy = {fmt(effect.sigilEnergy)}<br />
       Spread = {fmt(effect.spread)}<br />
       {pooledEffect && <>Area of Effect = {fmt(pooledEffect.footprintHexCount)} hexes<br /></>}
       {effect.element === "ward"
         ? <>Power = Positive Energy = {fmt(Math.max(0, effect.sigilEnergy))}</>
         : effect.element === "water"
         ? <>Water volume = {elementalOutput(effect)}</>
         : effect.element === "air" ? <>Volume = {airAmountLabel(effect.energy)}<br />Effect = {airNature(effect.energy)}</>
         : effect.element === "matter" ? <>Mass = {matterMassLabel(effect.energy)}<br />
           Effect = {matterEffect(effect.energy)}
           {matter && <><br />Density = {fmt(matter.mass)} lb &divide; {fmt(matter.volume)} ft&sup3; = {fmt(matter.density)} lb/ft&sup3;</>}</>
         : <>Intensity = {fmt(effect.intensity)}<br />
           Elemental output = Energy &times; k = {fmt(effect.sigilEnergy)} &times; {fmt(effect.outputConstant)} = {fmt(effect.energy)}</>}
     </p>;
   })}
   {members.length > 1 && !pooledEffect && <p>
     <strong>Combined manifestation</strong><br />
     Area of Effect = {Math.max(...outlines.map(effect => sigilFootprint(effect.spread, effect.element).hexCount))} hexes<br />
     Range = {range}
   </p>}
   {combat.wardPower > 0 && <p>
     Defensive Power = Round(adjusted Ward intensity)<br />
     Round({fmt(combat.wardIntensity)}) = {fmt(combat.defense)}
   </p>}
   {!usesDirectDamageFormulas && power > 0 && <p>Power = max(1, Round({fmt(rawPower)})) = {power}</p>}
 </div></details></div>})}</>;
 return <div className={`rune-creator practice-page spell-workshop${compactCasting ? " instant-workshop" : ""}`} inert={preparing}>{!compactCasting && <aside className="rune-library workshop-library">
 {scope === "dm" && <nav className="workshop-library-switch" aria-label="Lab libraries">
   <button type="button" aria-pressed={library === "sigils"} onClick={() => setLibrary("sigils")}>Sigils</button>
   <button type="button" aria-pressed={library === "registered"} onClick={() => {
     setRegistered(loadRegistry());
     setLibrary("registered");
   }}>Registered Spells</button>
 </nav>}
 {library === "registered" ? <section className="library-group">
   {!registered.length && <p>No registered spells yet.</p>}
   {registered.map(spell => <div key={spell.id} className="workshop-sigil-card workshop-registered-spell">
     {spell.inscription && <SpellPreview drawing={spell.inscription} thumbnail />}
     <div><strong>{spell.name}</strong>{!spell.inscription && <small>No saved inscription</small>}</div>
     {spell.inscription && <div className="sigil-card-actions">
       <button type="button" aria-label={`Edit ${spell.name} in the Lab`} onClick={() => loadRegistered(spell)}>
         <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
           <path d="M12 20H21M16 4L20 8M4 16L16 4A2.8 2.8 0 0 1 20 8L8 20L3 21Z" />
         </svg>
       </button>
     </div>}
   </div>)}
 </section> : <section className="library-group">
   <SigilLibraryGroups scope={scope} onImport={() => {
     setSaved(readLocal(`${prefix}Sigils.v1`, [])); setRunes(loadRunes());
   }} onDeleteSigils={ids => {
     const key = `${prefix}Sigils.v1`;
     const next = readLocal<RecordedSigil[]>(key, []).filter(sigil => !ids.has(sigil.id));
     localStorage.setItem(key, JSON.stringify(next));
     setSaved(next);
   }} sigils={saved} runes={runes} recognize={recognized} renderCard={(sigil, result) => <div className="workshop-sigil-card" key={sigil.id}>
     <SigilThumbnail sigil={sigil} colors={result.strokeColors} />
     <div><strong>{sigil.name}</strong></div>
     <div className="sigil-card-actions">
       <button type="button" disabled={!replacementId && parts.length >= capacity} onClick={() => add(sigil)}
         aria-label={`${replacementId ? "Replace with" : "Add"} ${sigil.name}`}>{replacementId ? "Replace" : "+"}</button>
       {!replacementId && <button type="button" disabled={!parts.some(part => part.sigil.id === sigil.id)}
         onClick={() => { const last = [...parts].reverse().find(part => part.sigil.id === sigil.id); if (last) remove(last.id); }}
         aria-label={`Remove ${sigil.name} from spell`}>&minus;</button>}
     </div>
   </div>}>
   {replacementId && <p role="status">Choose a replacement for {parts.find(part => part.id === replacementId)?.sigil.name}.</p>}
   </SigilLibraryGroups>
 </section>}
 </aside>}<div className="rune-workspace" onClickCapture={event => {
   if (drawingSigil && event.target instanceof Element &&
     !event.target.closest("[data-active-sigil], .spell-toolbar-row, .sigil-array-actions")) finishSigil();
 }}><div className="spell-toolbar-row"><div className="rune-toolbar">{compactCasting && <button type="button" disabled={parts.length >= capacity} onClick={() => {
   const id = crypto.randomUUID();
   const partId = add({ id, name: `Sigil ${parts.length + 1}`, notes: "", diameter, strokes: [], temporalIndex: 0 });
   if (!partId) return;
   setDrawStart(null);
   setDrawMode("draw");
   setMode("application");
   setDrawingSigil(partId);
 }}>Draw Sigil</button>}
   <button type="button" className={!drawingSigil && mode === "application" ? "selected" : ""}
     onClick={selectConnectionTool} aria-label="Directional connection">→</button>
   <button type="button" className={(drawingSigil ? drawMode : mode) === "erase" ? "selected" : ""}
     onClick={() => {
       if (drawingSigil) {
         setDrawMode(current => current === "erase" ? "draw" : "erase");
         setDrawStart(null);
       } else {
         setMode("erase");
         setPort(null);
       }
     }}>Erase</button>
   <button type="button" onClick={() => {
     if (parts.length || links.length || time || angle || registeredEdit) rememberEdit();
     finishSigil();
     clearDraft();
     setPreparationMessage("");
   }}>Clear</button>
 </div><div className="rune-toolbar">{!compactCasting && <CastingCircleHelp topic="spell" runes={runes} elementConstants={elementConstants} />}{instant && <span className="grimoire-cast-cost">Cost: {ink.toFixed(2)}</span>}{preparedCast && <button type="button" aria-label="Close prepared spell" onClick={preparedCast.onClose}>&times;</button>}</div></div><section className="matrix-container"><svg ref={svg} viewBox="0 0 440 440" width="100%" style={{maxHeight:"65vh",touchAction:'none'}}>
 
 <defs></defs><circle cx="220" cy="220" r="195" fill="none" stroke={gold}/><MatrixOrnaments /> <Lens radius={162} value={angle} onChange={(value, firstChange)=>{if(firstChange) rememberEdit();setAngle(value)}} label="Aperture Lens" color={gold}/><Lens radius={SPELL_TEMPORAL_RADIUS} value={time*30} onChange={(value, firstChange)=>{if(firstChange) rememberEdit();setTime(value/30)}} label="Temporal Lens" thick color={gold}/>
 {!drawingSigil && visibleLinks.map(link => {
   const reciprocal = visibleLinks.some(other => other.a.id === link.b.id && other.b.id === link.a.id);
   const arrows = link.stage ?? 1;
   const { path, hitPath, arrowPath, crossbarPath } = route(link.a, link.b, arrows, reciprocal);
   function editConnection() {
     rememberEdit();
     setPort(null);
     setLinks(current => mode === "erase" ? current.filter(other => other !== link)
       : current.map(other => other === link ? { ...other, stage: arrows >= stageLimit ? 0 : arrows + 1 } : other));
   }
   return <g key={JSON.stringify([link.a.id, link.b.id])}>
     <path d={path} fill="none" stroke={gold} strokeWidth="1.8" pointerEvents="none" />
     <path d={arrowPath || crossbarPath} fill="none" stroke={gold} strokeWidth="1.6" pointerEvents="none" />
     <path d={hitPath} fill="none" stroke="transparent" strokeWidth="14" style={{cursor:"pointer"}}
       role="button" tabIndex={0} aria-label={`${mode === "erase" ? "Erase" : "Change stage of"} connection from ${parts.find(part => part.id === link.a.id)?.sigil.name} to ${parts.find(part => part.id === link.b.id)?.sigil.name}. Arrowheads: ${arrows}`}
       onClick={editConnection} onKeyDown={event => {
         if (event.key === "Enter" || event.key === " ") { event.preventDefault(); editConnection(); }
       }} />
   </g>;
 })}
 {port&&neighbors(port.id,port.target)&&<path d={route(port,{id:port.target,target:port.id}).path} fill="none" stroke={gold} strokeDasharray="4 3" pointerEvents="none"/>}
 {drawingSlot && <g data-active-sigil>
   <g transform={`translate(${drawingSlot.x} ${drawingSlot.y})`}>
     <SigilDrawing sigil={{ diameter: drawingSlot.sigil.diameter, strokes: [] }} colors={{}} radius={radius} />
     <g transform={`scale(${drawingScale}) translate(${-MATRIX_CENTER} ${-MATRIX_CENTER})`}>
       {generateMatrixPoints(drawingSlot.sigil.diameter).map(point => <circle key={point.id} cx={MATRIX_CENTER + point.x * getGridSpacing(drawingSlot.sigil.diameter)}
         cy={MATRIX_CENTER - point.y * getGridSpacing(drawingSlot.sigil.diameter)} r={2.4} fill={gold} pointerEvents="none" />)}
       <MatrixDrawing key={drawingSlot.id} arrayControls={arrayControls} diameter={drawingSlot.sigil.diameter} strokes={drawingSlot.sigil.strokes} mode={drawMode} start={drawStart}
         onStartChange={setDrawStart} onChange={strokes => setParts(current => current.map(part => part.id === drawingSlot.id ? { ...part, sigil: { ...part.sigil, strokes } } : part))} onStart={rememberEdit} />
     </g>
   </g>
 </g>}
 {positioned.filter(part => part.id !== drawingSigil).map(p=><g key={p.id}><g transform={`translate(${p.x} ${p.y})`}><circle r={radius} fill="transparent" stroke={replacementId === p.id ? gold : "none"} strokeDasharray="4 3"
   style={{cursor: mode === "erase" || registeredEdit || compactCasting ? "pointer" : "default"}}
   role={registeredEdit || compactCasting ? "button" : undefined} tabIndex={registeredEdit || (compactCasting && !drawingSigil) ? 0 : undefined}
   aria-label={registeredEdit ? `Select ${p.sigil.name} for replacement` : compactCasting ? `Edit ${p.sigil.name}` : undefined}
   aria-pressed={registeredEdit ? replacementId === p.id : undefined}
   onKeyDown={event => {
     if ((registeredEdit || compactCasting) && (event.key === "Enter" || event.key === " ")) {
       event.preventDefault();
       event.currentTarget.dispatchEvent(new MouseEvent("click", { bubbles: true }));
     }
   }}
   onClick={() => {
     if (mode === "erase") remove(p.id);
     else if (compactCasting) { setDrawMode("draw"); setDrawStart(null); setDrawingSigil(p.id); }
     else if (registeredEdit) setReplacementId(current => current === p.id ? null : p.id);
   }} /><g pointerEvents="none"><SigilDrawing sigil={p.sigil} colors={instant ? {} : recognized(p.sigil).strokeColors} radius={radius} glow={!instant} /></g></g>{!drawingSigil && positioned.filter(q=>neighbors(p.id,q.id)).map(q=>{const v={id:p.id,target:q.id},xy=endpoint(v);return <g key={q.id} role="button" tabIndex={0} aria-label={`Connection from ${p.sigil.name} toward ${q.sigil.name}`} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();connect(v)}}} onClick={()=>connect(v)} style={{cursor:'pointer'}}><circle cx={xy.x} cy={xy.y} r="6" fill="transparent"/><circle cx={xy.x} cy={xy.y} r={port?.id===p.id&&port.target===q.id?4:2.5} fill={gold}/></g>})}</g>)}
 </svg></section><div className={compactCasting ? "instant-cast-footer" : undefined}>{compactCasting && <div className="sigil-array-actions" ref={setArrayControls} />}{!compactCasting && <div className="matrix-information">
   {cloak ? "Invisibility" : effects.some(effect => effect.element === "ward") ? "Ward" : shape} &middot; {angle}&deg; &middot; {durations[time]} &middot; {parts.length}/{capacity} sigils
 </div>}
 {instant && <div className="player-actions">
   <button type="button" className="cast-action" disabled={!parts.length || preparing} onClick={() => void activateInstantSpell()}>Cast Spell</button>
 </div>}
 {preparedCast && <div className="player-actions">
   <button type="button" className="cast-action" disabled={preparedCast.busy || !!restriction || !!geometryIssue || preparedChanged}
     onClick={preparedCast.onCast}>Cast Spell</button>
 </div>}
 {preparedCast && (restriction || geometryIssue || preparedCast.error || preparedChanged) && <p role="status">
   {restriction || geometryIssue || preparedCast.error || "Undo your edits to cast the prepared copy."}
 </p>}
 {instantError && <p role="alert">{instantError}</p>}
 </div></div>{!compactCasting && <aside className="rune-library workshop-analysis"><section className="library-group">
 <div className="manifestation-heading">
   <h2>Manifestation</h2>
   {canRegisterCircle && !registration && <button type="button" onClick={startRegistration}>
     {scope === "dm" ? "Register Spell" : "Submit Spell"}
   </button>}
   {registeredEdit && <div className="registry-editor-actions">
     <button type="button" disabled={!canRegisterVariant || !!registration} onClick={startRegistration}>Register New Spell</button>
     <button type="button" disabled={!validCircle || !!registration} onClick={saveRegistryUpdate}>Update Registered Spell</button>
   </div>}
 </div>
 {registeredEdit && <div className="prepared-save">
   <h3>Editing {registeredEdit.name}</h3>
   {registryError && <p role="alert">{registryError}</p>}
 </div>}
 {fromPrepared && !allowSpellDuplication && parts.length > 0 && <p>Opened from Grimoire. Clear the circle to draw and prepare another copy.</p>}
 {(canRegisterCircle || canRegisterVariant) && registration && (scope === "dm"
   ? <RegistryEditor inscription={registration.inscription} rules={registration.rules}
       onSave={() => {
         setRegistration(null);
         setRegisteredEdit(null);
         setReplacementId(null);
         setRegistered(loadRegistry());
       }} onCancel={() => setRegistration(null)} />
   : <SubmissionEditor inscription={registration.inscription} rules={registration.rules}
       onClose={() => setRegistration(null)} />
 )}
 {!parts.length?<p>Add a sigil to begin.</p>:<>{preview}</>}
 <div className="preparation-footer">
 {(restriction || geometryIssue) && <p role="alert">{restriction || geometryIssue} Edit the inscription to use it.</p>}
 {!compactCasting && saturationIssues.map(issue => <p key={issue.id} role="status">{issue.message}</p>)}
 {canPrepare && preparationName === null && <button type="button" disabled={preparing} onClick={() => {
   setPreparationNotes("");
   setPreparationName(registeredCircle?.name ?? "");
   setPreparationMessage("");
   setPreparationError("");
 }}>Prepare Inscription</button>}
 {canPrepare && preparationName !== null && <form className="registry-editor prepared-save inscription"
   onSubmit={event => { event.preventDefault(); void savePreparation(registeredCircle); }}>
   <h3>Review Prepared Inscription</h3>
   <label>Spell name<input autoFocus={!registeredCircle} readOnly={!!registeredCircle} value={registeredCircle?.name ?? preparationName} onChange={event => setPreparationName(event.target.value)} /></label>
   {!registeredCircle && <label>Notes (optional)<textarea value={preparationNotes} onChange={event => setPreparationNotes(event.target.value)} rows={3} /></label>}
   <div className="registry-editor-actions">
     <button type="submit" disabled={!(registeredCircle?.name ?? preparationName).trim() || preparing}>Prepare Copy</button>
     <button type="button" onClick={() => {setPreparationName(null);setPreparationError("");}}>Cancel</button>
   </div>
 </form>}
 {preparationMessage && <p role="status">{preparationMessage}</p>}
 {preparationError && <p role="alert">{preparationError}</p>}
 </div>
 </section></aside>}
 </div>
}
