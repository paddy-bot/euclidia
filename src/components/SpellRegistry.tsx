import { issuePreparedGrant, MAX_PREPARED_GRANT_QUANTITY, type GrimoireReference } from "../engine/grimoireTransfer";
import { saveOnEnter } from "./saveOnEnter";
import SpellPreview from "./SpellPreview";
import LibraryTransfer from "./LibraryTransfer";
import {useState} from 'react';
import ConfirmDialog from './ConfirmDialog';
import {loadRegistry,saveRegistry,type RegisteredSpell,type Rule} from '../engine/spellRecognition';
import {inscriptionKey,type Inscription} from '../engine/inscription';
import { complexityIssue, GM_CASTING_LIMITS, PLAYER_CASTING_LIMITS, playerCastingLimits } from "../engine/castingPolicy";
import { loadGameSettings } from "../settings/game";
interface RegistryEditorProps {
  rules: Rule[];
  inscription?: Inscription;
  existing?: RegisteredSpell;
  onSave: () => void;
  onCancel: () => void;
  initialName?: string;
  initialDescription?: string;
  submissionId?: string;
}

export function RegistryEditor({
  rules, inscription, existing, onSave, onCancel, initialName = "", initialDescription = "", submissionId,
}: RegistryEditorProps) {
  const [name, setName] = useState(existing?.name ?? initialName);
  const [description, setDescription] = useState(existing?.description ?? initialDescription);
  const [error, setError] = useState("");
  const drawing = existing?.inscription ?? inscription;

  function save() {
    const trimmedName = name.trim();
    if (!trimmedName) return;

    try {
      if (!existing && drawing) {
        const issue = complexityIssue(drawing, submissionId ? PLAYER_CASTING_LIMITS : GM_CASTING_LIMITS);
        if (issue) { setError(issue); return; }
      }
      const items = loadRegistry();
      if (items.some(item => item.id !== existing?.id && (
        item.name.toLowerCase() === trimmedName.toLowerCase() ||
        (drawing && item.inscription && inscriptionKey(item.inscription) === inscriptionKey(drawing))
      ))) {
        setError("This name or inscription is already registered.");
        return;
      }
      if (!drawing && !existing) {
        setError("Original drawing unavailable. Recreate the spell in Lab.");
        return;
      }
      const item: RegisteredSpell = {
        id: existing?.id ?? crypto.randomUUID(), name: trimmedName, description: description.trim(),
        active: existing?.active ?? true, rules: [], facts: existing?.facts ?? rules, inscription: drawing,
        source: existing?.source ?? (submissionId ? "player" : "dm"),
        submissionId: existing?.submissionId ?? submissionId,
      };
      saveRegistry([...items.filter(spell => spell.id !== item.id), item]);
      onSave();
    } catch {
      setError("Unable to save registry.");
    }
  }

  return <form className="library-group registry-editor" onSubmit={event => { event.preventDefault(); save(); }}
    onKeyDown={event => saveOnEnter(event, save)}>
    <h3>{existing ? "Edit registered spell" : "Register Spell"}</h3>
    <div className={existing?.inscription ? "registry-editor-layout has-inscription" : "registry-editor-layout"}>
      <div className="registry-editor-fields">
        <label>Spell name<input value={name} onChange={event => setName(event.target.value)} /></label>
        <label>Description<textarea value={description} onChange={event => setDescription(event.target.value)} /></label>
        {error && <p role="alert">{error}</p>}
        <div className="registry-editor-actions">
          <button type="submit" disabled={!name.trim()}>Save Spell</button>
          <button type="button" onClick={onCancel}>Cancel</button>
        </div>
      </div>
      {existing?.inscription && <SpellPreview drawing={existing.inscription} />}
    </div>
  </form>;
}
type Submission={id:string;name:string;description:string;rules:Rule[];inscription:Inscription;status:'Pending'|'Approved'|'Rejected'};
const submissionKey='euclidia.submissions.v1';
function loadSubmissions():Submission[]{try{return JSON.parse(localStorage.getItem(submissionKey)||'[]')}catch{return []}}
function saveSubmissions(s:Submission[]){localStorage.setItem(submissionKey,JSON.stringify(s))}
export function SubmissionEditor({ rules, inscription, onClose }: {
  rules: Rule[]; inscription: Inscription; onClose: () => void;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const restriction = complexityIssue(inscription, playerCastingLimits(loadGameSettings().playerConnectionStageLimit));

  function submit() {
    const trimmedName = name.trim();
    if (!trimmedName || restriction) return;
    saveSubmissions([...loadSubmissions(), {
      id: crypto.randomUUID(), name: trimmedName, description, rules, inscription, status: "Pending",
    }]);
    onClose();
  }

  return <form className="library-group registry-editor" onSubmit={event => { event.preventDefault(); submit(); }}
    onKeyDown={event => saveOnEnter(event, submit)}>
    <h3>Submit Spell for Review</h3>
    <label>Proposed name<input value={name} onChange={event => setName(event.target.value)} /></label>
    <label>Description<textarea value={description} onChange={event => setDescription(event.target.value)} /></label>
    {restriction && <p role="alert">{restriction}</p>}
    <button type="submit" disabled={!name.trim() || !!restriction}>Submit for review</button>
    <button type="button" onClick={onClose}>Cancel</button>
  </form>;
}
function IssuePreparedCopies({ spell }: { spell: GrimoireReference }) {
 const [quantity, setQuantity] = useState("1");
 const [error, setError] = useState("");
 return <form className="registry-editor-actions prepared-grant-form" onSubmit={event => {
   event.preventDefault();
   setError("");
   try {
     const grant = issuePreparedGrant(spell, Number(quantity));
     const url = URL.createObjectURL(new Blob([JSON.stringify(grant, null, 2)], { type: "application/json" }));
     const link = document.createElement("a");
     link.href = url;
     link.download = "euclidia-prepared-copies.json";
     document.body.append(link);
     link.click();
     link.remove();
     window.setTimeout(() => URL.revokeObjectURL(url), 1000);
   } catch (cause) {
     setError(cause instanceof Error ? cause.message : "Could not issue prepared copies.");
   }
 }}>
   <label>Copies <input type="number" min="1" max={MAX_PREPARED_GRANT_QUANTITY} required value={quantity}
     onChange={event => setQuantity(event.target.value)} /></label>
   <button type="submit">Issue Prepared Copies</button>
   {error && <p role="alert">{error}</p>}
 </form>;
}

export default function SpellRegistry(){
 const [items,setItems]=useState(loadRegistry);const [submissions,setSubmissions]=useState(loadSubmissions);const [edit,setEdit]=useState<RegisteredSpell|null>(null);const [review,setReview]=useState<string|null>(null);const [folders,setFolders]=useState<Record<string,boolean>>({});const [expanded,setExpanded]=useState<string|null>(null);const [drop,setDrop]=useState<boolean|null>(null);const [drag,setDrag]=useState<string|null>(null);const [deleting,setDeleting]=useState<RegisteredSpell|null>(null);
 const refresh=()=>{setItems(loadRegistry());setEdit(null)};
 function status(id:string,status:Submission['status']){const next=submissions.map(x=>x.id===id?{...x,status}:x);saveSubmissions(next);setSubmissions(next);setReview(null);refresh()}
 function isPlayer(s:RegisteredSpell){return s.source==='player'||(!s.source&&submissions.some(x=>x.status==='Approved'&&x.name===s.name))}
 function move(active:boolean,id?:string){saveRegistry(loadRegistry().map(s=>(!id||s.id===id)?{...s,active}:s));refresh();setDrag(null);setDrop(null)}
 function group(active:boolean){const list=items.filter(s=>s.active===active);return <section className={'library-group'+(drop===active?' drop-target':'')} onDragOver={e=>{if(!drag)return;e.preventDefault();e.dataTransfer.dropEffect='move';setDrop(active)}} onDragLeave={e=>{if(!(e.relatedTarget instanceof Node&&e.currentTarget.contains(e.relatedTarget)))setDrop(null)}} onDrop={e=>{e.preventDefault();const id=e.dataTransfer.getData('text/plain');if(drag&&id===drag)move(active,id);setDrop(null)}}><div className="library-group-heading"><h3>{active?'Active Spells':'Inactive Spells'}</h3><div className="library-group-tools"><span>{list.length}</span><button className="library-action bulk-library-action" disabled={!list.length} title={active?'Deactivate all spells':'Activate all spells'} aria-label={active?'Deactivate all spells':'Activate all spells'} onClick={()=>move(!active)}>{active?'→':'←'}</button></div></div>{!list.length&&<p className="empty-library">Drag spells here to {active?'activate':'deactivate'} them.</p>}{[false,true].map(player=>{const folder=list.filter(s=>isPlayer(s)===player);const key=`${active}-${player}`;const open=folders[key]??!player;return <div key={key} className="registry-folder"><button className="registry-folder-heading" aria-expanded={open} onClick={()=>setFolders(old=>({...old,[key]:!open}))}><span>{open?"▾":"▸"} {player?"Player Spells":"GM Spells"}</span><span>{folder.length}</span></button>{open&&folder.map(s=><div key={s.id}><div className={'library-entry'+(drag===s.id?' dragging':'')+(expanded===s.id?' expanded':'')} draggable onDragStart={e=>{e.dataTransfer.setData('text/plain',s.id);e.dataTransfer.effectAllowed='move';setDrag(s.id);setExpanded(null)}} onDragEnd={()=>{setDrag(null);setDrop(null)}}><div className="library-entry-main"><span className="drag-handle" aria-hidden="true">⠿</span><button className="library-select" aria-expanded={expanded===s.id} onClick={()=>setExpanded(expanded===s.id?null:s.id)}>{s.inscription && <SpellPreview drawing={s.inscription} thumbnail />}<div className="library-entry-details"><strong>{s.name}</strong><span>{s.facts?.find(f=>f.key==='elements')?.value??'Registered spell'}</span></div></button></div><div className="library-actions"><button className="library-action" title="Edit spell" aria-label={'Edit '+s.name} onClick={()=>setEdit(s)}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M12 20H21M16 4L20 8M4 16L16 4A2.8 2.8 0 0 1 20 8L8 20L3 21Z"/></svg></button><button className="library-action delete-action" title="Delete spell" aria-label={'Delete '+s.name} onClick={()=>setDeleting(s)}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M3 6H21M9 6V3H15V6M5 6L6 21H18L19 6M10 10V17M14 10V17"/></svg></button></div></div>{expanded===s.id&&<div className="registry-detail"><p>{s.description}</p>{s.inscription?<><SpellPreview drawing={s.inscription}/><small>Inscription schematic · {s.inscription.family} · {s.inscription.angle}° · temporal index {s.inscription.time}</small>{s.active && <IssuePreparedCopies spell={{ id: s.id, name: s.name, description: s.description, inscription: s.inscription }} />}</>:<p>Legacy entry: recreate in Lab to enable exact recognition.</p>}</div>}</div>)}</div>})}</section>}
 return <section className="registry-management rune-library spell-registry"><LibraryTransfer heading="Spell Library" kind="spells" combined onImport={refresh} />{edit&&<RegistryEditor key={edit.id} rules={edit.rules} existing={edit} onSave={refresh} onCancel={()=>setEdit(null)}/>}<div className="registry-columns">{group(true)}{group(false)}</div>{<section className="library-group"><button className="registry-folder-heading" aria-expanded={folders.submissions??false} onClick={()=>setFolders(old=>({...old,submissions:!old.submissions}))}><span>{folders.submissions?"▾":"▸"} Player Submissions</span><span>{submissions.filter(s=>s.status==='Pending').length} pending</span></button>{folders.submissions&&<>{!submissions.length&&<p className="empty-library">No submissions yet.</p>}{submissions.map(s=><article key={s.id} className="library-group"><h4>{s.name} · {s.status}</h4><p>{s.description}</p>{s.status==='Pending'&&<div className="registry-review-actions"><button onClick={()=>setReview(s.id)}>Review</button><button onClick={()=>status(s.id,'Rejected')}>Reject</button></div>}{review===s.id&&<><SpellPreview drawing={s.inscription}/><RegistryEditor rules={s.rules} inscription={s.inscription} initialName={s.name} initialDescription={s.description} submissionId={s.id} onSave={()=>status(s.id,'Approved')} onCancel={()=>setReview(null)}/></>}</article>)}</>}</section>}{deleting&&<ConfirmDialog title={'Delete '+deleting.name+'?'} confirmLabel="Delete Spell" onCancel={()=>setDeleting(null)} onConfirm={()=>{saveRegistry(loadRegistry().filter(x=>x.id!==deleting.id));setDeleting(null);refresh()}}/>}</section>
}
