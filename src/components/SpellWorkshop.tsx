import LaboratoryLayout from "./LaboratoryLayout";
import { describeManifestationGroup, groupManifestationRows, lifePowerSchedule, manifestationRows } from "../engine/manifestationPresentation";
import LifePowerReadout from "./LifePowerReadout";
import SpaceReadout from "./SpaceReadout";
import TimeReadout from "./TimeReadout";
import WardBoundaryReadout from "./WardBoundaryReadout";
import { creationBatches, creationTotals } from "../engine/physicalCreation";
import { completedApplications, secondsIn, SECONDS_PER_ROUND, temporalLensStops, temporalModeLabel, type TemporalMode } from "../engine/temporal";
import CastingPlayback, { type CastingScene } from "./CastingPlayback";
import { continuationPlan, manifestationFootprint, resolveManifestationStates, unresolvedInteractions } from "../engine/manifestationState";
import ManifestationDetails from "./ManifestationDetails";
import ManifestationGeometry from "./ManifestationGeometry";
import { apertureModeLabel, type ApertureConservation } from "../engine/aperture";
import { COMMON_INK, isArchivedInscriptionMaterial, loadInscriptionMaterials, materialConsumption, materialDiagnostics, supportsEnhanced, supportsPrimordial } from "../engine/inscriptionMaterials";
import { saturationLabel } from "../engine/saturation";
import MatrixOrnaments from "./MatrixOrnaments";
import { hexPolygon, hexWidth } from "../engine/hexGrid";
import type { ElementConstants } from "../engine/elementalLaws";
import MatrixDrawing, { type DrawingMode } from "./MatrixDrawing";
import { SigilDrawing, SigilThumbnail } from "./SigilDrawing";
import CastingCircleHelp from "./CastingCircleHelp";
import { resolveManifestation } from "../engine/manifestationDescription";
import { castInstantSpell, prepareSpell, preparedSpellInk, remainingMaterial, wasDraftPrepared, withPreparedSpellLock, type PreparedSpell } from "../engine/preparedSpells";
import { castingCircleLayout, CONNECTION_CHEVRON_WIDTH } from "../engine/castingCircleLayout";
import SigilLibraryGroups from "./SigilLibraryGroups";

import { advanceConnection, drawConnection, inscriptionKey, type Inscription } from "../engine/inscription";
import { MaterialDescriptions } from "../settings/materialDescriptions";
import { castingLimits, complexityIssue, GM_CONSTRUCTION_LIMITS, type CastingLimits, type CastingMode } from "../engine/castingPolicy";
import { openRegisteredInscription, replaceRegisteredInscription } from "../engine/registeredDraft";
import SpellPreview from "./SpellPreview";
import { RegistryEditor } from "./SpellRegistry";
import { ProposalEditor } from "./ResearchProposals";
import type { ResearchEvidence } from "../engine/research";
import { loadCharacter } from "../settings/character";
import {candidateRules,type Rule} from "../engine/spellRecognition";
import Lens from "./Lens";
import { DEFAULT_INK_BALANCE, fmtInk, spellInkBreakdown, type InkBalance } from "../engine/ink";
import {elementDisplayName,fmt,DISPLACEMENT_FEET,originDistance} from "../engine/elementalLaws";
import { thermalColor } from "../engine/thermalColor";
import {loadRegistry, recognizeSpell, saveRegistry, type RegisteredSpell} from "../engine/spellRecognition";
import {connectedGroups} from "../engine/interpretation";
import {useContext,useState,useRef,useEffect,useMemo,useImperativeHandle,type Ref} from "react";
import {formatDistance} from "../engine/gameplayScale";
import { applicationCalculations, forceSupportCalculations, synthesisCalculations, runeCalculations, spaceCalculations, timeCalculations, wardChannelCalculations, type TheoryTrace } from "../engine/calculationBreakdown";
import InformationPopover from "./InformationPopover";
import { targetsMaterialByFootprint } from "../engine/sigilFootprint";
import {readLocal,type RecordedSigil} from "./PlayerBook";
import {generateMatrixPoints, getGridSpacing, MATRIX_CENTER, MATRIX_RADIUS, SIGIL_GRID_DISPLAY_SCALE, SPELL_BORDER_RADIUS, SPELL_TEMPORAL_RADIUS} from "../engine/geometry";
import {durations,evaluate} from "../engine/evaluation";
import {hasGreatElement, recognizeRunes} from "../engine/recognition";
import {loadRunes, type RunePoint} from "../engine/runes";
type Part={id:string;sigil:RecordedSigil;x:number;y:number};
type Port={id:string;target:string};
type RegisteredEdit = { id: string; name: string; originalKey: string };
type Link={a:Port;b:Port;kind:"synthesis"|"application";stage?:number};
const gold="var(--inscription-color, var(--matrix-accent))";

type PreparedCastControls = {
  spell: PreparedSpell;
  busy: boolean;
  error?: string;
  onClose: () => void;
  onCast: (scene: CastingScene, castingSeconds: number) => void;
};

