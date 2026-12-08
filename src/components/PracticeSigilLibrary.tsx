import {useMemo} from "react";
import type {RecordedSigil} from "./PlayerBook";
import { hasGreatElement } from "../engine/recognition";
import { SigilThumbnail } from "./SigilDrawing";
import {recognizeRunes} from "../engine/recognition";
import {loadRunes} from "../engine/runes";
import SigilLibraryGroups from "./SigilLibraryGroups";

import type { SigilScope } from "../engine/libraryTransfer";
export default function PracticeSigilLibrary({saved,onChange,onEdit,editingId,runes,scope,onImport}:{scope:SigilScope;onImport:()=>void;saved:RecordedSigil[];onChange:(next:RecordedSigil[])=>void;onEdit:(s:RecordedSigil)=>void;editingId?:string;runes:ReturnType<typeof loadRunes>}){
 const analyses=useMemo(()=>new Map(saved.map(s=>[s, recognizeRunes(s.strokes,runes)])),[saved,runes]);
 return <aside className="rune-library workshop-library"><section className="library-group"><SigilLibraryGroups scope={scope} onImport={onImport} sigils={saved} runes={runes} recognize={s=>analyses.get(s)!} renderCard={(s,result)=><div className={`workshop-sigil-card${editingId===s.id?" editing-sigil":""}`} key={s.id}><SigilThumbnail sigil={s} colors={result.strokeColors} great={hasGreatElement(result)} /><div><strong>{s.name}</strong>{s.dependencyReview && <small title={s.dependencyReview}>Rune review needed</small>}</div><div className="sigil-card-actions"><button aria-label={`Edit ${s.name}`} title="Edit sigil" onClick={()=>onEdit(s)}>✎</button><button disabled={editingId===s.id} aria-label={`Delete saved ${s.name}`} title="Delete saved sigil" onClick={()=>onChange(saved.filter(item => item.id !== s.id))}>×</button></div></div>} /></section></aside>
}
