import type {Section} from './Navigation';
import Practice from './Practice';
import SpellRegistry from './SpellRegistry';
import SpellbookLibrary from './SpellbookLibrary';
import GameSettingsPanel from './GameSettingsPanel';
import RuneCreator from './RuneCreator';
import { GMResearchProposals } from "./ResearchProposals";
import type {GameSettings} from '../settings/game';
export default function DungeonMaster({settings,affinityElement,onChange,section}:{settings:GameSettings;affinityElement:string;onChange:(s:GameSettings)=>void;section:Section}){
 return <div className="dm-dashboard role-dashboard" data-section={section}>
 {section==='lab'?<Practice scope="dm" dm theorySettings={settings} diameter={settings.matrixDiameter} feetPerUnit={settings.feetPerUnit} affinityElement={affinityElement} affinityMultiplier={settings.affinityMultiplier} elementConstants={settings.elementConstants}/>:<div className="dm-section role-section">{section==='runes'?<RuneCreator diameter={settings.matrixDiameter}/>:section==='registry'?<SpellRegistry/>:section==='research'?<GMResearchProposals/>:section==='library'?<SpellbookLibrary gm/>:<GameSettingsPanel settings={settings} onChange={onChange}/>}</div>}</div>
}