export default function SpellWorkshop({theoryCapture,scope="practice",allowPreparation=false,allowSpellDuplication=false,onPreparedRegisteredSpell,onPreparedSpell,instantSigilCapacity,instantMaxInk=100,onInstantCast,castingWitch="",diameter=5,draftKey,preparedCast,preparedDrawing,onPreparedDrawingOpened,connectionStageLimit,gmConstructionLimits,inkBalance=DEFAULT_INK_BALANCE,elementConstants,feet=5,affinityElement="",affinityMultiplier=1}:{theoryCapture?:Ref<() => TheoryTrace>;scope?:"practice"|"player"|"dm";allowPreparation?:boolean;allowSpellDuplication?:boolean;onPreparedRegisteredSpell?:()=>void;onPreparedSpell?:()=>void;instantSigilCapacity?:number;instantMaxInk?:number;onInstantCast?:(spell:PreparedSpell, scene:CastingScene, castingSeconds:number)=>void;castingWitch?:string;diameter?:number;draftKey?:string;preparedCast?:PreparedCastControls;preparedDrawing?:Inscription;onPreparedDrawingOpened?:()=>void;connectionStageLimit?:number;gmConstructionLimits?:CastingLimits;inkBalance?:InkBalance;elementConstants?:ElementConstants;feet?:number;affinityElement?:string;affinityMultiplier?:number}){
 const materialDescriptions = useContext(MaterialDescriptions);
 const instant = instantSigilCapacity !== undefined;
 const inspectingPrepared = !!preparedCast;
 const compactCasting = instant || inspectingPrepared;
 const [arrayControls, setArrayControls] = useState<HTMLDivElement | null>(null);
 const [drawingSigil, setDrawingSigil] = useState<string | null>(null);
 const [castingScene, setCastingScene] = useState<CastingScene>();
 const previewPanel = useRef<HTMLDivElement>(null);
 useEffect(() => {
   if (!castingScene) return;
   function outside(event: PointerEvent | MouseEvent) {
     if (!(event.target instanceof Element) || previewPanel.current?.contains(event.target)) return;
     if (event.target.closest(".matrix-container, .cast-action")) {
       event.preventDefault();
       event.stopPropagation();
       if (event.type === "pointerdown") return;
     }
     setCastingScene(undefined);
   }
   function escape(event: KeyboardEvent) {
     if (event.key !== "Escape") return;
     event.preventDefault();
     event.stopPropagation();
     setCastingScene(undefined);
   }
   document.addEventListener("pointerdown", outside, true);
   document.addEventListener("click", outside, true);
   document.addEventListener("keydown", escape, true);
   return () => {
     document.removeEventListener("pointerdown", outside, true);
     document.removeEventListener("click", outside, true);
     document.removeEventListener("keydown", escape, true);
   };
 }, [castingScene]);
 const [materialsAtOpen] = useState(loadInscriptionMaterials);
 const [highlightedSigils, setHighlightedSigils] = useState<string[]>([]);
 const [monumentalSource, setMonumentalSource] = useState("");
 const [matrixZoom, setMatrixZoom] = useState(1);
 const [castingTime, setCastingTime] = useState("0");
 const castingSeconds = Number(castingTime);
 const validCastingTime = Number.isFinite(castingSeconds) && castingSeconds >= 0;
 const [instantError, setInstantError] = useState("");
 const [drawStart, setDrawStart] = useState<RunePoint | null>(null);
 const [drawMode, setDrawMode] = useState<DrawingMode>("draw");
 function finishSigil() {
   setDrawingSigil(null);
   setDrawStart(null);
   setDrawMode("draw");
 }
 function selectDrawTool() {
   setDrawMode("draw");
   setDrawStart(null);
   setMode("draw");
   setPort(null);
 }

 const role = scope === "player" ? "player" : "gm";
 const prefix = `euclidia.${scope === "practice" ? "practice" : scope+"Workshop"}`;
 const [registration,setRegistration]=useState<{rules:Rule[];inscription:Inscription}|null>(null);
 const [researchEvidence, setResearchEvidence] = useState<ResearchEvidence>();
 const [researchNotice, setResearchNotice] = useState("");
 const [saved,setSaved]=useState(()=>readLocal<RecordedSigil[]>(`${prefix}Sigils.v1`,[]));
 const [draft] = useState(() => {
   const empty = { id: crypto.randomUUID(), fromPrepared: false, registeredEdit: null as RegisteredEdit | null, parts: [] as Part[], links: [] as Link[],
     materialId: COMMON_INK as string | undefined, family: "radial" as "radial" | "rectilinear", temporalMode: "persistence" as TemporalMode, time: 0, angle: 0, apertureConservation: "area" as ApertureConservation };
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
   if (scope === "dm" && stored.registeredEdit && inscriptionKey(stored) === stored.registeredEdit.originalKey) {
     const current = loadRegistry().find(spell => spell.id === stored.registeredEdit?.id);
     if (current?.inscription && !current.dependencyReview) {
       return {
         ...stored, ...openRegisteredInscription(current.inscription),
         registeredEdit: { id: current.id, name: current.name, originalKey: inscriptionKey(current.inscription) },
       };
     }
   }
   return { ...stored, id: stored.id ?? empty.id, apertureConservation: stored.apertureConservation ?? "area", temporalMode: stored.temporalMode ?? "persistence" };
 });
 useEffect(() => {
   if (preparedDrawing) onPreparedDrawingOpened?.();
 }, [preparedDrawing, onPreparedDrawingOpened]);
 const [materialId, setMaterialId] = useState(draft.materialId ?? COMMON_INK);
 const [fromPrepared, setFromPrepared] = useState(draft.fromPrepared ?? false);
 const [draftId, setDraftId] = useState(draft.id);
 const [registeredEdit, setRegisteredEdit] = useState(draft.registeredEdit ?? null);
 const [library, setLibrary] = useState<"sigils" | "registered">("sigils");
 const [registered, setRegistered] = useState<RegisteredSpell[]>(() =>
   draft.registeredEdit ? loadRegistry() : []);
 const [replacementId, setReplacementId] = useState<string | null>(null);
 const [registryError, setRegistryError] = useState("");
 const [preparationName, setPreparationName] = useState<string | null>(null);
 const [preparationNotes, setPreparationNotes] = useState("");
 const [preparationMessage, setPreparationMessage] = useState("");
 const [preparationError, setPreparationError] = useState("");
 const saving = useRef(false);
 const [preparing, setPreparing] = useState(false);
 const [parts,setParts]=useState<Part[]>(()=>draft.parts.map(p=>({...p,sigil:draft.registeredEdit || draft.fromPrepared ? p.sigil : saved.find(s=>s.id===p.sigil.id)??p.sigil})));const [links,setLinks]=useState<Link[]>(draft.links);const [port,setPort]=useState<Port|null>(null);
 const castingMode: CastingMode = instant ? "instant" : inspectingPrepared || preparationName !== null ? "preparation" : "lab";
 const limits = scope === "dm" ? gmConstructionLimits ?? GM_CONSTRUCTION_LIMITS
   : castingLimits(role, castingMode, instantSigilCapacity, connectionStageLimit);
 const capacity = limits.sigils;
 const stageLimit = limits.stages;
 const [family,setFamily]=useState<"radial"|"rectilinear">(draft.family);
 const [time,setTime]=useState(draft.time);const [angle,setAngle]=useState(draft.angle);
 const [temporalMode, setTemporalMode] = useState(draft.temporalMode);
 const [apertureConservation, setApertureConservation] = useState(draft.apertureConservation);
 const [mode,setMode]=useState<"draw"|"erase">("draw");
 
 const snapshot = useMemo(() => ({ draftId, fromPrepared, registeredEdit, parts, links, family, time, temporalMode, angle, apertureConservation, materialId }),
   [draftId, fromPrepared, registeredEdit, parts, links, family, time, temporalMode, angle, apertureConservation, materialId]);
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
       setMaterialId(previous.materialId);
       setFamily(previous.family);
       setTime(previous.time);
       setAngle(previous.angle);
       setApertureConservation(previous.apertureConservation);
       setTemporalMode(previous.temporalMode);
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
       if (letter === "c" || letter === "a") { setMode("draw"); setPort(null); }
     }
     if (event.key === "Escape") setPort(null);
   }
   window.addEventListener("keydown", key);
   return () => window.removeEventListener("keydown", key);
 }, [drawingSigil, snapshot]);
 const svg=useRef<SVGSVGElement>(null);const [runes,setRunes]=useState(loadRunes);
 const editingRunes = useMemo(() => scope === "dm" && registeredEdit
   ? runes.map(rune => ({ ...rune, active: true })) : runes, [registeredEdit, runes, scope]);
 const savedRecognition = useMemo(() => new Map(
   saved.map(sigil => [sigil, recognizeRunes(sigil.strokes, runes)] as const),
 ), [saved, runes]);
 const recognition = useMemo(() => {
   const results = new Map(savedRecognition);
   for (const { sigil } of parts) {
     results.set(sigil, (editingRunes === runes ? savedRecognition.get(sigil) : undefined) ?? recognizeRunes(sigil.strokes, editingRunes));
   }
   return results;
 }, [savedRecognition, parts, runes, editingRunes]);
 useEffect(()=>{if(inspectingPrepared)return;try{localStorage.setItem(draftKey ?? `${prefix}SpellDraft.v1`,JSON.stringify({id:draftId,fromPrepared,registeredEdit,parts,links,family,time,temporalMode,angle,apertureConservation,materialId}));}catch{}},[inspectingPrepared,prefix,draftKey,draftId,fromPrepared,registeredEdit,parts,links,family,time,temporalMode,angle,apertureConservation,materialId]);
 const recognized=(s:RecordedSigil)=>recognition.get(s)!;
 const n=parts.length;
 const savedPartIds = registered.find(spell => spell.id === registeredEdit?.id)?.inscription?.parts.map(part => part.id);
 const retainPositions = savedPartIds?.length === parts.length && parts.every(part => savedPartIds.includes(part.id));
 const {positioned,radius,outer,endpoint,route}=castingCircleLayout(parts, retainPositions);
 const drawingSlot = positioned.find(part => part.id === drawingSigil);
 const drawingScale = radius / MATRIX_RADIUS * SIGIL_GRID_DISPLAY_SCALE;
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
 function connect(p: Port) {
   if (mode === "erase") return;
   if (!port || port.id !== p.target || port.target !== p.id) { setPort(p); return; }
   addConnection(port, p);
   setPort(null);
 }
 function addConnection(source: Port, target: Port) {
   if (mode === "erase") return;
   const next = drawConnection(links, source, target);
   if (next === links) return;
   rememberEdit();
   setLinks(next);

 }
 const visibleLinks = useMemo(() => {
   const ids = new Set(parts.map(part => part.id));
   return links.filter(({ a, b }) => a.id !== b.id && ids.has(a.id) && ids.has(b.id));
 }, [links, parts]);



 const effects = useMemo(() => {
   const evaluateParts = (element: string, multiplier: number) => parts.map(({ sigil }) =>
     evaluate(recognition.get(sigil)!, sigil.strokes, 0, sigil.diameter, feet, 0, element, multiplier, elementConstants));
   const base = evaluateParts("", 1);
   const pure = base.length > 0 && base.every(effect => effect.element === affinityElement && !effect.warnings.length);
   return pure && affinityMultiplier !== 1 ? evaluateParts(affinityElement, affinityMultiplier) : base;
 }, [parts, recognition, feet, affinityElement, affinityMultiplier, elementConstants]);
 const inkBreakdown=spellInkBreakdown({ parts, links: visibleLinks, angle, time, family }, effects.map(effect => effect.ink), inkBalance);
 const ink=inkBreakdown.total;

 const renderGeometry = (spatial: ReturnType<typeof manifestationFootprint<(typeof effects)[number]>>) => {
   const projection = spatial.range;
   const step = DISPLACEMENT_FEET;
   const originColumn = projection / step;
   const halfAngle = angle * Math.PI / 360;
   const hasWard = spatial.footprints.some(({ state }) => state.effect.element === "ward");
   const footprints = spatial.footprints.map(({ state, cells, origin, travel, column }) => ({
     overlay: { ...state.effect, color: state.effect.element === "heat" ? thermalColor(state.effect.intensity) : state.input.color },
     column, cells, hexes: cells.length, originColumn: origin / step, movement: travel, boundary: state.boundary,
     compressedAir: state.effect.element === "air" && state.spread < 0 && (state.quantity ?? 0) > 0,
   }));
   const affected = footprints.flatMap(footprint => footprint.cells);
   const columns = footprints.flatMap(({ cells, column, boundary }) =>
     [...cells.map(({ q, r }) => column + q + r / 2), ...(boundary?.points.map(([x]) => column + x / hexWidth) ?? [])]);
   const left = Math.min(0, ...footprints.map(footprint => footprint.column), ...columns) - 1;
   const right = Math.max(0, originColumn, ...columns) + 1;
   const rows = Math.max(0, ...affected.map(({ r }) => Math.abs(r)),
     ...footprints.flatMap(({ boundary }) => boundary?.points.map(([, y]) => Math.ceil(Math.abs(y) / 1.5)) ?? [])) + 1;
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
   const hexes = spatial.hexCount;
   const channel = footprints.some(({ boundary }) => boundary?.channel);
   const coverageLabel = channel ? "straight barrier"
     : `${footprints.reduce((total, { boundary }) => total + (boundary?.length ?? 0), 0)} protected boundary segments`;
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
   const viewBottom = y(0) + viewHalfHeight + 5;
   return <ManifestationGeometry>
     <svg viewBox={`${120 - viewHalfWidth} ${viewTop} ${2 * viewHalfWidth} ${viewBottom - viewTop}`}
       preserveAspectRatio="xMidYMid meet" role="img"
       aria-label={`Manifestation hex grid, ${hasWard ? coverageLabel : `${angle} degree aperture, ${hexes ? `${hexes} affected hexes` : "point effect"}`}`}>
       <g fill="none" stroke={gold} strokeWidth=".5" opacity=".25">
         {cells.map(({ q, r, key }) => <polygon key={key} points={hexPolygon} transform={transform(q, r)} vectorEffect="non-scaling-stroke" />)}
       </g>
       {footprints.sort((a, b) => b.hexes - a.hexes).map(({ overlay, hexes, cells: footprint, column, boundary }, index) => {
         if (boundary) {
           return <polyline key={index} points={boundary.points.map(point => point.join(",")).join(" ")}
             transform={`translate(${x(column)} ${y(0)}) scale(${hexSize})`} fill="none"
             stroke={overlay.color} strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />;
         }
         return <g key={index} className="manifestation-cells" data-element={overlay.element} data-material={overlay.material} stroke={overlay.color}>
           {footprint.map(({ q, r }) => {
             const key = `${q}:${r}`;
             const position = transform(q + column, r);
             return hexes ? <polygon key={key} points={hexPolygon} transform={position}
               fill={overlay.color} fillOpacity=".18" strokeWidth="1" vectorEffect="non-scaling-stroke" /> : null;
           })}
         </g>;
       })}
       {[...new Set(footprints.map(footprint => footprint.originColumn))].filter(start => start > 0).map(start =>
         <path key={start} d={`M${x(0)} 92H${x(start)}`} stroke={gold} strokeDasharray="4 3" />)}
       {footprints.map(({ column, originColumn: start, movement }, index) => movement > 0 &&
         <path key={index} d={`M${x(start)} 92H${x(column)}m-6 -4l6 4l-6 4`} stroke={gold} fill="none" />)}
       {angle > 0 && !hasWard && <g transform={`translate(${originX} 92)`} stroke={gold} fill="none" strokeDasharray="3 2">
         {angle === 360
           ? <circle r={apertureRadius} />
           : angle === 30 ? <path d={`M0 0H${apertureRadius}`} />
           : <path d={`M0 0L${apertureX} ${-apertureY}A${apertureRadius} ${apertureRadius} 0 ${angle > 180 ? 1 : 0} 1 ${apertureX} ${apertureY}Z`} />}
       </g>}
       <circle cx={x(0)} cy={92} r="3" fill={gold} />
       {footprints.map(({ overlay, column }, index) =>
         <circle key={index} cx={x(column)} cy={92} r="2" fill={overlay.color} />)}
       {footprints.filter(footprint => footprint.compressedAir).map(({ overlay, column }, index) =>
         <circle key={index} cx={x(column)} cy={92} r={hexSize * .35} fill="none" stroke={overlay.color} strokeWidth="1.5" />)}
       <text x={x(0)} y={projection === 0 && angle > 0 ? 62 : 86}
         fill="var(--text-secondary)" fontSize="8" textAnchor="middle">Caster</text>
     </svg>
   </ManifestationGeometry>;
 };
 const groups = useMemo(() => connectedGroups(parts.map(part => part.id), visibleLinks), [parts, visibleLinks]);
 const materials = materialsAtOpen.filter(material => !isArchivedInscriptionMaterial(material) && material.active && (role === "gm" || !material.gmOnly));
 const selectedMaterial = materials.find(material => material.id === materialId);
 let materialCost = ink;
 const reserves = new Map<string, number | undefined>();
 try {
   for (const material of materials) {
     reserves.set(material.id, role === "player" ? remainingMaterial(localStorage, material.id, instantMaxInk) : undefined);
   }
   if (preparedCast) materialCost = preparedSpellInk(localStorage, preparedCast.spell);
 } catch {
   // Casting reports errors from the Grimoire through its regular error path.
 }
 const materialSigils = parts.map((part, index) => ({
   id: part.id, modifiers: effects[index].saturation.modifiers,
   greatRunes: recognized(part.sigil).matches.map(match => match.rune).filter(rune => rune.tier === "Great"),
 }));
 const issuesFor = (material: (typeof materials)[number]) =>
   materialDiagnostics(material, materialSigils, materialCost, reserves.get(material.id));
 const materialIssues = selectedMaterial ? issuesFor(selectedMaterial) : [];
 const unstableMaterial = materialIssues.some(issue => issue.severity === "advisory");
 const finalConsumption = materialConsumption(materialCost, selectedMaterial);
 const materialAffinities = selectedMaterial?.affinities;
 const invalidLinks = links.filter(link => !visibleLinks.includes(link));
 const compatibleMaterial = parts.length && materialIssues.length
   ? materials.find(material => material.id !== selectedMaterial?.id &&
     material.circularCapacity !== undefined &&
     (!materialSigils.some(sigil => sigil.greatRunes.length) || material.greaterCapacity !== undefined) &&
     (!compactCasting || materialCost === 0 || reserves.get(material.id) !== undefined) &&
     !issuesFor(material).length)
   : undefined;
 const missingReserve = compactCasting && selectedMaterial && selectedMaterial.id !== COMMON_INK &&
   finalConsumption.total > 0 && reserves.get(selectedMaterial.id) === undefined;
 const materialBlocked = !selectedMaterial || missingReserve || unstableMaterial || !Number.isFinite(finalConsumption.total) || materialIssues.some(issue => issue.severity === "blocking");
 const circleContext = { ids: parts.map(part => part.id), effects, links: visibleLinks, angle, apertureConservation, family, projection: originDistance(effects), duration: time, temporalMode, materialAffinities };
 const circleInscription = { parts: positioned, links: visibleLinks, family, time, temporalMode, angle, apertureConservation, materialId };
 function captureCastingScene(): CastingScene {
   return {
     drawing: circleInscription,
     materialId: selectedMaterial?.id,
     finalPanel: preview(true),
     colors: Object.fromEntries(parts.map(part => [part.id, recognized(part.sigil).strokeColors])),
     great: parts.filter(part => hasGreatElement(recognized(part.sigil))).map(part => part.id),
     modifiers: parts.flatMap(part => recognized(part.sigil).matches.filter(match => match.rune.category === "Modifier")
       .map(match => ({ id: part.id, runeId: match.rune.id, name: match.rune.name, ...match.center,
         color: recognized(part.sigil).strokeColors[match.strokeIndices[0]] }))),
     resolution: resolveManifestationStates(circleContext),
   };
 }

 const restriction = complexityIssue({ parts, links }, limits);
 const preparedChanged = inspectingPrepared && JSON.stringify({ parts, links, family, time, temporalMode, angle, apertureConservation, materialId }) !==
   JSON.stringify({ parts: draft.parts, links: draft.links, family: draft.family, time: draft.time, temporalMode: draft.temporalMode, angle: draft.angle, apertureConservation: draft.apertureConservation });
 const registeredCircle = parts.length ? recognizeSpell(circleContext, circleInscription, scope === "dm") : undefined;
 const geometryIssue = effects.flatMap((effect, index) =>
   effect.warnings.map(warning => `Sigil ${index + 1} (${parts[index].sigil.name}): ${warning}`)
 ).join(" ");
 const otherGeometryIssues = effects.flatMap((effect, index) =>
   effect.warnings.filter(warning => warning !== "Invalid Geometry").map(warning => `${parts[index].sigil.name} · ${warning}`)
 );
 const saturationIssues = effects.flatMap((effect, index) => effect.saturation.totalExcess > 0
   ? [{ id: parts[index].id, message: `Sigil ${index + 1} (${parts[index].sigil.name}): ${saturationLabel(effect.saturation)}` }]
   : []);
 const recognitionNotices = parts.flatMap(part => {
   const result = recognized(part.sigil);
   return [
     ...(result.unrecognizedStrokeIndices.length ? [`Review ${result.unrecognizedStrokeIndices.length} unrecognized strokes in ${part.sigil.name}.`] : []),
     ...(result.ambiguousRunes ?? []).map(names => `Ambiguous rune in ${part.sigil.name} · ${names.join(" or ")}`),
   ].map(message => ({ id: part.id, message }));
 });
 const canPreviewCircle = !invalidLinks.length && parts.length > 0 && !effects.some(effect => effect.warnings.length);
 const validCircle = !restriction && canPreviewCircle;
 const canRegisterCircle = scope === "dm" &&
   !registeredEdit && !registeredCircle && validCircle;
 const canRegisterVariant = scope === "dm" && !!registeredEdit && !registeredCircle && validCircle &&
   inscriptionKey(circleInscription) !== registeredEdit.originalKey;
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
   setTemporalMode("persistence");
   setAngle(0);
   setApertureConservation("area");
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
   setMaterialId(opened.materialId ?? COMMON_INK);
   setFamily(opened.family);
   setTime(opened.time);
   setAngle(opened.angle);
   setApertureConservation(opened.apertureConservation);
   setTemporalMode(opened.temporalMode);
   setMode("draw");
   setLibrary("sigils");
 }

 async function saveRegistryUpdate() {
   if (!registeredEdit || restriction || !parts.length || effects.some(effect => effect.warnings.length)) return;
   const ids = parts.map(part => part.id);
   const projection = originDistance(effects);
   const facts = candidateRules({ ids, effects, links: visibleLinks, angle, apertureConservation, family, projection, duration: time, temporalMode });
   const inscription = circleInscription;
   setRegistryError("");
   try {
     const updated = replaceRegisteredInscription(loadRegistry(), registeredEdit.id, registeredEdit.originalKey, inscription, facts);
     await saveRegistry(updated);
     history.current = { undo: [], redo: [] };
     setRegisteredEdit({ ...registeredEdit, originalKey: inscriptionKey(inscription) });
     setRegistered(updated);
   } catch (error) {
     setRegistryError(error instanceof Error ? error.message : "Could not update the registered spell.");
   }
 }

 function describeCast() {
   return manifestations.flatMap(result => result.presented.map(group => {
     const row = group[0];
     const each = group.length > 1 ? " each" : "";
     const life = lifePowerSchedule(row.state, time, temporalMode);
     return [describeManifestationGroup(group), row.range > 0 ? `Range ${formatDistance(row.range)}` : "",
       life ? `${fmt(life.power)} ${life.label.toLowerCase()}${life.total !== undefined ? " per round" : ""}${each}`
         : row.power > 0 ? `${fmt(row.power)} offensive Power${each}` : "",
       life?.total !== undefined ? `${fmt(life.total)} total potential ${life.label.toLowerCase()}${each}` : "",
       row.state.boundary?.channel ? `${fmt(row.state.boundary.channel.lengthFeet)} ft long × ${fmt(row.state.boundary.channel.heightFeet)} ft high${each}` : "",
       row.defense > 0 ? `${fmt(row.defense)} defensive Power${each}` : "",
       !life && row.healing > 0 ? `${fmt(row.healing)} restorative Power${each}` : "",
       row.cells.length ? `${row.cells.length} affected hexes${each}` : "",
       row.duration].filter(Boolean).join(" · ");
   }));
 }

 async function activateInstantSpell() {
   if (!instant || !validCircle || materialBlocked || !validCastingTime || saving.current) return;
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
       manifestations: registeredCircle?.description ? [registeredCircle.description] : describeCast(),
       inkCost: ink,
     };
     const scene = captureCastingScene();
     await withPreparedSpellLock(() => castInstantSpell(localStorage, spell, instantMaxInk, capacity, stageLimit,
       { castingSeconds, witch: castingWitch, plannedState: scene.resolution.remaining,
         continuation: continuationPlan(scene.resolution, temporalMode), materialId: scene.materialId }));
     finishSigil();
     clearDraft();
     if (draftKey) { try { localStorage.removeItem(draftKey); } catch { /* The cast has already been recorded. */ } }
     onInstantCast?.(spell, scene, castingSeconds);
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
   const inscription = circleInscription;
   const strokeColors = Object.fromEntries(parts.map(part => [part.id, recognized(part.sigil).strokeColors]));
   const authoredDescription = registeredSpell?.description.trim();
   const generated = describeCast();
   try {
     await withPreparedSpellLock(() => prepareSpell(localStorage, draftId, {
       id: crypto.randomUUID(), name, inscription, strokeColors,
       manifestations: [authoredDescription, ...generated].filter((line): line is string => !!line),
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
 const resolvedGroups = useMemo(() => groups.map(ids => {
   const members = ids.map(id => parts.findIndex(part => part.id === id));
   const groupEffects = members.map(member => effects[member]);
   const edges = visibleLinks.filter(link => ids.includes(link.a.id) && ids.includes(link.b.id));
   const context = { ids, effects: groupEffects, links: edges, angle, apertureConservation, family,
     projection: originDistance(groupEffects), duration: time, temporalMode, materialAffinities };
   const { combat, description, resolution } = resolveManifestation(context);
   const continuous = time > 0 && temporalMode === "continuation";
   const visible = resolution.remaining;
   const rows = manifestationRows(resolution, combat, visible, time, temporalMode);
   const presented = groupManifestationRows(rows);
   return { ids, members, groupEffects, combat, description, resolution, continuous, rows, presented };
 }), [groups, parts, effects, visibleLinks, angle, apertureConservation, family, time, temporalMode, materialAffinities]);
 const manifestations = resolvedGroups.map(({ ids, members, groupEffects, combat, description, resolution, continuous, rows, presented }, index) => {
   const period = time > 0 && !continuous ? continuationPlan(resolution, "persistence").periodSeconds : SECONDS_PER_ROUND;
   const periods = completedApplications(secondsIn(temporalLensStops[time][1]), period);
   const title = index === 0 ? preparedCast?.spell.name ?? registeredCircle?.name : undefined;
   const authored = index === 0 ? registeredCircle?.description.trim() : undefined;
   const unresolved = resolution.transformations.some(event => event.status === "undefined");
   const summary = (showGeometry: boolean) => <section key={JSON.stringify(ids)}
     className={groups.length > 1 ? "manifestation-result compact-result" : "manifestation-result"}>
     {title && <h4>{title}</h4>}
     {authored && <p><small>Registered interpretation · </small>{authored}</p>}
     {!rows.length && description && <p>{description}</p>}
     {presented.map(group => {
       const row = group[0];
       const { state } = row;
       const count = group.length;
       const touch = row.range === 0 && row.cells.length === 0 &&
         (state.effect.element === "light" || targetsMaterialByFootprint(state.effect.element));
       const range = row.range > 0 ? formatDistance(row.range) : touch ? "Touch" : row.cells.length ? "From the caster" : "Self";
       const persistentMovement = time > 0 && !continuous && row.travel > 0;
       const targetSlots = group.reduce((total, item) => total + (item.targetSlots ?? 0), 0);
       const phases = state.thermal?.water;
       return <div key={JSON.stringify(group.map(item => item.state.ids))} className="resolved-manifestation">
         {state.effect.element === "force" && <h4>Directed Force</h4>}
         <p>{describeManifestationGroup(group)}</p>
         <dl className="manifestation-summary manifestation-summary-compact">
           {count > 1 && <><dt>Manifestations</dt><dd>{count} independent</dd></>}
           {!(state.effect.element === "ward" && state.spread < 0) && !state.kinetic?.airflow &&
             <><dt>{continuous && row.travel > 0 ? "Range per application" : "Range"}</dt><dd>{range}{count > 1 && " each"}</dd></>}
           {persistentMovement && <><dt>{period === SECONDS_PER_ROUND ? "Movement per round" : `Movement per ${period} s`}</dt><dd>{formatDistance(row.travel)}{count > 1 && " each"}</dd>
             <dt>Maximum travel</dt><dd>{formatDistance(row.travel * periods)}{count > 1 && " each"}</dd></>}
           {state.effect.element === "vitality" ? <LifePowerReadout state={state} time={time} mode={temporalMode} each={count > 1} />
             : row.power > 0 && <><dt>Offensive Power</dt><dd>{fmt(row.power)}{count > 1 && " each"}</dd></>}
           {state.spatial && <SpaceReadout alteration={state.spatial.alteration} time={time} mode={temporalMode} each={count > 1} />}
           {state.temporal && <TimeReadout rate={state.temporal.rate} time={time} />}
           {row.defense > 0 && <><dt>Defensive Power</dt><dd>{fmt(row.defense)}{count > 1 && " each"}</dd></>}
           {state.effect.element !== "vitality" && row.healing > 0 && <><dt>Restorative Power</dt><dd>{fmt(row.healing)}{count > 1 && " each"}</dd></>}
           {targetSlots > 1 && <><dt>Targets</dt><dd>Up to {targetSlots}</dd></>}
           {row.hasForce && <><dt>Movable weight</dt><dd>{fmt(row.weight)} lb{count > 1 && " each"}</dd></>}
           {row.cells.length > 0 && <><dt>{state.boundary ? "Enclosed coverage" : "Coverage"}</dt><dd>{row.cells.length} {row.cells.length === 1 ? "hex" : "hexes"}{count > 1 && " each"}</dd></>}
           {state.boundary && <WardBoundaryReadout boundary={state.boundary} each={count > 1} />}
           {(state.effect.element === "light" || state.effect.element === "psychic" || state.effect.element === "vitality") &&
             <><dt>Intensity</dt><dd>{fmt(state.effect.intensity)}{count > 1 && " each"}</dd></>}
           {phases && <><dt>Water phases</dt><dd>{([["ice", phases.ice], ["liquid water", phases.liquid], ["steam", phases.steam]] as const)
             .filter(([, amount]) => amount > 0).map(([label, amount]) => `${fmt(amount * 100)}% ${label}`).join(", ")}{count > 1 && " each"}</dd></>}
           {!!state.inherited?.length && <><dt>Inherited properties</dt><dd>{state.inherited.join(", ")}</dd></>}
         </dl>
         {state.effect.material && materialDescriptions[state.effect.material] && <p>{materialDescriptions[state.effect.material]}</p>}
         {state.kinetic?.massUnknown && <p>Movement distance depends on target mass.</p>}
         {state.kinetic?.airflow && <p>Airflow travel has no established calculation.</p>}
         {showGeometry && (state.boundary || (state.effect.element !== "ward" &&
           (row.cells.length > 0 || row.range > 0 || state.effect.element === "air" && state.spread < 0 && (state.quantity ?? 0) > 0))) &&
           renderGeometry(manifestationFootprint([state]))}
       </div>;
     })}
     {combat.condition && <p className="manifestation-facts">{combat.condition}</p>}
     {continuous && creationTotals(creationBatches(resolution.remaining), true, secondsIn(temporalLensStops[time][1])).map(batch => <p key={JSON.stringify(batch.ids)} className="manifestation-facts">
       {fmt(Math.abs(batch.perRound))} {batch.unit} of {batch.material} {batch.perRound < 0 ? "removed" : "created"} per round · {fmt(Math.abs(batch.total))} {batch.unit} total
     </p>)}
     {unresolved && <ul className="manifestation-notices" aria-label="Unresolved interactions">
       {unresolvedInteractions(resolution).map((item, index) =>
         <li key={index}>Stage {item.stage} · {item.reason} · Open to GM interpretation</li>)}
     </ul>}
   </section>;
   return { summary, resolution, effects: groupEffects, members, rows, presented, combat };
 });
 const warnings = [...new Set(manifestations.flatMap(({ resolution }) => resolution.warnings))];
 const manifestationCount = manifestations.reduce((total, group) => total + group.rows.length, 0);
 const captureTheory = (): TheoryTrace => ({
   title: registeredCircle?.name ?? "Current spell",
   sections: [{
     title: "Resolved manifestation count",
     entries: [{ label: "Independent final identities", expression: "Count = resolved manifestations",
       substitution: "", result: manifestationCount }],
   }, ...manifestations.flatMap(({ resolution, effects: groupEffects, members, rows }) => [
     ...groupEffects.map((effect, index) => ({
       title: parts[members[index]].sigil.name,
       entries: runeCalculations(effect, angle, apertureConservation, undefined, false).entries,
     })),
     { title: "Synthesis", entries: synthesisCalculations(resolution) },
     { title: `Resolved manifestations · ${rows.length}`, entries: [
       ...forceSupportCalculations(resolution).filter(row => row.label.startsWith("Available")),
       ...(time > 0 && temporalMode === "continuation" ? creationTotals(creationBatches(resolution.remaining), true,
         secondsIn(temporalLensStops[time][1])).map(batch => ({
         label: `Continuous Creation · ${elementDisplayName(batch.material)}`, expression: "Total quantity = quantity per round × completed rounds",
         latex: String.raw`\mu_{\mathrm{total}}=\mu N`, substitution: `${fmt(batch.perRound)} × ${batch.repetitions}`, result: batch.total, unit: batch.unit,
       })) : [])] },
     ...rows.map((row, index) => {
       const life = lifePowerSchedule(row.state, time, temporalMode);
       return {
       title: `Recipient ${index + 1} · ${row.material}`,
       entries: [
         { label: "Original resolved Intensity", expression: "Intensity after geometry and Synthesis", substitution: "", result: row.state.originalIntensity },
         { label: "Material-adjusted Intensity", expression: "Effective Intensity = material affinity x original Intensity",
           substitution: `${fmt(row.state.materialAffinity)} x ${fmt(row.state.originalIntensity)}`, result: row.state.effect.intensity },
         { label: "Resolved output", expression: "", substitution: "", result: describeManifestationGroup([row]) },
         ...applicationCalculations(resolution, row.state.ids),
         ...wardChannelCalculations(row.state.boundary, row.state.aperture, row.defense),
         ...spaceCalculations(row.state, time, temporalMode),
         ...timeCalculations(row.state, time),
         ...(!life && row.power > 0 && row.state.coverage.concentration !== 1 ? [{
           label: "Final recipient concentration", expression: "ζ = χ₀ ÷ χθ",
           substitution: "", result: row.state.coverage.concentration,
         }] : []),
         ...(!life && row.power > 0 ? [{ label: "Resolved offensive Power", expression: "Π = sum of damage contributions for this manifestation",
           substitution: "", result: row.power }] : []),
         ...(life?.total !== undefined ? [
           { label: `${life.label} per round`, expression: "Π = κL × |ιθ|", substitution: "", result: life.power },
           { label: "Total potential Power", expression: "Πtotal = Π × completed rounds",
             substitution: `${fmt(life.power)} × ${life.rounds}`, result: life.total },
         ] : [])],
       };
     }),
   ])].concat(parts.length ? [{ title: "Casting ink", entries: [
     ...(time > 0 ? [{ label: "Temporal Lens cost", expression: "C_T = duration multiplier × log10(1 + rounds) squared",
       latex: String.raw`C_T=\kappa_T[\log_{10}(1+N)]^2`,
       substitution: "", substitutionLatex: String.raw`${inkBalance.durationMultiplier}[\log_{10}(1+${inkBreakdown.temporal.rounds})]^2`,
       result: inkBreakdown.temporal.cost, unit: "raw ink" }] : []),
     { label: "Base casting cost", expression: "Base ink cost = (inscription cost + Temporal Lens cost) ÷ divisor",
       latex: String.raw`C_{\mathrm{final}}=(C_{\mathrm{inscription}}+C_T)/D`, substitution: "",
       substitutionLatex: String.raw`\frac{${fmtInk(inkBreakdown.inscription)}+${fmtInk(inkBreakdown.temporal.cost)}}{${inkBalance.inkCostDivisor}}`,
       result: materialCost, unit: "ink" },
     { label: "Final casting cost", expression: "Material consumption = base cost x efficiency multiplier",
       substitution: `${fmtInk(materialCost)} x ${fmt(finalConsumption.multiplier)}`,
       result: Number.isFinite(finalConsumption.total) ? finalConsumption.total : "Outside numerical precision", unit: selectedMaterial?.unit ?? "ink" },
     { label: "Stability", expression: "", substitution: "", result: selectedMaterial
       ? unstableMaterial ? materialIssues.filter(issue => issue.severity === "advisory").map(issue => issue.message).join(" ") : "Within stable capacity"
       : "Select a material" },
   ] }] : []),
 });
 useImperativeHandle(theoryCapture, () => captureTheory);

 function proposeResearch() {
   setResearchNotice("");
   setResearchEvidence(structuredClone({
     inscription: circleInscription,
     placements: Object.fromEntries(parts.map(part => [part.id, recognized(part.sigil).matches.map(match => ({
       runeId: match.rune.id, strokeIndices: match.strokeIndices, rotation: match.rotation, radialShift: match.radialShift ?? 0,
     }))])),
     material: selectedMaterial ? { id: selectedMaterial.id, name: selectedMaterial.name, profile: selectedMaterial } : null,
     ink, analysis: captureTheory(),
     established: manifestations.flatMap(({ rows }) => rows.map(row => ({
       ids: row.state.ids, description: describeManifestationGroup([row]),
       properties: { element: row.state.effect.element, energy: row.state.energy, spread: row.state.spread,
         originalIntensity: row.state.originalIntensity, materialAffinity: row.state.materialAffinity, intensity: row.state.effect.intensity, quantity: row.state.quantity, material: row.state.material, range: row.range,
         origin: row.origin, travel: row.travel, coveredHexes: row.cells, duration: row.duration,
         offensivePower: row.power, defensivePower: row.defense, restorativePower: row.healing,
         spatial: row.state.spatial, temporal: row.state.temporal, boundary: row.state.boundary, phase: row.state.thermal, optical: row.state.optical,
         interpretationStatus: row.state.interpretationStatus, movableWeight: row.hasForce ? row.weight : undefined },
     }))),
     unresolved: manifestations.flatMap(({ resolution }) => unresolvedInteractions(resolution)),
     interpreterVersion: "euclidia-interpreter-material-3",
     settingsVersion: "euclidia.game.v1",
     settings: { feetPerUnit: feet, elementConstants, affinityElement, affinityMultiplier,
       durationMultiplier: inkBalance.durationMultiplier, inkCostDivisor: inkBalance.inkCostDivisor, inkBreakdown, finalConsumption, materialIssues },
   }));
 }
 const apertureReadout = angle > 0 ? `${angle}° · ${apertureModeLabel(apertureConservation).split(" · ")[0]}` : "";
 const castingCost = Number.isFinite(finalConsumption.total)
   ? `${fmtInk(finalConsumption.total)} ${selectedMaterial?.unit ?? "ink"}` : "Outside numerical precision";
 const relevantAffinities = [...new Map(resolvedGroups.flatMap(({ resolution }) => resolution.final
   .filter(state => state.materialAffinity !== 1 && state.originalIntensity !== 0)
   .map(state => [state.effect.element, state.materialAffinity] as const))).entries()];
 const preview = (includeCost = false) => <>
   <dl className="manifestation-summary manifestation-summary-compact">
     {manifestationCount > 1 && <><dt>Total manifestations</dt><dd>{manifestationCount}</dd></>}
     <dt>Duration</dt><dd>{durations[time]}</dd>
     {time > 0 && <><dt>Temporal mode</dt><dd>{temporalModeLabel(temporalMode)}</dd></>}
     {angle > 0 && <><dt>Aperture</dt><dd>{apertureReadout}</dd></>}
     {compactCasting && validCastingTime && castingSeconds > 0 && <><dt>Casting time</dt><dd>{castingSeconds} s</dd></>}
     {canPreviewCircle && <><dt>Casting Cost</dt><dd>{castingCost}</dd></>}
   </dl>
   {warnings.length > 0 && <ul className="manifestation-notices">{warnings.map(warning => <li key={warning}>{warning}</li>)}</ul>}
   <div className="manifestation-results">{manifestations.map(result => result.summary(!includeCost || temporalMode !== "continuation" || time === 0 || !continuationPlan(result.resolution).applications.length))}</div>
   <ManifestationDetails resolutions={manifestations.map(result => result.resolution)} />

 </>;
 const Layout = compactCasting ? "div" : LaboratoryLayout;
 return <Layout className={compactCasting ? "rune-creator practice-page spell-workshop instant-workshop" : "spell-workshop"} inert={preparing}>{!compactCasting && <aside className="rune-library workshop-library">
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
   }} sigils={saved} runes={runes} recognize={recognized} renderCard={(sigil, result) => <div className="workshop-sigil-card" key={sigil.id}>
     <SigilThumbnail sigil={sigil} colors={result.strokeColors} great={hasGreatElement(result)} />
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
 }}><div className={compactCasting ? "spell-toolbar-row" : "spell-toolbar-row laboratory-toolbar"}><div className="rune-toolbar">
   <button type="button" className={(drawingSigil ? drawMode : mode) === "draw" ? "selected" : ""}
     aria-pressed={(drawingSigil ? drawMode : mode) === "draw"} onClick={selectDrawTool}>Draw</button>
   <button type="button" className={(drawingSigil ? drawMode : mode) === "erase" ? "selected" : ""}
     aria-pressed={(drawingSigil ? drawMode : mode) === "erase"} onClick={() => {
       if (drawingSigil) {
         setDrawMode("erase");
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
 {compactCasting && <button type="button" disabled={parts.length >= capacity} onClick={() => {
   const id = crypto.randomUUID();
   const partId = add({ id, name: `Sigil ${parts.length + 1}`, notes: "", diameter, strokes: [], temporalIndex: 0 });
   if (!partId) return;
   setDrawStart(null);
   setDrawMode("draw");
   setMode("draw");
   setDrawingSigil(partId);
 }}>Add Sigil</button>}
 </div><div className="rune-toolbar"><CastingCircleHelp topic="spell" />{preparedCast && <button type="button" aria-label="Close prepared spell" onClick={preparedCast.onClose}>&times;</button>}</div></div>
 <section className={role === "gm" && parts.length > 7 && matrixZoom > 1 ? "matrix-container monumental-matrix" : "matrix-container"}><svg ref={svg} viewBox="0 0 440 440"
   width={role === "gm" && parts.length > 7 ? `${matrixZoom * 100}%` : "100%"}
   style={{ "--inscription-color": selectedMaterial?.color, maxHeight: role === "gm" && parts.length > 7 && matrixZoom > 1 ? undefined : "65vh", touchAction: "none" } as React.CSSProperties}>
 
 <circle cx="220" cy="220" r={SPELL_BORDER_RADIUS} fill="none" stroke={gold}/><MatrixOrnaments /> <Lens radius={162} value={angle} apertureMode={apertureConservation} onApertureChange={(value, mode, firstChange)=>{if(firstChange) rememberEdit();setAngle(value);setApertureConservation(mode)}} label="Aperture Lens" color={gold}/><Lens radius={SPELL_TEMPORAL_RADIUS} value={time*30} temporalMode={temporalMode} onTemporalChange={(value, mode, firstChange)=>{if(firstChange) rememberEdit();setTime(value/30);setTemporalMode(mode)}} label="Temporal Lens" thick color={gold}/>
 {!drawingSigil && visibleLinks.map(link => {
   const reciprocal = visibleLinks.some(other => other.a.id === link.b.id && other.b.id === link.a.id);
   const arrows = Math.max(1, link.stage ?? 1);
   const synthesis = link.kind === "synthesis";
   const { path, hitPath, arrowPath, crossbarPath } = route(link.a, link.b, synthesis ? 0 : arrows, reciprocal);
   const next = advanceConnection(link, stageLimit);
   function editConnection() {
     rememberEdit();
     setPort(null);
     setLinks(current => mode === "erase" ? current.filter(other => other !== link)
       : current.map(other => other === link ? next : other));
   }
   const action = mode === "erase" ? "Erase" : synthesis ? "Convert to Stage 1 Application" : next.kind === "synthesis" ? "Return to Synthesis" : "Advance stage of";
   return <g key={JSON.stringify([link.a.id, link.b.id, links.indexOf(link)])} className="matrix-connection" data-kind={link.kind}>
     <title>{synthesis ? "Synthesis" : "Application"} · Stage {arrows}</title>
     <path className="connection-line" d={path} fill="none" stroke={gold} strokeWidth="1.8"
       pointerEvents="none" />
     <path d={arrowPath || crossbarPath} fill="none" stroke={gold} strokeWidth={CONNECTION_CHEVRON_WIDTH} pointerEvents="none" />
     <path d={hitPath} fill="none" stroke="transparent" strokeWidth="14" style={{cursor:"pointer"}}
       role="button" tabIndex={0} aria-label={`${action} ${link.kind} connection from ${parts.find(part => part.id === link.a.id)?.sigil.name} to ${parts.find(part => part.id === link.b.id)?.sigil.name}. Stage: ${arrows}`}
       onClick={editConnection} onKeyDown={event => {
         if (event.key === "Enter" || event.key === " ") { event.preventDefault(); editConnection(); }
       }} />
   </g>;
 })}
 {port&&neighbors(port.id,port.target)&&<path d={route(port,{id:port.target,target:port.id}).path} fill="none" stroke={gold} strokeDasharray="4 3" pointerEvents="none"/>}
 {drawingSlot && <g data-active-sigil>
   <g transform={`translate(${drawingSlot.x} ${drawingSlot.y})`}>
     <SigilDrawing sigil={{ diameter: drawingSlot.sigil.diameter, strokes: [] }} colors={{}} radius={radius} great={hasGreatElement(recognized(drawingSlot.sigil))} />
     <g transform={`scale(${drawingScale}) translate(${-MATRIX_CENTER} ${-MATRIX_CENTER})`}>
       {generateMatrixPoints(drawingSlot.sigil.diameter).map(point => <circle key={point.id} cx={MATRIX_CENTER + point.x * getGridSpacing(drawingSlot.sigil.diameter)}
         cy={MATRIX_CENTER - point.y * getGridSpacing(drawingSlot.sigil.diameter)} r={2.4} fill={gold} pointerEvents="none" />)}
       <MatrixDrawing key={drawingSlot.id} arrayControls={arrayControls} diameter={drawingSlot.sigil.diameter} strokes={drawingSlot.sigil.strokes} mode={drawMode} start={drawStart}
         onStartChange={setDrawStart} onChange={strokes => setParts(current => current.map(part => part.id === drawingSlot.id ? { ...part, sigil: { ...part.sigil, strokes } } : part))} onStart={rememberEdit} />
     </g>
   </g>
 </g>}
 {positioned.filter(part => part.id !== drawingSigil).map(p=><g key={p.id}><g transform={`translate(${p.x} ${p.y})`}><circle r={radius} fill="transparent" stroke={replacementId === p.id || monumentalSource === p.id || highlightedSigils.includes(p.id) ? gold : "none"} strokeWidth={highlightedSigils.includes(p.id) ? 3 : undefined} strokeDasharray="4 3"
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
   }} /><g pointerEvents="none"><SigilDrawing sigil={p.sigil} colors={instant ? {} : recognized(p.sigil).strokeColors} radius={radius} glow={!instant} great={hasGreatElement(recognized(p.sigil))} /></g></g>{!drawingSigil && n <= 7 && positioned.filter(q=>neighbors(p.id,q.id)).map(q=>{const v={id:p.id,target:q.id},xy=endpoint(v);return <g key={q.id} role="button" tabIndex={0} aria-label={`Connection from ${p.sigil.name} toward ${q.sigil.name}`} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();connect(v)}}} onClick={()=>connect(v)} style={{cursor:'pointer'}}><circle cx={xy.x} cy={xy.y} r="6" fill="transparent"/><circle cx={xy.x} cy={xy.y} r={port?.id===p.id&&port.target===q.id?4:2.5} fill={gold}/></g>})}</g>)}
 </svg></section><div className={compactCasting ? "instant-cast-footer" : "laboratory-footer"}> {role === "gm" && parts.length > 7 && <div className="rune-toolbar">
   <label>Casting Circle zoom <input type="range" min={1} max={3} step={.25} value={matrixZoom}
     onChange={event => setMatrixZoom(event.target.valueAsNumber)} /></label>
   <button type="button" onClick={() => {
     setMatrixZoom(1);
     svg.current?.parentElement?.scrollTo(0, 0);
   }}>Fit to view</button>
   <label>Connection source <select disabled={mode === "erase"} value={monumentalSource} onChange={event => setMonumentalSource(event.target.value)}>
     <option value="">Choose sigil</option>{parts.map((part, index) => <option key={part.id} value={part.id}>{index + 1}. {part.sigil.name}</option>)}
   </select></label>
   {monumentalSource && <label>Connection target <select disabled={mode === "erase"} value="" onChange={event => {
     const target = event.target.value;
     if (neighbors(monumentalSource, target)) addConnection({ id: monumentalSource, target }, { id: target, target: monumentalSource });
   }}>
     <option value="">Choose sigil</option>{parts.map((part, index) => part.id !== monumentalSource &&
       <option key={part.id} value={part.id}>{index + 1}. {part.sigil.name}</option>)}
   </select></label>}
 </div>}
{compactCasting && <div className="sigil-array-actions" ref={setArrayControls} />}{!compactCasting && <div className="matrix-information">
   {parts.length}/{capacity} sigils
 </div>}
 {parts.length > 0 && <div className="inscription-material-tools">
   <div className="material-selection">
     <label>Material <select value={selectedMaterial?.id ?? ""} onChange={event => {
       rememberEdit();
       setMaterialId(event.target.value);
       setHighlightedSigils([]);
     }}>
       {!selectedMaterial && <option value="">Choose a material</option>}
       {materials.map(material => <option key={material.id} value={material.id}>{material.name}</option>)}
     </select></label>
     {selectedMaterial && <InformationPopover label="Inscription material details">
       {selectedMaterial.description && <p>{selectedMaterial.description}</p>}
       <dl className="notation-list">
         {selectedMaterial.circularCapacity !== undefined && <div><dt>Stable circle</dt><dd>{selectedMaterial.circularCapacity} sigils</dd></div>}
         <div><dt>Enhanced Great Runes</dt><dd>{supportsEnhanced(selectedMaterial)
           ? selectedMaterial.greaterCapacity === undefined ? "Supported" : `Stable up to ${selectedMaterial.greaterCapacity}`
           : "Beyond stable support"}</dd></div>
         <div><dt>Primordial Great Runes</dt><dd>{supportsPrimordial(selectedMaterial) ? "Compatible" : "Beyond stable support"}</dd></div>
         {selectedMaterial.runicThreshold !== undefined && <div><dt>Runic threshold</dt><dd>{selectedMaterial.runicThreshold} per modifier</dd></div>}
       </dl>
     </InformationPopover>}
   </div>
   {selectedMaterial && <p className="manifestation-facts">
     {Math.round(selectedMaterial.reliability * 100)}% reliability
     {unstableMaterial ? " / Beyond stable capacity" : " / Within stable capacity"}
     {canPreviewCircle && ` / Casting Cost ${castingCost}`}
     {` / Efficiency ${fmt(finalConsumption.multiplier)}x`}
     {reserves.get(selectedMaterial.id) !== undefined && ` · ${fmtInk(reserves.get(selectedMaterial.id) ?? 0)} available`}
   </p>}
   {relevantAffinities.length > 0 && <p className="manifestation-facts">{relevantAffinities
      .map(([element, coefficient]) => `${elementDisplayName(element)} ${fmt(coefficient)}x`).join(" / ")}</p>}
   {unstableMaterial && <p>Actual casting requires GM adjudication for this inscription.</p>}
   {missingReserve && <p>Configure the available quantity before casting with this material.</p>}
   {compatibleMaterial && <p>Available stable choice · {compatibleMaterial.name}</p>}
   {materialIssues.length > 0 && <ul>{materialIssues.map((issue, index) => <li key={index}>
     {issue.sigilIds.length ? <button type="button" onClick={() => setHighlightedSigils(issue.sigilIds)}>{issue.message}</button> : issue.message}
     {issue.severity === "blocking" && " Casting blocked."}
   </li>)}</ul>}
 </div>}
 {compactCasting && <label className="character-field">Casting time (seconds)
   <input type="number" min={0} step="any" value={castingTime} onChange={event => setCastingTime(event.target.value)} />
 </label>}
 {instant && <div className="player-actions">
   <button type="button" className="cast-action" disabled={!validCircle || preparing || !validCastingTime || materialBlocked} onClick={() => void activateInstantSpell()}>Cast Spell</button>
 </div>}
 {preparedCast && <div className="player-actions">
   <button type="button" className="cast-action" disabled={preparedCast.busy || materialBlocked || !!invalidLinks.length || !!restriction || !!geometryIssue || preparedChanged || !validCastingTime}
     onClick={() => preparedCast.onCast(captureCastingScene(), castingSeconds)}>Cast Spell</button>
 </div>}
 {preparedCast && (restriction || geometryIssue || preparedCast.error || preparedChanged) && <p role="status">
   {restriction || geometryIssue || preparedCast.error || "Undo your edits to cast the prepared copy."}
 </p>}
 {instantError && <p role="alert">{instantError}</p>}
 </div></div>{!compactCasting && <aside className="rune-library workshop-analysis"><section className="library-group">
 <div className="manifestation-heading">
   <h2>Manifestation</h2>
   {(validCircle || (scope === "dm" && registeredEdit && canPreviewCircle)) && !castingScene && <button type="button" onClick={() => setCastingScene(captureCastingScene())}>Preview casting</button>}
   {canRegisterCircle && !registration && <button type="button" onClick={startRegistration}>
     Register Spell
   </button>}
   {scope === "player" && canPreviewCircle && !researchEvidence && <button type="button" onClick={proposeResearch}>Propose Research</button>}
   {registeredEdit && <div className="registry-editor-actions">
     <button type="button" disabled={!canRegisterVariant || !!registration} onClick={startRegistration}>Register New Spell</button>
     <button type="button" disabled={!validCircle || !!registration} onClick={saveRegistryUpdate}>Update Registered Spell</button>
   </div>}
 </div>
 {registeredEdit && <p className="manifestation-facts">Editing {registeredEdit.name}</p>}
 {registryError && <p role="alert">{registryError}</p>}
 {fromPrepared && !allowSpellDuplication && parts.length > 0 && <p>Opened from Grimoire. Clear the circle to draw and prepare another copy.</p>}
 {(canRegisterCircle || canRegisterVariant) && registration &&
   <RegistryEditor inscription={registration.inscription} rules={registration.rules}
       onSave={() => {
         setRegistration(null);
         setRegisteredEdit(null);
         setReplacementId(null);
         setRegistered(loadRegistry());
       }} onCancel={() => setRegistration(null)} />}
 {researchEvidence && <ProposalEditor evidence={researchEvidence} character={loadCharacter().name}
   onCancel={() => setResearchEvidence(undefined)}
   onSaved={() => { setResearchEvidence(undefined); setResearchNotice("Proposal saved. Export it from your Research Journal to share it with the GM."); }} />}
 {researchNotice && <p role="status">{researchNotice}</p>}
 {castingScene ? <div ref={previewPanel}><CastingPlayback scene={castingScene} onClose={() => setCastingScene(undefined)} /></div>
   : !parts.length ? <><p>Add a sigil to begin.</p>{angle > 0 && <p className="manifestation-facts">{apertureReadout}</p>}</> : preview()}
 <div className="preparation-footer">
 {invalidLinks.length > 0 && <p role="alert">Invalid connection · {invalidLinks.length} links have a missing endpoint or connect a sigil to itself.</p>}
 {restriction && <p role="alert">{restriction}</p>}
 {!compactCasting && otherGeometryIssues.length > 0 && <p role="alert">{[...new Set(otherGeometryIssues)].join(" ")}</p>}
 {!compactCasting && [...recognitionNotices, ...saturationIssues].map((issue, index) => <p key={index}>
   <button type="button" onClick={() => setHighlightedSigils([issue.id])}>{issue.message}</button>
 </p>)}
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
 </Layout>
}
