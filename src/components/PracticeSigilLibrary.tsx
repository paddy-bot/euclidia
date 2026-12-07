import {useState,useMemo} from "react";
import type {RecordedSigil} from "./PlayerBook";
import {getGridSpacing,getRingLayout} from "../engine/geometry";
import {recognizeRunes} from "../engine/recognition";
import {loadRunes} from "../engine/runes";
import LibraryTransfer from "./LibraryTransfer";
import type { SigilScope } from "../engine/libraryTransfer";
import ConfirmDialog from "./ConfirmDialog";
export default function PracticeSigilLibrary({saved,onChange,onEdit,editingId,runes,scope,onImport}:{scope:SigilScope;onImport:()=>void;saved:RecordedSigil[];onChange:(next:RecordedSigil[])=>void;onEdit:(s:RecordedSigil)=>void;editingId?:string;runes:ReturnType<typeof loadRunes>}){
 const [pending,setPending]=useState<RecordedSigil|null>(null);
 const analyses=useMemo(()=>saved.map(s=>{const result=recognizeRunes(s.strokes,runes);return {result};}),[saved,runes]);
 const gold="var(--matrix-accent)";
 return <aside className="rune-library workshop-library"><section className="library-group"><LibraryTransfer heading="Sigils" kind="sigils" scope={scope} onImport={onImport} />{!saved.length&&<p>No saved sigils yet.</p>}{saved.map((s,i)=>{const {result}=analyses[i],k=36/178;return <div className={`workshop-sigil-card${editingId===s.id?" editing-sigil":""}`} key={s.id}><svg viewBox="-40 -40 80 80" width="40"><circle r="36" fill="none" stroke={gold}/><circle r={getRingLayout(s.diameter).boundary*k} fill="none" stroke={gold}/>{s.strokes.map((line,j)=><polyline key={j} points={line.map(q=>`${q.x*getGridSpacing(s.diameter)*k},${-q.y*getGridSpacing(s.diameter)*k}`).join(" ")} stroke={result.strokeColors[j]??gold} strokeWidth="1.8" fill="none"/>)}</svg><div><strong>{s.name}</strong></div><div className="sigil-card-actions"><button aria-label={`Edit ${s.name}`} title="Edit sigil" onClick={()=>onEdit(s)}>✎</button><button disabled={editingId===s.id} aria-label={`Delete saved ${s.name}`} title="Delete saved sigil" onClick={()=>setPending(s)}>×</button></div></div>})}</section>{pending&&<ConfirmDialog title={`Delete ${pending.name} from your Practice library?`} confirmLabel="Delete" onCancel={()=>setPending(null)} onConfirm={()=>{onChange(saved.filter(s=>s.id!==pending.id));setPending(null)}}/>}</aside>
}
