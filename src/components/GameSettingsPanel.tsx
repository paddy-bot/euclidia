import { useState } from "react";
import { MAX_CONNECTION_STAGE } from "../engine/inscription";
import ConfirmDialog from "./ConfirmDialog";
import {

  DEFAULT_GAME_SETTINGS,
} from "../settings/game";

import type {
  GameSettings,
} from "../settings/game";

interface Props {
  settings: GameSettings;
  onChange: (settings: GameSettings) => void;
}

export default function GameSettingsPanel({
  settings,
  onChange,
}: Props) {
  const [reset,setReset]=useState(false);
  return (
    <section className="game-settings">
      {reset && <ConfirmDialog title="Restore all game settings to their default values?" confirmLabel="Restore" onCancel={()=>setReset(false)} onConfirm={()=>{setReset(false);onChange({...DEFAULT_GAME_SETTINGS});}}/>}

      <div className="dm-section-header">
        <h2>Game Settings</h2>
      </div>

      <div className="dm-panel-grid">

        <section className="dm-panel">
          <h3>Player Ink</h3>
          <p>Casting from the Grimoire spends ink. Drawing and preparing spells in the Lab are free.</p>
          <label className="range-setting">Max Ink
            <input type="number" min={0} step={1} value={settings.maxInk} onChange={event => {
              const maxInk = event.target.valueAsNumber;
              if (Number.isSafeInteger(maxInk) && maxInk >= 0) onChange({ ...settings, maxInk });
            }} />
          </label>
        </section>

        <section className="dm-panel"><h3>Player Sigil Capacity</h3><p>Maximum sigils per player spell (Practice is independent). Rune recognition always uses fixed geometry.</p><label className="range-setting">Maximum sigils <input type="number" min={1} max={7} value={settings.sigilCapacity} onChange={e=>{const n=e.target.valueAsNumber;if(Number.isInteger(n)&&n>=1&&n<=7)onChange({...settings,sigilCapacity:n})}}/></label></section>
        <section className="dm-panel">
          <h3>Connection Stages</h3>
          <p>Controls how many arrowheads you can add to a connection. Saved connections keep their stages.</p>
          <label className="range-setting">
            Maximum stages ({settings.connectionStageLimit})
            <input type="range" min={1} max={MAX_CONNECTION_STAGE} step={1}
              value={settings.connectionStageLimit}
              onChange={event => onChange({ ...settings, connectionStageLimit: event.target.valueAsNumber })} />
          </label>
        </section>
        <section className="dm-panel"><h3>Range</h3><p>Casting ranges are rounded to the nearest 5 feet.</p><label className="range-setting">Feet per radial unit <input type="number" min="0.1" step="any" value={settings.feetPerUnit} onChange={e=>{const n=e.target.valueAsNumber;if(Number.isFinite(n)&&n>0)onChange({...settings,feetPerUnit:n});}}/></label></section>

      <section className="dm-panel"><div className="dm-panel-header"><h3>Magical Knowledge</h3></div>{([['allowGrimoire','Allow personal Grimoire','Players may record their own spells for later use. If disabled, all spells must be drawn at the time of casting.'],['allowSpellDuplication','Allow Spell Duplication','Players can increase or decrease the number of prepared copies from the Grimoire. Each cast consumes one copy.'],['allowReference','Allow personal rune collection','Players may record individual runes for future reference. If disabled, players must recall rune geometry from memory or their own external notes.']] as const).map(([key,title,description])=><label className="game-rule-option" key={key}><input type="checkbox" checked={settings[key]} onChange={e=>onChange({...settings,[key]:e.target.checked})}/><div className="game-rule-details"><span className="game-rule-name">{title}</span><span className="game-rule-description">{description}</span></div></label>)}</section>
      <section className="dm-panel"><div className="dm-panel-header"><h3>Spell Analysis</h3></div><label className="game-rule-option"><input type="checkbox" checked={settings.showDetailedSpellData} onChange={e=>onChange({...settings,showDetailedSpellData:e.target.checked})}/><div className="game-rule-details"><span className="game-rule-name">Show Calculations</span><span className="game-rule-description">Show mathematical analysis, calculation tables, and spell stages in the Lab.</span></div></label></section>
      <section className="dm-panel"><h3>Elemental Affinity</h3><p>Matching pure-element spells receive an energy multiplier. 1.00 disables the bonus.</p><label className="range-setting">Affinity multiplier: {settings.affinityMultiplier.toFixed(2)}× <input type="range" min={1} max={2} step={0.05} value={settings.affinityMultiplier} onChange={e=>onChange({...settings,affinityMultiplier:e.target.valueAsNumber})}/></label></section>
      </div>
      {/* Game settings footer */}

      <div className="game-settings-footer">
        <p className="save-notice">
          Game settings are saved automatically.
        </p>

        <button
          className="reset-button"
          onClick={()=>setReset(true)}
        >
          Restore Default Game Settings
        </button>
      </div>

    </section>
  );
}
