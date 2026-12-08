import { readSavedLibrary } from "../engine/runeRegistryClient";
import type { TemporalMode } from "../engine/temporal";
import type { ApertureConservation } from "../engine/aperture";
import LibraryTransfer from "./LibraryTransfer";
import { getGlowColor, inferRuneCategory, loadRunes } from "../engine/runes";
import CastingCircleHelp from "./CastingCircleHelp";
import {useMemo,useRef,useState,type CSSProperties,type ReactNode} from 'react';
import {type Stroke} from '../engine/runes';
import CastingMatrix from './CastingMatrix';
import { hasGreatElement, recognizeRunes } from "../engine/recognition";
import {getGridSpacing} from '../engine/geometry';
export interface RecordedSpell {dependencyReview?:string;id:string;name:string;notes:string;diameter:number;strokes:Stroke[];temporalIndex:number;temporalMode?:TemporalMode;aperture?:number;apertureConservation?:ApertureConservation}
export type RecordedSigil = RecordedSpell;
export interface RecordedRune {id:string;name:string;notes:string;strokes:Stroke[]}
export function readLocal<T>(key:string,fallback:T):T {try{return JSON.parse(readSavedLibrary(key)??'null')??fallback}catch{return fallback}}
function Notes(){const ref=useRef<HTMLDivElement>(null);const [initial]=useState(()=>readLocal('euclidia.notes.v1',''));function save(){if(ref.current)localStorage.setItem('euclidia.notes.v1',JSON.stringify(ref.current.innerHTML));}function command(cmd:string,value?:string){ref.current?.focus();document.execCommand(cmd,false,value);save();}return <><div className="notes-toolbar">{[['Bold','bold'],['Italic','italic'],['Underline','underline'],['Strike','strikeThrough'],['Heading','formatBlock','h3'],['Paragraph','formatBlock','p'],['Bullets','insertUnorderedList'],['Numbered','insertOrderedList'],['Undo','undo'],['Redo','redo']].map(([label,cmd,value])=><button key={cmd+label} onMouseDown={e=>e.preventDefault()} onClick={()=>command(cmd,value)}>{label}</button>)}</div><div ref={ref} className="personal-notes" contentEditable suppressContentEditableWarning role="textbox" aria-label="Personal Notes" aria-multiline="true" onInput={save} onPaste={e=>{e.preventDefault();command('insertText',e.clipboardData.getData('text/plain'));}} dangerouslySetInnerHTML={{__html:initial}}/><small>Notes saved automatically on this device.</small></>}
function RecordedSigilPreview({ sigil }: { sigil: RecordedSpell }) {
  const runes = loadRunes();
  const result = useMemo(() => recognizeRunes(sigil.strokes, runes), [sigil.strokes, runes]);
  const great = hasGreatElement(result);
  const spacing = getGridSpacing(sigil.diameter);
  return <div className="book-preview">
    <CastingMatrix diameter={sigil.diameter} temporalIndex={sigil.temporalIndex} temporalMode={sigil.temporalMode} aperture={sigil.aperture ?? 0}
      apertureConservation={sigil.apertureConservation} great={great}>
      {sigil.strokes.map((line, index) => <polyline key={index}
        points={line.map(point => `${220 + point.x * spacing},${220 - point.y * spacing}`).join(" ")}
        stroke={great ? result.strokeColors[index] ?? "var(--matrix-gold)" : "var(--matrix-gold)"} strokeWidth="3" fill="none" />)}
    </CastingMatrix>
  </div>;
}
export default function PlayerBook({page,book,onChange,onOpen,allowGrimoire,allowReference,personalRunes,onRunesChange,preparedSpells}:{preparedSpells?:ReactNode;page:string;book:RecordedSpell[];onChange:(b:RecordedSpell[])=>void;onOpen:(s:RecordedSpell)=>void;allowGrimoire:boolean;allowReference:boolean;personalRunes:RecordedRune[];onRunesChange:(s:RecordedRune[])=>void}){const [section,setSection]=useState("Spells");const [,refreshRunes]=useState(0);const refreshCollections = () => refreshRunes(version => version + 1);const runes=page==="Grimoire"&&section==="Runes"?loadRunes():[];return <>{page==="Grimoire"&&<nav className="rune-toolbar grimoire-spell-nav" aria-label="Grimoire sections">{[...(allowReference ? ["Runes"] : []), "Spells"].map(tab =>
  <button key={tab} className={section===tab?"selected":""} onClick={()=>setSection(tab)}>{tab}</button>)}<CastingCircleHelp topic="grimoire" /></nav>}{page==="Grimoire"&&section==="Spells"&&allowGrimoire&&preparedSpells}{page==="Grimoire"&&section==="Spells"&&allowGrimoire&&(!preparedSpells || book.length>0)&&<section className="library-group collection-grid"><h2>Grimoire</h2>{!book.length&&<p>Your Grimoire is empty. Record a drawing to prepare a spell.</p>}{book.map(s=><div className="book-row" key={s.id}><button className="book-page" onClick={()=>onOpen(s)}><RecordedSigilPreview sigil={s} /><span><strong>{s.name}</strong><small>{s.notes}</small></span></button><button aria-label={`Delete ${s.name}`} onClick={()=>{if(confirm(`Delete ${s.name}?`))onChange(book.filter(b=>b.id!==s.id))}}>×</button></div>)}</section>}{(allowReference && (page==="Runes" || (page==="Grimoire" && section==="Runes"))) &&
  <div className="grimoire-spread grimoire-collections single-collection">
    {allowReference && (page==="Runes" || section==="Runes") && <section className="grimoire-page collection-grid rune-tiles rune-book-spread">
  {page === "Grimoire" ? <LibraryTransfer heading="Runes" kind="runes" scope="player" importOnly onImport={refreshCollections} /> : <h2>Runes</h2>}
  {!personalRunes.length && !runes.some(rune => rune.active) && <p>Your collection is empty. Use Record Rune in the Lab to add a drawing.</p>}
  {(["Element", "Modifier", undefined] as const).map(category => {
    const entries = [...personalRunes.map(rune => ({ ...rune, category: inferRuneCategory(rune.strokes) })), ...runes.filter(rune => rune.active && !personalRunes.some(note => note.id === rune.id))
    .map(rune => ({ id: rune.id, name: rune.name, notes: rune.description, strokes: rune.strokes, reference: true, category: rune.category, color: getGlowColor(rune) }))].filter(rune => rune.category === category);
    if (!entries.length) return null;
    return <section key={category ?? "uncategorized"} className="collection-grid rune-category-group" data-category={category ?? "uncategorized"}>
      <h3>{category === "Element" ? "Elemental Runes" : category === "Modifier" ? "Modifiers" : "Uncategorized Runes"}</h3>
      {entries.map(rune => {
    const points = rune.strokes.flat();
    const xs = points.map(point => point.x), ys = points.map(point => point.y);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
    const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    const scale = 44 / Math.max(1, Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
    const heading = <>
      <svg viewBox="0 0 64 64" width="60" height="60" aria-hidden="true">
        {rune.strokes.map((line, index) => <polyline key={index}
          points={line.map(point => `${32 + (point.x - cx) * scale},${32 - (point.y - cy) * scale}`).join(" ")}
          stroke="currentColor" strokeWidth="2.5" fill="none" />)}
      </svg>
      <div><strong>{rune.name}</strong>{"category" in rune && typeof rune.category === "string" && <small>{rune.category}</small>}</div>
    </>;
    return <article className="rune-reference-tile" key={rune.id} style={{ "--rune-card-color": "color" in rune ? rune.color : "var(--matrix-accent)" } as CSSProperties}>
      {rune.notes ? <details>
        <summary className="rune-reference-heading">{heading}</summary>
        <p>{rune.notes}</p>
      </details> : <div className="rune-reference-heading">{heading}</div>}
      {!("reference" in rune) && <div className="tile-actions">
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
      </div>}
    </article>;
      })}
    </section>;
  })}
</section>}
  </div>}{page==="Notes"&&<section className="library-group"><h2>Notes</h2><Notes/></section>}</>}
