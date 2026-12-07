import { describeManifestation } from "../engine/manifestationDescription";
import { prepareSpell, wasDraftPrepared, withPreparedSpellLock } from "../engine/preparedSpells";
import CastingOrnaments from "./CastingOrnaments";
import { castingCircleLayout } from "../engine/castingCircleLayout";
import LibraryTransfer from "./LibraryTransfer";
import { inscriptionKey, type Inscription } from "../engine/inscription";
import { openRegisteredInscription, replaceRegisteredInscription } from "../engine/registeredDraft";
import SpellPreview from "./SpellPreview";
import {RegistryEditor, SubmissionEditor} from "./SpellRegistry";
import {candidateRules,type Rule} from "../engine/spellRecognition";
import Lens from "./Lens";
import {spellRingInk} from "../engine/ink";
import {fmt,isSelfWard} from "../engine/elementalLaws";
import {prismatic} from "../engine/spellPatterns";
import {combatProfile} from "../engine/combat";
import {loadRegistry, recognizeSpell, saveRegistry, type RegisteredSpell} from "../engine/spellRecognition";
import {connectedGroups,interpret} from "../engine/interpretation";
import {useState,useRef,useEffect,useMemo} from "react";
import {roundDistance,formatDistance,gridStep} from "../engine/gameplayScale";
import {spellGeometry} from "../engine/spellGeometry";
import {readLocal,type RecordedSigil} from "./PlayerBook";
import {getGridSpacing,getRingLayout,SPELL_TEMPORAL_RADIUS} from "../engine/geometry";
import {durations,evaluate} from "../engine/evaluation";
import {recognizeRunes} from "../engine/recognition";
import {loadRunes} from "../engine/runes";
type Part={id:string;sigil:RecordedSigil;x:number;y:number};
type Port={id:string;target:string};
type RegisteredEdit = { id: string; name: string; originalKey: string };
type Link={a:Port;b:Port;kind:"synthesis"|"application"};
const gold="var(--matrix-accent)";

