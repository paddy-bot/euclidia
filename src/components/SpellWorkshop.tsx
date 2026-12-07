import MatrixDrawing, { type DrawingMode } from "./MatrixDrawing";
import { SigilDrawing, SigilThumbnail } from "./SigilDrawing";
import CastingCircleHelp from "./CastingCircleHelp";
import { describeMatterProjectiles, resolveManifestation } from "../engine/manifestationDescription";
import { resolveRefractingCloak } from "../engine/spellResolution";
import { castInstantSpell, prepareSpell, wasDraftPrepared, withPreparedSpellLock, type PreparedSpell } from "../engine/preparedSpells";
import CastingOrnaments from "./CastingOrnaments";
import { castingCircleLayout } from "../engine/castingCircleLayout";
import LibraryTransfer from "./LibraryTransfer";
import { inscriptionKey, type Inscription } from "../engine/inscription";
import { castingLimits, complexityIssue, type CastingMode } from "../engine/castingPolicy";
import { openRegisteredInscription, replaceRegisteredInscription } from "../engine/registeredDraft";
import SpellPreview from "./SpellPreview";
import {RegistryEditor, SubmissionEditor} from "./SpellRegistry";
import {candidateRules,type Rule} from "../engine/spellRecognition";
import Lens from "./Lens";
import {spellInk} from "../engine/ink";
import {matterProperties, fmt,isSelfWard,originDistance} from "../engine/elementalLaws";
import {loadRegistry, recognizeSpell, saveRegistry, type RegisteredSpell} from "../engine/spellRecognition";
import {connectedGroups,interpret} from "../engine/interpretation";
import {useState,useRef,useEffect,useMemo} from "react";
import {roundDistance,formatDistance,gridStep} from "../engine/gameplayScale";
import { SpellThresholds } from "./CalculationTables";
import {pooledManifestationArea, spellGeometry} from "../engine/spellGeometry";
import {readLocal,type RecordedSigil} from "./PlayerBook";
import {generateMatrixPoints, getGridSpacing, MATRIX_CENTER, MATRIX_RADIUS, SPELL_TEMPORAL_RADIUS} from "../engine/geometry";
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

