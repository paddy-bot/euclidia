import { CORE_ELEMENTS, elementalConstant } from "../engine/elementalLaws";
import { loadRunes } from "../engine/runes";
import { useState } from "react";
import { GM_CASTING_LIMITS, PLAYER_CASTING_LIMITS } from "../engine/castingPolicy";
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
  const elementNames = new Map(
    [...loadRunes().filter(rune => rune.category === "Element").map(rune => rune.name), ...CORE_ELEMENTS]
      .map(name => [name.trim().toLowerCase(), name.trim()]),
  );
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

        <section className="dm-panel">
          <h3>Player Instant Casting</h3>
          <p>Set proficiency for the local player. Lab and preparation allow up to {PLAYER_CASTING_LIMITS.sigils} sigils. All player inscriptions allow up to {PLAYER_CASTING_LIMITS.stages} stages.</p>
          <label className="range-setting">Maximum instant sigils
            <input type="number" min={1} max={PLAYER_CASTING_LIMITS.sigils} value={settings.instantSigilCapacity} onChange={event => {
              const capacity = event.target.valueAsNumber;
              if (Number.isInteger(capacity) && capacity >= 1 && capacity <= PLAYER_CASTING_LIMITS.sigils) {
                onChange({ ...settings, instantSigilCapacity: capacity });
              }
            }} />
          </label>
        </section>
        <section className="dm-panel">
          <h3>Player Connection Stages</h3>
          <p>Controls the highest stage players can use. The GM always has {GM_CASTING_LIMITS.stages} stages. Saved connections keep their stages.</p>
          <label className="range-setting">
            Maximum stages ({settings.playerConnectionStageLimit})
            <input type="range" min={1} max={PLAYER_CASTING_LIMITS.stages} step={1}
              value={settings.playerConnectionStageLimit}
              onChange={event => onChange({ ...settings, playerConnectionStageLimit: event.target.valueAsNumber })} />
          </label>
        </section>
        <section className="dm-panel"><h3>Range</h3><p>Casting ranges are rounded to the nearest 5 feet.</p><label className="range-setting">Feet per radial unit <input type="number" min="0.1" step="any" value={settings.feetPerUnit} onChange={e=>{const n=e.target.valueAsNumber;if(Number.isFinite(n)&&n>0)onChange({...settings,feetPerUnit:n});}}/></label></section>

      <section className="dm-panel"><div className="dm-panel-header"><h3>Magical Knowledge</h3></div>{([['allowGrimoire','Allow personal Grimoire','Players may record their own spells for later use. If disabled, all spells must be drawn at the time of casting.'],['allowSpellDuplication','Allow Spell Duplication','Players can increase or decrease the number of prepared copies from the Grimoire. Each cast consumes one copy.'],['allowReference','Allow personal rune collection','Players may record individual runes for future reference. If disabled, players must recall rune geometry from memory or their own external notes.']] as const).map(([key,title,description])=><label className="game-rule-option" key={key}><input type="checkbox" checked={settings[key]} onChange={e=>onChange({...settings,[key]:e.target.checked})}/><div className="game-rule-details"><span className="game-rule-name">{title}</span><span className="game-rule-description">{description}</span></div></label>)}</section>
      <section className="dm-panel">
        <h3>Elemental Output</h3>
        <p>Base output (k)</p>
        {[...elementNames].filter(([element]) => element !== "ward")
          .sort(([, first], [, second]) => first.localeCompare(second)).map(([element, name]) => {
          const value = elementalConstant(element, settings.elementConstants);
          return <label className="range-setting" key={element}>
            <span>{element === "water" ? `${name} (volume multiplier)` : name} <strong>{value}</strong></span>
            <input type="range" min={0} max={5} step={0.1} value={Math.min(5, value)}
              onChange={event => onChange({
                ...settings,
                elementConstants: { ...settings.elementConstants, [element]: event.target.valueAsNumber },
              })} />
          </label>;
        })}
      </section>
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
