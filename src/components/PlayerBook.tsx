import { SigilThumbnail } from "./SigilDrawing";
import { recognizeRunes } from "../engine/recognition";
import { loadRunes } from "../engine/runes";
import CastingCircleHelp from "./CastingCircleHelp";
import {useRef,useState,type ReactNode} from 'react';
import {type Stroke} from '../engine/runes';
import CastingMatrix from './CastingMatrix';
import {getGridSpacing} from '../engine/geometry';
export interface RecordedSpell {id:string;name:string;notes:string;diameter:number;strokes:Stroke[];temporalIndex:number;aperture?:number}
export type RecordedSigil = RecordedSpell;
export interface RecordedRune {id:string;name:string;notes:string;strokes:Stroke[]}
export function readLocal<T>(key:string,fallback:T):T {try{return JSON.parse(localStorage.getItem(key)??'null')??fallback}catch{return fallback}}
function Notes(){const ref=useRef<HTMLDivElement>(null);const [initial]=useState(()=>readLocal('euclidia.notes.v1',''));function save(){if(ref.current)localStorage.setItem('euclidia.notes.v1',JSON.stringify(ref.current.innerHTML));}function command(cmd:string,value?:string){ref.current?.focus();document.execCommand(cmd,false,value);save();}return <><div className="notes-toolbar">{[['Bold','bold'],['Italic','italic'],['Underline','underline'],['Strike','strikeThrough'],['Heading','formatBlock','h3'],['Paragraph','formatBlock','p'],['Bullets','insertUnorderedList'],['Numbered','insertOrderedList'],['Undo','undo'],['Redo','redo']].map(([label,cmd,value])=><button key={cmd+label} onMouseDown={e=>e.preventDefault()} onClick={()=>command(cmd,value)}>{label}</button>)}</div><div ref={ref} className="personal-notes" contentEditable suppressContentEditableWarning role="textbox" aria-label="Personal Notes" aria-multiline="true" onInput={save} onPaste={e=>{e.preventDefault();command('insertText',e.clipboardData.getData('text/plain'));}} dangerouslySetInnerHTML={{__html:initial}}/><small>Notes saved automatically on this device.</small></>}
export default function PlayerBook({page,book,onChange,onOpen,allowGrimoire,allowReference,personalRunes,onRunesChange,preparedSpells,sigilKey="euclidia.savedSigils.v1"}:{sigilKey?:string;preparedSpells?:ReactNode;page:string;book:RecordedSpell[];onChange:(b:RecordedSpell[])=>void;onOpen:(s:RecordedSpell)=>void;allowGrimoire:boolean;allowReference:boolean;personalRunes:RecordedRune[];onRunesChange:(s:RecordedRune[])=>void}){const [section,setSection]=useState("Spells");const [,refreshSigils]=useState(0);const runes=page==="Grimoire"&&section==="Collections"?loadRunes():[];return <>{page==="Grimoire"&&<nav className="rune-toolbar grimoire-spell-nav" aria-label="Grimoire sections">{[{ id: "Collections", label: allowReference ? "Runes & Sigils" : "Sigils" }, { id: "Spells", label: "Spells" }].map(tab =>
  <button key={tab.id} className={section===tab.id?"selected":""} onClick={()=>setSection(tab.id)}>{tab.label}</button>)}<CastingCircleHelp topic="grimoire" /></nav>}{page==="Grimoire"&&section==="Spells"&&allowGrimoire&&preparedSpells}{page==="Grimoire"&&section==="Spells"&&allowGrimoire&&(!preparedSpells || book.length>0)&&<section className="library-group collection-grid"><h2>Grimoire</h2>{!book.length&&<p>Your Grimoire is empty. Record a drawing to prepare a spell.</p>}{book.map(s=><div className="book-row" key={s.id}><button className="book-page" onClick={()=>onOpen(s)}><div className="book-preview"><CastingMatrix diameter={s.diameter} temporalIndex={s.temporalIndex} aperture={s.aperture??0}>{s.strokes.map((line,i)=><polyline key={i} points={line.map(p=>`${220+p.x*getGridSpacing(s.diameter)},${220-p.y*getGridSpacing(s.diameter)}`).join(' ')} stroke="#C9B47D" strokeWidth="3" fill="none"/>)}</CastingMatrix></div><span><strong>{s.name}</strong><small>{s.notes}</small></span></button><button aria-label={`Delete ${s.name}`} onClick={()=>{if(confirm(`Delete ${s.name}?`))onChange(book.filter(b=>b.id!==s.id))}}>×</button></div>)}</section>}{((page==="Grimoire" && section==="Collections") || (page==="Runes" && allowReference)) &&
  <div className={`grimoire-spread grimoire-collections${page==="Runes" || !allowReference ? " single-collection" : ""}`}>
    {allowReference && <section className="grimoire-page collection-grid rune-tiles">
  <h2>Runes</h2>
  {!personalRunes.length && <p>Your collection is empty. Use Record Rune in the Lab to add a drawing.</p>}
  {personalRunes.map(rune => {
    const points = rune.strokes.flat();
    const xs = points.map(point => point.x), ys = points.map(point => point.y);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
    const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    const scale = 44 / Math.max(1, Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
    return <article className="rune-reference-tile" key={rune.id}>
      <svg viewBox="0 0 64 64" width="60" height="60" aria-hidden="true">
        {rune.strokes.map((line, index) => <polyline key={index}
          points={line.map(point => `${32 + (point.x - cx) * scale},${32 - (point.y - cy) * scale}`).join(" ")}
          stroke="var(--matrix-accent)" strokeWidth="2.5" fill="none" />)}
      </svg>
      <strong>{rune.name}</strong>
      {rune.notes && <p>{rune.notes}</p>}
      <div className="tile-actions">
        <button type="button" className="library-action" aria-label={`Edit ${rune.name}`} onClick={() => {
          const name = prompt("Rune name", rune.name);
          if (!name?.trim()) return;
          const notes = prompt("Personal notes", rune.notes);
          if (notes === null) return;
          onRunesChange(personalRunes.map(item => item.id === rune.id ? { ...item, name: name.trim(), notes } : item));
        }}>
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            <path d="M12 20H21M16 4L20 8M4 16L16 4A2.8 2.8 0 0 1 20 8L8 20L3 21Z" />
          </svg>
        </button>
        <button type="button" className="library-action delete-action" aria-label={`Delete ${rune.name}`} onClick={() => {
          if (confirm(`Delete ${rune.name}?`)) onRunesChange(personalRunes.filter(item => item.id !== rune.id));
        }}>
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            <path d="M3 6H21M9 6V3H15V6M5 6L6 21H18L19 6M10 10V17M14 10V17" />
          </svg>
        </button>
      </div>
    </article>;
  })}
</section>}
    {page==="Grimoire" && <section className="grimoire-page collection-grid sigil-tiles"><h2>Sigils</h2>{readLocal<RecordedSigil[]>(sigilKey,[]).map(s=><div className="book-row" key={s.id}><button className="book-page" onClick={()=>onOpen(s)}><div className="book-preview"><SigilThumbnail sigil={s} colors={recognizeRunes(s.strokes,runes).strokeColors} /></div><span>{s.name}</span></button><div className="tile-actions">
  <button type="button" className="library-action delete-action" aria-label={`Delete ${s.name}`} onClick={() => {
    localStorage.setItem(sigilKey, JSON.stringify(readLocal<RecordedSigil[]>(sigilKey, []).filter(item => item.id !== s.id)));
    refreshSigils(version => version + 1);
  }}>&times;</button>
</div></div>)}</section>}
  </div>}{page==="Notes"&&<section className="library-group"><h2>Notes</h2><Notes/></section>}</>}