export default function SpellWorkshop({scope="practice",allowPreparation=false,allowSpellDuplication=false,onPreparedRegisteredSpell,onPreparedSpell,instantSigilCapacity,instantMaxInk=1000,onInstantCast,diameter=5,draftKey,preparedCast,preparedDrawing,onPreparedDrawingOpened,connectionStageLimit,detailed=false,feet=5,affinityElement="",affinityMultiplier=1}:{scope?:"practice"|"player"|"dm";allowPreparation?:boolean;allowSpellDuplication?:boolean;onPreparedRegisteredSpell?:()=>void;onPreparedSpell?:()=>void;instantSigilCapacity?:number;instantMaxInk?:number;onInstantCast?:(spell:PreparedSpell)=>void;diameter?:number;draftKey?:string;preparedCast?:PreparedCastControls;preparedDrawing?:Inscription;onPreparedDrawingOpened?:()=>void;connectionStageLimit?:number;detailed?:boolean;feet?:number;affinityElement?:string;affinityMultiplier?:number}){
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
 const drawingScale = radius / MATRIX_RADIUS;
 const d=0,c=0,rectified=family==='rectilinear';
 const baseGeometry=spellGeometry(d,c,angle,feet,rectified);
 const g=baseGeometry;
 const shape=rectified&&angle===30?'Square beam':g.rect?g.rect.kind:angle===0?'Point':angle===30?'Cone':angle===180?'Hemisphere':angle===360?(rectified?'Cube':'Sphere'):angle<180?'Cone':'Spherical sector';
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



 const effects=useMemo(()=>{const base=parts.map(p=>evaluate(recognition.get(p.sigil)!,p.sigil.strokes,0,p.sigil.diameter,feet));const pure=base.length>0&&base.every(e=>e.element===affinityElement&&!e.warnings.length);return parts.map(p=>evaluate(recognition.get(p.sigil)!,p.sigil.strokes,0,p.sigil.diameter,feet,0,pure?affinityElement:"",affinityMultiplier));},[parts,recognition,feet,affinityElement,affinityMultiplier]);
 const ink=spellInk({ parts, links: visibleLinks, angle, time, family }, effects.map(effect => effect.ink));

 const renderGeometry=(effect:typeof effects[number],groupProjection:number,overlays:typeof effects=[effect],travel=0)=>{
 const g=spellGeometry(0,0,angle,feet,rectified,effect.area);
 const colors=[...new Set([effect].filter(e=>e.energy!==0&&!e.warnings.length).map(e=>e.color))];
 const color=colors.length===1?colors[0]:gold;
 const projection=groupProjection+travel;
 const touch = projection === 0 && (effect.element !== "ward" || angle > 0);
 const round=roundDistance;
 const reach=round(g.radius), width=round(g.rect?.width??5), depth=round(g.rect?.depth??g.radius), height=round(g.rect?.height??5);
 const centered=angle===360, t=angle*Math.PI/360;
 const left=angle===0?projection:rectified?(centered?projection-depth/2:angle>=180?projection-(depth-width/2):projection):projection-(angle>180?reach:0);
 const right=projection+(angle===0?0:rectified?(centered?depth/2:angle>=180?width/2:depth):reach);
 const half=angle===0?0:rectified?width/2:reach;
 const xmin=Math.min(-5,5*Math.floor(left/5)-5),xmax=Math.max(10,5*Math.ceil(right/5)+5),ymax=Math.max(10,5*Math.ceil(half/5)+5);
 const scale=Math.min(210/(xmax-xmin),160/(2*ymax)), X=(x:number)=>120+(x-(xmin+xmax)/2)*scale,Y=(y:number)=>95-y*scale;
 const ox=X(projection),oy=Y(0);
 const miles=Math.max(reach,width,depth,height,projection)>=5280;
 const step=gridStep(Math.max(xmax-xmin,2*ymax),miles);
 const ticks=(lo:number,hi:number)=>Array.from({length:Math.max(0,Math.floor(hi/step)-Math.ceil(lo/step)+1)},(_,i)=>(Math.ceil(lo/step)+i)*step);
 const fmt=(v:number)=>formatDistance(v,miles);
 const unit=miles?'mi':'ft';
 const label=(v:number)=>Number((v/(miles?5280:1)).toFixed(2)).toLocaleString('en-US');
 const wardDescription = angle === 0
   ? isSelfWard(angle,groupProjection,travel) ? "A mental ward on the caster" : "A ward at the destination"
   : rectified ? angle === 360 ? "An enclosing square ward"
   : angle > 180 ? "A three-sided ward"
   : `A ${fmt(width)} wide barrier`
   : angle === 360 ? "A ward dome"
   : `A curved ward covering ${angle} degrees`;
 const description=effect.element==="ward" ? wardDescription : touch && angle === 0 ? "Affects a target you touch" : angle===0?'Affects the '+(travel?'destination':groupProjection?'displaced point':'target'):rectified?(angle===30?`A ${fmt(width)} wide beam extending ${fmt(depth)}`:g.rect?.factor===1/3?`A square pyramid extending ${fmt(depth)} with a ${fmt(width)} wide base`:width===depth&&depth===height?`A ${fmt(width)} cube`:`A ${label(width)} × ${label(depth)} × ${label(height)} ${unit} ${shape.toLowerCase()}`):angle===360?`A sphere with a ${fmt(reach)} radius`:angle===180?`A hemisphere with a ${fmt(reach)} radius`:`A ${angle}° ${shape.toLowerCase()} extending ${fmt(reach)}`;
 return <>{(!touch || angle > 0) && <svg viewBox="0 0 240 205" width="100%" style={{display:'block',maxHeight:280,flexShrink:0}} aria-label="Manifestation coordinate plane"><g stroke={gold} strokeWidth=".5" opacity=".25">{ticks(xmin,xmax).map(x=><line key={x} x1={X(x)} x2={X(x)} y1={Y(-ymax)} y2={Y(ymax)}/>)}{ticks(-ymax,ymax).map(y=><line key={y} x1={X(xmin)} x2={X(xmax)} y1={Y(y)} y2={Y(y)}/>)}</g><g stroke={gold} opacity=".65"><line x1={X(xmin)} x2={X(xmax)} y1={oy} y2={oy}/><line x1={X(0)} x2={X(0)} y1={Y(-ymax)} y2={Y(ymax)}/></g>{[...overlays].sort((a,b)=>b.area-a.area).map((e,i)=>{const z=spellGeometry(0,0,angle,feet,rectified,e.area),r=round(z.radius)*scale,w=round(z.rect?.width??5)*scale,d=round(z.rect?.depth??z.radius)*scale;if(e.element==="ward"){
   const panelX=angle>=180?w/2:d;
   const rearX=panelX-d;
   return <g key={i} transform={`translate(${ox} ${oy})`} stroke={e.color} strokeWidth="2.5" fill="none">
     {angle===0?<circle r="6"/>:rectified?(angle===360?<rect x={-w/2} y={-w/2} width={w} height={w}/>
       :angle>180?<path d={`M${rearX} ${-w/2}H${panelX}V${w/2}H${rearX}`}/>
       :<line x1={panelX} x2={panelX} y1={-w/2} y2={w/2}/>)
       :angle===360?<circle r={r}/>
       :<path d={`M${r*Math.cos(t)} ${-r*Math.sin(t)} A${r} ${r} 0 ${angle>180?1:0} 1 ${r*Math.cos(t)} ${r*Math.sin(t)}`}/>}
   </g>;
 }
 return <g key={i} transform={`translate(${ox} ${oy})`} stroke={e.color} fill={e.color} fillOpacity=".18" strokeWidth="1.4">{angle===0?<circle r="3"/>:rectified?(z.rect?.factor===1/3?<path d={`M0 0L${d} ${-w/2}L${d} ${w/2}Z`}/>:<rect x={centered?-d/2:angle>=180?-(d-w/2):0} y={-w/2} width={d} height={w}/>):angle===360?<circle r={r}/>:<path d={`M0 0L${r*Math.cos(t)} ${-r*Math.sin(t)} A${r} ${r} 0 ${angle>180?1:0} 1 ${r*Math.cos(t)} ${r*Math.sin(t)}Z`}/>}</g>})}{groupProjection>0&&<line x1={X(0)} x2={X(groupProjection)} y1={oy} y2={oy} stroke={gold} strokeDasharray="4 3"/>}{travel>0&&<g stroke={gold} fill="none"><path d={`M${X(groupProjection)} ${oy}H${ox}m-6 -4l6 4l-6 4`}/></g>}<circle cx={X(0)} cy={oy} r="3" fill={gold}/><circle cx={ox} cy={oy} r="2" fill={color}/><g fill="var(--text-secondary)" fontSize="8" textAnchor="middle">{ticks(xmin,xmax).filter((_,i)=>i%Math.max(1,Math.ceil(46/(step*scale)))===0).map(x=><text key={x} x={X(x)} y={Y(-ymax)+10}>{label(x)}</text>)}<text x="120" y="198">{step===5?'5 × 5 ft grid':`${fmt(step)} grid (zoomed out)`} · overhead view</text>{!touch && <text x={X(0)} y={oy-6}>Caster</text>}</g></svg>}<p><strong>{description}</strong></p>{groupProjection>0&&<p>Origin displaced {fmt(groupProjection)} from caster.</p>}{travel>0&&<p>Travel distance: {fmt(travel)} (direction chosen at casting).</p>}</>;};
 const groups=connectedGroups(parts.map(p=>p.id),visibleLinks);
 const circleContext = { ids: parts.map(part => part.id), effects, links: visibleLinks, angle, family, projection: originDistance(effects), duration: time };
 const circleInscription = { parts: positioned, links: visibleLinks, family, time, angle };
 const restriction = complexityIssue({ parts, links }, limits);
 const preparedChanged = inspectingPrepared && JSON.stringify({ parts, links, family, time, angle }) !==
   JSON.stringify({ parts: draft.parts, links: draft.links, family: draft.family, time: draft.time, angle: draft.angle });
 const registeredCircle = parts.length ? recognizeSpell(circleContext, circleInscription) : undefined;
 const projectileDescription = groups.length > 1 ? describeMatterProjectiles(circleContext) : undefined;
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
     const rawPower = Math.max(combat.power, combat.defense, combat.healing);
     const damageType = combat.power >= Math.max(combat.defense, combat.healing) && combat.type ? ` · ${combat.type}` : "";
     const power = rawPower > 0 ? `Power: ${Math.max(1, Math.round(rawPower))}${damageType}` : "";
     const quantities = invisibility ? [] : es.flatMap(effect => {
       if (effect.element === "water") return [`${fmt(effect.energy)} gal water`];
       if (effect.element === "matter") return [`${fmt(matterProperties(effect).mass)} lb matter`];
       if (effect.element === "air") return [`${fmt(effect.intensity * 5)} mph wind`];
       if (effect.element === "light") return [`${fmt(Math.abs(effect.energy) * 100)} lumens ${effect.energy < 0 ? "suppressed" : "generated"}`];
       return [];
     });
     return [registeredSpell || projectileDescription ? "" : description || effectName, ...quantities, power, combat.condition,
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
     setInstantError(issue ?? "Each sigil needs one valid elemental rune and valid strokes.");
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
 const preview=<>{groups.map((ids,i)=>{const members=ids.map(id=>parts.findIndex(p=>p.id===id));const es=members.map(j=>effects[j]);const p=originDistance(es);const edges=visibleLinks.filter(l=>ids.includes(l.a.id)&&ids.includes(l.b.id));const context={ids,effects:es,links:edges,angle,family,projection:p,duration:time};const {combat,description,stages,invisibility,thermalTitle,prismaticWard,finalTargets}=resolveManifestation(context);const pooledArea = angle > 0 ? pooledManifestationArea(es, edges) : undefined;const pooledEffect = pooledArea === undefined ? undefined : {...es[0], area: pooledArea};const generatedTitle = invisibility ? "Invisibility" : prismaticWard ? "Prismatic Wall" : thermalTitle || (combat.mental ? "Mental Ward"
   : interpret(es, ids, edges).results.map(result => result.name).join(", ")
     || [...new Set(es.filter(effect => !effect.warnings.length).map(effect => effect.nature))].filter(Boolean).join(", "));
   const title = registeredCircle ? i === 0 ? registeredCircle.name : undefined
     : i === 0 || !projectileDescription ? generatedTitle : undefined;
   const rawPower=Math.max(combat.power,combat.defense,combat.healing);const power = rawPower > 0 ? Math.max(1, Math.round(rawPower)) : 0;
   const recipients = es.filter((_, index) => finalTargets.includes(ids[index]));
   const outlines = pooledEffect ? [pooledEffect] : recipients.length ? recipients : es;
   const geometryEffect = outlines.reduce((largest, effect) => effect.area > largest.area ? effect : largest);
   const distance = p + combat.movement;
   const range = invisibility ? "Touch" : distance > 0 ? formatDistance(distance, distance >= 5280)
     : geometryEffect.element === "ward" && angle === 0 ? "Self" : "Touch";
   const gallons = es.reduce((total, effect) =>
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
   return <div key={ids.join("-")} className="spell-math"><div className="spell-manifestation-text">
     <dl className="manifestation-summary">
       {title && <><dt>Name</dt><dd className="manifestation-name">
         <span className={registeredCircle ? "registered-spell-title" : undefined}>{title}</span>
         {registeredCircle && <span role="img" aria-label="Registered spell"> ★</span>}
       </dd></>}
       {i === 0 && <><dt>Ink cost</dt><dd>{ink.toFixed(2)} units</dd></>}
       <dt>Sigils</dt><dd>{members.map(j => parts[j].sigil.name).join(", ")}</dd>
       <dt>Duration</dt><dd>{durations[time]}</dd>
       <dt>Range</dt><dd>{range}</dd>
     </dl>
     {power > 0 && <p>Power: {power}{combat.power >= Math.max(combat.defense, combat.healing) && combat.type &&
       <>, {combat.type} damage</>}</p>}
     {!invisibility && es.filter(e => ["matter", "air", "light"].includes(e.element)).map((e, j) =>
       <p key={j}>{e.element === "matter" ? fmt(matterProperties(e).mass) + " lb matter" :
         e.element === "air" ? fmt(e.intensity * 5) + " mph wind" :
         fmt(Math.abs(e.energy) * 100) + (e.energy < 0 ? " lumens suppressed" : " lumens generated")}</p>)}
     {registeredCircle && gallons > 0 && !invisibility && <p>{waterVolume}</p>}
     {manifestationDescription && <p>{manifestationDescription}</p>}
</div><div className="spell-manifestation-geometry">{!invisibility && renderGeometry(geometryEffect, p, outlines, combat.movement)}</div>{detailed&&<div className="spell-manifestation-math"><h3>Mathematical Analysis</h3>
 {stages.length > 0 && <section>
   <h4>Stages</h4>
   <ul className="manifestation-stages" role="list">
     {stages.map(({ stage, connection, result }) => <li key={connection}>
       <strong>Stage {stage} &middot; {connection}</strong><span className="manifestation-stage-result">{result}</span>
     </li>)}
   </ul>
 </section>}
 <SpellThresholds context={context} />{members.map(j=><p key={parts[j].id}>{parts[j].sigil.name}: {fmt(effects[j].baseEnergy)} × {fmt(effects[j].affinity)} = {fmt(effects[j].energy)}; area factor = {fmt(effects[j].area)}; Intensity = {fmt(effects[j].energy)} / {fmt(effects[j].area)} = {fmt(effects[j].intensity)}</p>)}{power>0&&<p>Power: {fmt(rawPower)} → {power}</p>}</div>}</div>})}</>;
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
   <LibraryTransfer heading="Sigils" kind="sigils" scope={scope} onImport={() => {
     setSaved(readLocal(`${prefix}Sigils.v1`, [])); setRunes(loadRunes());
   }} />
   {replacementId && <p role="status">Choose a replacement for {parts.find(part => part.id === replacementId)?.sigil.name}.</p>}
   {!saved.length && <p>Save a sigil in Sigil Creation first.</p>}
   {saved.map(sigil => <div className="workshop-sigil-card" key={sigil.id}>
     <SigilThumbnail sigil={sigil} colors={recognized(sigil).strokeColors} />
     <div><strong>{sigil.name}</strong></div>
     <div className="sigil-card-actions">
       <button type="button" disabled={!replacementId && parts.length >= capacity} onClick={() => add(sigil)}
         aria-label={`${replacementId ? "Replace with" : "Add"} ${sigil.name}`}>{replacementId ? "Replace" : "+"}</button>
       {!replacementId && <button type="button" disabled={!parts.some(part => part.sigil.id === sigil.id)}
         onClick={() => { const last = [...parts].reverse().find(part => part.sigil.id === sigil.id); if (last) remove(last.id); }}
         aria-label={`Remove ${sigil.name} from spell`}>&minus;</button>}
     </div>
   </div>)}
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
 }}>Draw Sigil</button>}<label><select aria-label="Spell border" className="practice-sigil-name" value={family} onChange={e=>{rememberEdit();setFamily(e.target.value as "radial"|"rectilinear")}}><option value="radial">Radial</option><option value="rectilinear">Rectilinear</option></select></label>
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
 </div><div className="rune-toolbar">{!compactCasting && <CastingCircleHelp topic="spell" />}{instant && <span className="grimoire-cast-cost">Cost: {ink.toFixed(2)}</span>}{preparedCast && <button type="button" aria-label="Close prepared spell" onClick={preparedCast.onClose}>&times;</button>}</div></div><section className="matrix-container"><svg ref={svg} viewBox="0 0 440 440" width="100%" style={{maxHeight:"65vh",touchAction:'none'}}>
 
 <defs></defs><circle cx="220" cy="220" r="195" fill="none" stroke={gold}/> <CastingOrnaments family={family} /><Lens radius={162} value={angle} onChange={(value, firstChange)=>{if(firstChange) rememberEdit();setAngle(value)}} label="Aperture Lens" color={gold}/><Lens radius={SPELL_TEMPORAL_RADIUS} value={time*30} onChange={(value, firstChange)=>{if(firstChange) rememberEdit();setTime(value/30)}} label="Temporal Lens" thick color={gold}/>
 {!drawingSigil && visibleLinks.map(link => {
   const reciprocal = visibleLinks.some(other => other.a.id === link.b.id && other.b.id === link.a.id);
   const arrows = link.stage ?? 1;
   const { path, hitPath, arrowPath } = route(link.a, link.b, arrows, reciprocal);
   function editConnection() {
     rememberEdit();
     setPort(null);
     setLinks(current => mode === "erase" ? current.filter(other => other !== link)
       : current.map(other => other === link ? { ...other, stage: arrows >= stageLimit ? 0 : arrows + 1 } : other));
   }
   return <g key={JSON.stringify([link.a.id, link.b.id])}>
     <path d={path} fill="none" stroke={gold} strokeWidth="1.8" pointerEvents="none" />
     {arrowPath && <path d={arrowPath} fill="none" stroke={gold} strokeWidth="1.6" pointerEvents="none" />}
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
   {cloak ? "Invisibility" : effects.some(effect => effect.element === "ward") ? "Ward" : shape} &middot; {angle}? &middot; {durations[time]} &middot; {parts.length}/{capacity} sigils
 </div>}
 {instant && <div className="player-actions">
   <button type="button" className="cast-action" disabled={!parts.length || preparing} onClick={() => void activateInstantSpell()}>Cast Spell</button>
 </div>}
 {preparedCast && <div className="player-actions">
   <button type="button" className="cast-action" disabled={preparedCast.busy || !!restriction || preparedChanged}
     onClick={preparedCast.onCast}>Cast Spell</button>
 </div>}
 {preparedCast && (restriction || preparedCast.error || preparedChanged) && <p role="status">
   {restriction || preparedCast.error || "Undo your edits to cast the prepared copy."}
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
 {restriction && <p role="alert">{restriction} Edit the inscription to use it.</p>}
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
