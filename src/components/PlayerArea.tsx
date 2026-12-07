import {useState} from 'react';
import type {Section} from './Navigation';
import Practice from './Practice';
import PlayerBook,{readLocal,type RecordedSpell,type RecordedRune} from './PlayerBook';
import type {GameSettings} from '../settings/game';
export default function PlayerArea({settings,affinityElement,section}:{settings:GameSettings;affinityElement:string;section:Section}){
 const [book,setBook]=useState(()=>readLocal<RecordedSpell[]>('witchcraft.grimoire.v1',[]));
 const [runes,setRunes]=useState(()=>readLocal<RecordedRune[]>('witchcraft.personalSigils.v1',[]));
 const [selected,setSelected]=useState<RecordedSpell|null>(null);
 return <div className="role-dashboard" data-section={section}>{section==='lab'||!settings.allowGrimoire?<Practice scope="player" diameter={settings.matrixDiameter} geometryMode={settings.geometryMode} feetPerUnit={settings.feetPerUnit} detailed={settings.showDetailedSpellData} affinityElement={affinityElement} affinityMultiplier={settings.affinityMultiplier}/>:<div className="role-section"><PlayerBook sigilKey="witchcraft.playerWorkshopSigils.v1" page="Grimoire" book={book} onChange={b=>{setBook(b);localStorage.setItem('witchcraft.grimoire.v1',JSON.stringify(b))}} onOpen={setSelected} allowGrimoire={settings.allowGrimoire} allowReference={settings.allowReference} personalRunes={runes} onRunesChange={r=>{setRunes(r);localStorage.setItem('witchcraft.personalSigils.v1',JSON.stringify(r))}}/>{selected&&<section className="library-group"><h3>{selected.name}</h3><p>{selected.notes}</p><button onClick={()=>setSelected(null)}>Close</button></section>}</div>}</div>
}