export default function SpellWorkshop({scope="practice",allowPreparation=false,detailed=false,feet=5,affinityElement="",affinityMultiplier=1}:{scope?:"practice"|"player"|"dm";allowPreparation?:boolean;detailed?:boolean;feet?:number;affinityElement?:string;affinityMultiplier?:number}){
 const prefix = `witchcraft.${scope === "practice" ? "practice" : scope+"Workshop"}`;
 const [registration,setRegistration]=useState<{id:string;rules:Rule[];inscription:Inscription}|null>(null);
 const [saved,setSaved]=useState(()=>readLocal<RecordedSigil[]>(`${prefix}Sigils.v1`,[]));
 const [draft] = useState(() => {
   const empty = { id: crypto.randomUUID(), registeredEdit: null as RegisteredEdit | null, parts: [] as Part[], links: [] as Link[],
     family: "radial" as "radial" | "rectilinear", time: 0, angle: 0 };
   const stored = readLocal(`${prefix}SpellDraft.v1`, empty);
   if (scope === "player" && stored.id) {
     try {
       if (wasDraftPrepared(localStorage, stored.id)) return empty;
     } catch { /* Keep the draft available if the Grimoire cannot be read. */ }
   }
   return { ...stored, id: stored.id ?? empty.id };
 });
 const [draftId, setDraftId] = useState(draft.id);
 const [registeredEdit, setRegisteredEdit] = useState(draft.registeredEdit ?? null);
 const [library, setLibrary] = useState<"sigils" | "registered">("sigils");
 const [registered, setRegistered] = useState<RegisteredSpell[]>([]);
 const [replacementId, setReplacementId] = useState<string | null>(null);
 const [registryMessage, setRegistryMessage] = useState("");
 const [registryError, setRegistryError] = useState("");
 const [preparationName, setPreparationName] = useState<string | null>(null);
 const [preparationMessage, setPreparationMessage] = useState("");
 const [preparationError, setPreparationError] = useState("");
 const saving = useRef(false);
 const [preparing, setPreparing] = useState(false);
 const [parts,setParts]=useState<Part[]>(()=>draft.parts.map(p=>({...p,sigil:draft.registeredEdit ? p.sigil : saved.find(s=>s.id===p.sigil.id)??p.sigil})));const [links,setLinks]=useState<Link[]>(()=>draft.links.flatMap(l=>l.kind==="application"?[l]:[{...l,kind:"application" as const},{a:l.b,b:l.a,kind:"application" as const}]));const [port,setPort]=useState<Port|null>(null);
 const capacity=7;
 const [family,setFamily]=useState<"radial"|"rectilinear">(draft.family);
 const [time,setTime]=useState(draft.time);const [angle,setAngle]=useState(draft.angle);const [mode,setMode]=useState<"application"|"erase">("application");
 
 useEffect(()=>{const key=(e:KeyboardEvent)=>{if(e.target instanceof HTMLElement&&(e.target.isContentEditable||["INPUT","TEXTAREA","SELECT"].includes(e.target.tagName)))return;if(e.key.toLowerCase()==="e"&&!e.ctrlKey&&!e.metaKey&&!e.altKey){setMode("erase");setPort(null)}if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&["c","a"].includes(e.key.toLowerCase())){setMode("application");setPort(null)}if(e.key==="Escape")setPort(null)};window.addEventListener("keydown",key);return ()=>window.removeEventListener("keydown",key)},[]);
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
 useEffect(()=>{try{localStorage.setItem(`${prefix}SpellDraft.v1`,JSON.stringify({id:draftId,registeredEdit,parts,links,family,time,angle}));}catch{}},[prefix,draftId,registeredEdit,parts,links,family,time,angle]);
 const recognized=(s:RecordedSigil)=>recognition.get(s)!;
 const n=parts.length;
 const {positioned,radius,outer,endpoint,route}=castingCircleLayout(parts);
 const d=0,c=0,rectified=family==='rectilinear';
 const baseGeometry=spellGeometry(d,c,angle,feet,rectified);
 const g=baseGeometry;
 const shape=rectified&&angle===30?'Square beam':g.rect?g.rect.kind:angle===0?'Self':angle===30?'Cone':angle===180?'Hemisphere':angle===360?(rectified?'Cube':'Sphere'):angle<180?'Cone':'Spherical sector';
 function add(sigil: RecordedSigil) {
   if (replacementId) {
     setParts(current => current.map(part => part.id === replacementId ? { ...part, sigil } : part));
     setReplacementId(null);
   } else if (parts.length < capacity) {
     setParts(current => [...current, { id: crypto.randomUUID(), sigil, x: 220, y: 220 }]);
   }
 }

 function remove(id:string){if(replacementId===id)setReplacementId(null);setParts(p=>p.filter(q=>q.id!==id));setLinks(l=>l.filter(q=>q.a.id!==id&&q.b.id!==id));setPort(null);}
 const neighbors=(id:string,target:string)=>id!==target&&parts.some(p=>p.id===id)&&parts.some(p=>p.id===target)&&!(n===7&&parts.findIndex(p=>p.id===id)!==6&&parts.findIndex(p=>p.id===target)!==6&&!outer(id,target));
 function connect(p:Port){if(mode==='erase')return;if(!port){setPort(p);return;}if(port.id===p.target&&port.target===p.id){const kind=mode;setLinks(l=>[...l.filter(q=>!(q.a.id===port.id&&q.b.id===p.id)),{a:port,b:p,kind}]);setPort(null);}else setPort(p);}
 const visibleLinks = registeredEdit ? links.filter(({ a, b }) =>
   a.id !== b.id && parts.some(part => part.id === a.id) && parts.some(part => part.id === b.id)
 ) : links.filter(link => neighbors(link.a.id, link.b.id));
 useEffect(() => {
   if (!registeredEdit) setLinks(old => old.filter(link => neighbors(link.a.id, link.b.id)));
   setPort(null);
 }, [parts, registeredEdit]);
 function drawing(s:RecordedSigil,r:number){const result=recognized(s);const k=r/178;return <><circle r={r} fill="none" stroke={gold}/><circle r={getRingLayout(s.diameter).boundary*k} fill="none" stroke={gold}/>{s.strokes.map((line,j)=><polyline key={j} points={line.map(q=>`${q.x*getGridSpacing(s.diameter)*k},${-q.y*getGridSpacing(s.diameter)*k}`).join(" ")} stroke={result.strokeColors[j]??gold} strokeWidth="1.8" fill="none" style={{filter:result.strokeColors[j]?`drop-shadow(0 0 2px ${result.strokeColors[j]})`:undefined}}/>)}</>}


 const effects=useMemo(()=>{const base=parts.map(p=>evaluate(recognition.get(p.sigil)!,p.sigil.strokes,0,p.sigil.diameter,feet));const pure=base.length>0&&base.every(e=>e.element===affinityElement&&!e.warnings.length);return parts.map(p=>evaluate(recognition.get(p.sigil)!,p.sigil.strokes,0,p.sigil.diameter,feet,0,pure?affinityElement:"",affinityMultiplier));},[parts,recognition,feet,affinityElement,affinityMultiplier]);
 const ink=parts.length?spellRingInk(angle,time)+visibleLinks.filter(l=>!visibleLinks.some(q=>q.a.id===l.b.id&&q.b.id===l.a.id)||l.a.id<l.b.id).reduce((sum,l)=>sum+route(l.a,l.b).length+8,0)/100+effects.reduce((sum,effect)=>sum+effect.ink,0):0;
 const renderGeometry=(effect:typeof effects[number],groupProjection:number,overlays:typeof effects=[effect],rainbow=false,travel=0)=>{
 const g=spellGeometry(0,0,angle,feet,rectified,effect.area);
 const colors=[...new Set([effect].filter(e=>e.energy!==0&&!e.warnings.length).map(e=>e.color))];
 const color=colors.length===1?colors[0]:gold;
 const projection=groupProjection+travel;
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
 const description=effect.element==="ward" ? wardDescription : angle===0?'Affects the '+(travel?'destination':groupProjection?'displaced point':'caster'):rectified?(angle===30?`A ${fmt(width)} wide beam extending ${fmt(depth)}`:g.rect?.factor===1/3?`A square pyramid extending ${fmt(depth)} with a ${fmt(width)} wide base`:width===depth&&depth===height?`A ${fmt(width)} cube`:`A ${label(width)} × ${label(depth)} × ${label(height)} ${unit} ${shape.toLowerCase()}`):angle===360?`A sphere with a ${fmt(reach)} radius`:angle===180?`A hemisphere with a ${fmt(reach)} radius`:`A ${angle}° ${shape.toLowerCase()} extending ${fmt(reach)}`;
 return <>{null}<svg viewBox="0 0 240 205" width="100%" style={{display:'block',maxHeight:280,flexShrink:0}} aria-label="Manifestation coordinate plane"><g stroke={gold} strokeWidth=".5" opacity=".25">{ticks(xmin,xmax).map(x=><line key={x} x1={X(x)} x2={X(x)} y1={Y(-ymax)} y2={Y(ymax)}/>)}{ticks(-ymax,ymax).map(y=><line key={y} x1={X(xmin)} x2={X(xmax)} y1={Y(y)} y2={Y(y)}/>)}</g><g stroke={gold} opacity=".65"><line x1={X(xmin)} x2={X(xmax)} y1={oy} y2={oy}/><line x1={X(0)} x2={X(0)} y1={Y(-ymax)} y2={Y(ymax)}/></g>{(rainbow?[]:[...overlays]).sort((a,b)=>b.area-a.area).map((e,i)=>{const z=spellGeometry(0,0,angle,feet,rectified,e.area),r=round(z.radius)*scale,w=round(z.rect?.width??5)*scale,d=round(z.rect?.depth??z.radius)*scale;if(e.element==="ward"){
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
 return <g key={i} transform={`translate(${ox} ${oy})`} stroke={e.color} fill={e.color} fillOpacity=".18" strokeWidth="1.4">{angle===0?<circle r="3"/>:rectified?(z.rect?.factor===1/3?<path d={`M0 0L${d} ${-w/2}L${d} ${w/2}Z`}/>:<rect x={centered?-d/2:angle>=180?-(d-w/2):0} y={-w/2} width={d} height={w}/>):angle===360?<circle r={r}/>:<path d={`M0 0L${r*Math.cos(t)} ${-r*Math.sin(t)} A${r} ${r} 0 ${angle>180?1:0} 1 ${r*Math.cos(t)} ${r*Math.sin(t)}Z`}/>}</g>})}{rainbow&&['#ff5050','#ff993b','#ffe36b','#65cf80','#4299ff','#8270df','#b969e8'].map((c,i)=>{const z=spellGeometry(0,0,angle,feet,rectified,overlays.find(e=>e.element==='light')!.area),r=round(z.radius)*scale,a=-t+2*t*i/7,b=-t+2*t*(i+1)/7,w=round(z.rect?.width??5)*scale,d=round(z.rect?.depth??z.radius)*scale;return <path key={c} transform={`translate(${ox} ${oy})`} d={rectified?`M0 0L${d} ${-w/2+w*i/7}L${d} ${-w/2+w*(i+1)/7}Z`:`M0 0L${r*Math.cos(a)} ${r*Math.sin(a)} A${r} ${r} 0 0 1 ${r*Math.cos(b)} ${r*Math.sin(b)}Z`} fill={c} opacity=".65"/>})}{groupProjection>0&&<line x1={X(0)} x2={X(groupProjection)} y1={oy} y2={oy} stroke={gold} strokeDasharray="4 3"/>}{travel>0&&<g stroke={gold} fill="none"><path d={`M${X(groupProjection)} ${oy}H${ox}m-6 -4l6 4l-6 4`}/></g>}<circle cx={X(0)} cy={oy} r="3" fill={gold}/><circle cx={ox} cy={oy} r="2" fill={color}/><g fill="var(--text-secondary)" fontSize="8" textAnchor="middle">{ticks(xmin,xmax).filter((_,i)=>i%Math.max(1,Math.ceil(46/(step*scale)))===0).map(x=><text key={x} x={X(x)} y={Y(-ymax)+10}>{label(x)}</text>)}<text x="120" y="198">{step===5?'5 × 5 ft grid':`${fmt(step)} grid (zoomed out)`} · overhead view</text><text x={X(0)} y={oy-6}>Caster</text></g></svg><p><strong>{description}</strong></p>{groupProjection>0&&<p>Origin displaced {fmt(groupProjection)} from caster.</p>}{travel>0&&<p>Travel distance: {fmt(travel)} (direction chosen at casting).</p>}{detailed&&effect.element!=="ward"&&<p>Exact area: {g.area.toFixed(2)} ft² · radius: {g.radius.toFixed(2)} ft · volume: {g.volume===null?"Undefined":g.volume.toFixed(2)+" ft³"}</p>}</>;};
 const groups=connectedGroups(parts.map(p=>p.id),visibleLinks);
 const canPrepare = allowPreparation && scope === "player" && parts.length > 0 &&
   !effects.some(effect => effect.warnings.length);

 function clearDraft() {
   setDraftId(crypto.randomUUID());
   setRegisteredEdit(null);
   setReplacementId(null);
   setRegistryMessage("");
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
   if (!registeredEdit || !parts.length || effects.some(effect => effect.warnings.length)) return;
   const ids = parts.map(part => part.id);
   const projection = 10 * effects.reduce((sum, effect) => sum + (effect.element === "force" ? 0 : effect.projection), 0);
   const facts = candidateRules({ ids, effects, links: visibleLinks, angle, family, projection, duration: time });
   const inscription = { parts: positioned, links: visibleLinks, family, time, angle };
   setRegistryMessage("");
   setRegistryError("");
   try {
     const updated = replaceRegisteredInscription(loadRegistry(), registeredEdit.id, registeredEdit.originalKey, inscription, facts);
     saveRegistry(updated);
     setRegisteredEdit({ ...registeredEdit, originalKey: inscriptionKey(inscription) });
     setRegistered(updated);
     setRegistryMessage(`${registeredEdit.name} updated in the Spell Registry.`);
   } catch (error) {
     setRegistryError(error instanceof Error ? error.message : "Could not update the registered spell.");
   }
 }

 async function savePreparation() {
   const name = preparationName?.trim();
   if (!canPrepare || !name || saving.current) return;
   saving.current = true;
   setPreparing(true);
   setPreparationError("");
   setPreparationMessage("");
   const inscription = { parts: positioned, links: visibleLinks, family, time, angle };
   const strokeColors = Object.fromEntries(parts.map(part => [part.id, recognized(part.sigil).strokeColors]));
   const manifestations = groups.map(ids => {
     const es = ids.map(id => effects[parts.findIndex(part => part.id === id)]);
     const edges = visibleLinks.filter(link => ids.includes(link.a.id) && ids.includes(link.b.id));
     const projection = 10 * es.reduce((sum, effect) => sum + (effect.element === "force" ? 0 : effect.projection), 0);
     const combat = combatProfile({ ids, effects: es, links: edges, angle, family, projection, duration: time });
     const results = interpret(es, ids, edges).results;
     const effectName = combat.mental ? "Mental Ward" : results.map(result => result.name).join(" ? ") || es.map(effect => effect.nature).join(" ? ");
     const rawPower = Math.max(combat.power, combat.defense);
     const damageType = combat.power >= combat.defense && combat.type ? ` · ${combat.type}` : "";
     const power = rawPower > 0 ? `Power: ${Math.max(1, Math.round(rawPower))}${damageType}` : "";
     const quantities = es.flatMap(effect => {
       if (effect.element === "water") return [`${fmt(effect.energy)} gal water`];
       if (effect.element === "matter") return [`${fmt(effect.energy * 5)} lb matter`];
       if (effect.element === "air") return [`${fmt(effect.intensity * 5)} mph wind`];
       if (effect.element === "light") return [`${fmt(Math.abs(effect.energy) * 100)} lumens ${effect.energy < 0 ? "suppressed" : "generated"}`];
       return [];
     });
     return [effectName, ...quantities, power, combat.condition,
       projection > 0 ? `Origin ${fmt(projection)} ft away` : "",
       combat.movement > 0 ? `Travel ${fmt(combat.movement)} ft` : ""].filter(Boolean).join(" · ");
   });
   try {
     await withPreparedSpellLock(() => prepareSpell(localStorage, draftId, {
       id: crypto.randomUUID(), name, inscription, strokeColors, manifestations,
     }));
     clearDraft();
     setPreparationMessage(`${name} saved to your Grimoire.`);
   } catch (error) {
     setPreparationError(error instanceof Error ? error.message : "Could not save the prepared spell.");
   } finally {
     saving.current = false;
     setPreparing(false);
   }
 }
 const preview=<>{groups.map((ids,i)=>{const members=ids.map(id=>parts.findIndex(p=>p.id===id));const es=members.map(j=>effects[j]);const p=10*es.reduce((sum,e)=>sum+(e.element==="force"?0:e.projection),0);const edges=visibleLinks.filter(l=>ids.includes(l.a.id)&&ids.includes(l.b.id));const context={ids,effects:es,links:edges,angle,family,projection:p,duration:time};const inscription={parts:positioned.filter(q=>ids.includes(q.id)),links:edges,family,time,angle};const recognizedSpell=recognizeSpell(context,inscription);const combat=combatProfile(context);const description=describeManifestation(context,combat);const rawPower=Math.max(combat.power,combat.defense);const power=rawPower>0?Math.max(1,Math.round(rawPower)):0;return <div key={ids.join("-")} className="spell-math">{recognizedSpell&&<h3>{recognizedSpell.name}</h3>}{scope!=="practice"&&!registeredEdit&&!es.some(e=>e.warnings.length)&&<button onClick={()=>setRegistration({id:ids.join("-"),rules:candidateRules(context),inscription})}>{scope==="dm"?"Register Spell":"Submit Spell"}</button>}{registration?.id===ids.join("-")&&(scope==="dm"?<RegistryEditor inscription={registration.inscription} rules={registration.rules} onSave={()=>setRegistration(null)} onCancel={()=>setRegistration(null)}/>:<SubmissionEditor rules={registration.rules} inscription={registration.inscription} onClose={()=>setRegistration(null)}/>)}{i===0&&<p>Ink Cost: {ink.toFixed(2)} units</p>}<p>{members.map(j=>parts[j].sigil.name).join(" · ")}</p><p>Duration: {durations[time]}</p>{power>0&&<p>Power: {power}{combat.power>=combat.defense&&combat.type&&<> · Damage Type: {combat.type}</>}</p>}{es.filter(e=>["water","matter","air","light"].includes(e.element)).map((e,j)=><p key={j}>{e.element==="water"?`${fmt(e.energy)} gal water`:e.element==="matter"?`${fmt(e.energy*5)} lb matter`:e.element==="air"?`${fmt(e.intensity*5)} mph wind`:`${fmt(Math.abs(e.energy)*100)} lumens ${e.energy<0?"suppressed":"generated"}`}</p>)}{description ? <><p>{description}</p>{recognizedSpell?.description.trim() && recognizedSpell.description !== description && <details>
   <summary>Registered description</summary>
   <p>{recognizedSpell.description}</p>
 </details>}</>
 : <p>{recognizedSpell?.description ?? (combat.mental ? "Mental Ward" : interpret(es,ids,edges).results.map(r=>r.name).join(" · ") || es.map(e=>e.nature).join(" · "))} {combat.condition && `Condition: ${combat.condition}.`}</p>}{renderGeometry(prismatic(context)?es.find(e=>e.element==="light")!:(es.find(e=>e.element==="ward")??es.reduce((a,b)=>a.area>=b.area?a:b)),p,prismatic(context)?es.filter(e=>e.element==="light"):es,prismatic(context),combat.movement)}{detailed&&<><h3>Mathematical Analysis</h3>{members.map(j=><p key={parts[j].id}>{parts[j].sigil.name}: {fmt(effects[j].baseEnergy)} × {fmt(effects[j].affinity)} = {fmt(effects[j].energy)}; area factor = {fmt(effects[j].area)}; Intensity = {fmt(effects[j].energy)} / {fmt(effects[j].area)} = {fmt(effects[j].intensity)}</p>)}{power>0&&<p>Power: {fmt(rawPower)} → {power}</p>}</>}</div>})}</>;
 return <div className="rune-creator practice-page spell-workshop" inert={preparing}><aside className="rune-library workshop-library">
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
     <svg viewBox="-40 -40 80 80" width="64">{drawing(sigil, 36)}</svg>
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
 </aside><div className="rune-workspace"><div className="rune-toolbar"><label><select aria-label="Spell border" className="practice-sigil-name" value={family} onChange={e=>setFamily(e.target.value as "radial"|"rectilinear")}><option value="radial">Radial</option><option value="rectilinear">Rectilinear</option></select></label><button className={mode==='application'?'selected':''} onClick={()=>{setMode('application');setPort(null)}} aria-label="Directional connection">→</button><button className={mode==='erase'?'selected':''} onClick={()=>{setMode('erase');setPort(null)}}>Erase</button><button onClick={()=>{clearDraft();setPreparationMessage("");}}>Clear</button></div><section className="matrix-container"><svg ref={svg} viewBox="0 0 440 440" width="100%" style={{maxHeight:"65vh",touchAction:'none'}}>
 
 <defs><marker id="spell-arrow" markerWidth="7" markerHeight="7" refX="3" refY="3" orient="auto"><path d="M0 0L4 3L0 6" fill="none" stroke={gold} strokeWidth="1"/></marker><marker id="spell-mutual" markerWidth="16" markerHeight="8" refX="8" refY="4" orient="auto"><path d="M2 4L6 1M2 4L6 7M14 4L10 1M14 4L10 7" fill="none" stroke={gold} strokeWidth="1"/></marker></defs><circle cx="220" cy="220" r="195" fill="none" stroke={gold}/> <CastingOrnaments family={family} /><Lens radius={162} value={angle} onChange={setAngle} label="Aperture Lens" color={gold}/><Lens radius={SPELL_TEMPORAL_RADIUS} value={time*30} onChange={v=>setTime(v/30)} label="Temporal Lens" thick color={gold}/>
 {visibleLinks.map(l=>{const r=route(l.a,l.b);const mutual=visibleLinks.some(q=>q.a.id===l.b.id&&q.b.id===l.a.id);if(mutual&&l.a.id>l.b.id)return null;return <g key={l.a.id+l.b.id}><path d={r.path} fill="none" stroke={gold} strokeWidth="1.8" markerMid={mutual?"url(#spell-mutual)":"url(#spell-arrow)"}/><path d={r.path} fill="none" stroke="transparent" strokeWidth="12" style={{cursor:mode==='erase'?'pointer':'default'}} onClick={()=>{if(mode==='erase')setLinks(old=>old.filter(q=>q!==l&&!(mutual&&q.a.id===l.b.id&&q.b.id===l.a.id)))}}/></g>})}
 {port&&neighbors(port.id,port.target)&&<path d={route(port,{id:port.target,target:port.id}).path} fill="none" stroke={gold} strokeDasharray="4 3" pointerEvents="none"/>}
 {positioned.map(p=><g key={p.id}><g transform={`translate(${p.x} ${p.y})`}><circle r={radius} fill="transparent" stroke={replacementId === p.id ? gold : "none"} strokeDasharray="4 3"
   style={{cursor: mode === "erase" || registeredEdit ? "pointer" : "default"}}
   role={registeredEdit ? "button" : undefined} tabIndex={registeredEdit ? 0 : undefined}
   aria-label={registeredEdit ? `Select ${p.sigil.name} for replacement` : undefined}
   aria-pressed={registeredEdit ? replacementId === p.id : undefined}
   onKeyDown={event => {
     if (registeredEdit && (event.key === "Enter" || event.key === " ")) {
       event.preventDefault();
       setReplacementId(current => current === p.id ? null : p.id);
     }
   }}
   onClick={() => {
     if (mode === "erase") remove(p.id);
     else if (registeredEdit) setReplacementId(current => current === p.id ? null : p.id);
   }} /><g pointerEvents="none">{drawing(p.sigil,radius)}</g></g>{positioned.filter(q=>neighbors(p.id,q.id)).map(q=>{const v={id:p.id,target:q.id},xy=endpoint(v);return <g key={q.id} role="button" tabIndex={0} aria-label={`Connection from ${p.sigil.name} toward ${q.sigil.name}`} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();connect(v)}}} onClick={()=>connect(v)} style={{cursor:'pointer'}}><circle cx={xy.x} cy={xy.y} r="6" fill="transparent"/><circle cx={xy.x} cy={xy.y} r={port?.id===p.id&&port.target===q.id?4:2.5} fill={gold}/></g>})}</g>)}
 </svg></section><div className="matrix-information">{effects.some(effect => effect.element === "ward") ? "Ward" : shape} · {angle}° · {durations[time]} · {parts.length}/{capacity} sigils</div></div><aside className="rune-library workshop-analysis"><section className="library-group"><h2>Manifestation</h2>
 {registeredEdit && <div className="prepared-save">
   <h3>{registeredEdit.name}</h3>
   <p>Select a placed sigil to replace it without changing its links.</p>
   <button type="button" disabled={!parts.length || effects.some(effect => effect.warnings.length)}
     onClick={saveRegistryUpdate}>Update Registered Spell</button>
   {registryMessage && <p role="status">{registryMessage}</p>}
   {registryError && <p role="alert">{registryError}</p>}
 </div>}
 {canPrepare && preparationName === null && <button type="button" onClick={() => {
   setPreparationName(groups.length === 1 ? recognizeSpell({
     ids: groups[0], effects, links: visibleLinks, angle, family, projection: 0, duration: time,
   }, { parts: positioned, links: visibleLinks, family, time, angle })?.name ?? "" : "");
   setPreparationMessage("");
 }}>Save to Grimoire</button>}
 {canPrepare && preparationName !== null && <form className="registry-editor prepared-save"
   onSubmit={event => { event.preventDefault(); void savePreparation(); }}>
   <label>Spell name<input autoFocus value={preparationName} onChange={event => setPreparationName(event.target.value)} /></label>
   <div className="registry-editor-actions">
     <button type="submit" disabled={!preparationName.trim() || preparing}>Save Spell</button>
     <button type="button" onClick={() => {setPreparationName(null);setPreparationError("");}}>Cancel</button>
   </div>
 </form>}
 {preparationMessage && <p role="status">{preparationMessage}</p>}
 {preparationError && <p role="alert">{preparationError}</p>}
 {!parts.length?<p>Add a sigil to begin.</p>:<>{preview}</>}</section></aside></div>
}
