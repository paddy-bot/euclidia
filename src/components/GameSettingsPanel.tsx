import { useState, type ReactNode } from "react";
import { GM_CONSTRUCTION_LIMITS, PLAYER_CASTING_LIMITS } from "../engine/castingPolicy";
import ElementalBalanceParameters from "./ElementalBalanceParameters";
import InscriptionMaterialRegistry from "./InscriptionMaterialRegistry";
import ConfirmDialog from "./ConfirmDialog";
import {

  DEFAULT_GAME_SETTINGS,
} from "../settings/game";

import type {
  GameSettings,
} from "../settings/game";

const categories = ["General", "Player Proficiency", "Magical Knowledge", "Inscription Materials", "Elemental Balance", "Ink Balance", "GM Laboratory"] as const;
type Category = (typeof categories)[number];
const collapsedKey = "euclidia.gameSettings.collapsed.v1";

function loadCollapsedCategories(): Category[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(collapsedKey) ?? "[]");
    return Array.isArray(saved) ? categories.filter(category => saved.includes(category)) : [];
  } catch {
    return [];
  }
}

interface Props {
  settings: GameSettings;
  onChange: (settings: GameSettings) => void;
}

export default function GameSettingsPanel({
  settings,
  onChange,
}: Props) {
  const [reset,setReset]=useState(false);
  const [collapsed, setCollapsed] = useState(loadCollapsedCategories);

  function renderGroup(category: Category, tiles: ReactNode) {
    const open = !collapsed.includes(category);
    return (
      <details className={category === "Elemental Balance" ? "game-settings-group game-settings-elemental" : "game-settings-group"} open={open}>
        <summary onClick={event => {
          event.preventDefault();
          const next = open ? [...collapsed, category] : collapsed.filter(name => name !== category);
          setCollapsed(next);
          try {
            localStorage.setItem(collapsedKey, JSON.stringify(next));
          } catch {
            // The current view remains collapsible when browser storage is unavailable.
          }
        }}><h3>{category}</h3></summary>
        <div className="dm-panel-grid">{tiles}</div>
      </details>
    );
  }

  return (
    <section className="game-settings">
      {reset && <ConfirmDialog title="Restore all game settings to their default values?" confirmLabel="Restore" onCancel={()=>setReset(false)} onConfirm={()=>{setReset(false);onChange({...DEFAULT_GAME_SETTINGS});}}/>}

      <div className="dm-section-header">
        <h2>Game Settings</h2>
      </div>

      <div className="game-settings-dashboard">
      <div className="game-settings-compact">
      {renderGroup("General", <><section className="dm-panel"><h3>Range</h3><p>Casting ranges are rounded to the nearest 5 feet.</p><label className="range-setting">Feet per radial unit <input type="number" min="0.1" step="any" value={settings.feetPerUnit} onChange={e=>{const n=e.target.valueAsNumber;if(Number.isFinite(n)&&n>0)onChange({...settings,feetPerUnit:n});}}/></label></section>
        <section className="dm-panel">
          <label className="game-rule-option">
            <input type="checkbox" checked={settings.allowResurrection}
              onChange={event => onChange({ ...settings, allowResurrection: event.target.checked })} />
            <span className="game-rule-details">
              <span className="game-rule-name">Allow Resurrection</span>
              <span className="game-rule-description">When off, a deceased being's original life cannot return. When on, the GM may adjudicate resurrection. Ordinary healing grants no resurrection capability.</span>
            </span>
          </label>
        </section></>)}

      {renderGroup("Player Proficiency", <><section className="dm-panel">
          <h3>Player Instant Casting</h3>
          <p>Set proficiency for the local player. Lab and preparation allow up to {PLAYER_CASTING_LIMITS.sigils} sigils. The maximum configurable player stage is {PLAYER_CASTING_LIMITS.stages}.</p>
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
          <p>Controls the highest stage players can use. Saved connections keep their stages.</p>
          <label className="range-setting">
            Maximum stages ({settings.playerConnectionStageLimit})
            <input type="range" min={1} max={PLAYER_CASTING_LIMITS.stages} step={1}
              value={settings.playerConnectionStageLimit}
              onChange={event => onChange({ ...settings, playerConnectionStageLimit: event.target.valueAsNumber })} />
          </label>
        </section></>)}

      {renderGroup("Magical Knowledge", <section className="dm-panel"><div className="dm-panel-header"><h3>Player Libraries</h3></div>{([['allowGrimoire','Allow personal Grimoire','Players may record their own spells for later use. If disabled, all spells must be drawn at the time of casting.'],['allowSpellDuplication','Allow Spell Duplication','Players can increase or decrease the number of prepared copies from the Grimoire. Each cast consumes one copy.'],['allowReference','Allow personal rune collection','Players may record individual runes for future reference. If disabled, players must recall rune geometry from memory or their own external notes.']] as const).map(([key,title,description])=><label className="game-rule-option" key={key}><input type="checkbox" checked={settings[key]} onChange={e=>onChange({...settings,[key]:e.target.checked})}/><div className="game-rule-details"><span className="game-rule-name">{title}</span><span className="game-rule-description">{description}</span></div></label>)}</section>)}

      {renderGroup("Inscription Materials", <InscriptionMaterialRegistry />)}

      {renderGroup("Ink Balance", <section className="dm-panel">
          <h3>Casting Ink</h3>
          {([
            ["durationMultiplier", "Duration multiplier", 20,
              "Multiplies the squared base-10 logarithm of one plus the duration in rounds. Both sustained modes pay it once at casting."],
            ["inkCostDivisor", "Ink Cost Divisor", 100,
              "Divides the inscription and Temporal Lens costs together. Changes affect future casts and leave existing reserves as saved."],
          ] as const).map(([key, label, max, description]) => <div className="range-setting" key={key}>
            <div className="material-selection"><label htmlFor={key}>{label} ({settings[key]})</label>
              <InformationPopover label={`About ${label.toLowerCase()}`}><p>{description}</p></InformationPopover></div>
            <input id={key} type="range" min={1} max={max} step={1} value={settings[key]}
              onChange={event => onChange({ ...settings, [key]: event.target.valueAsNumber })} />
          </div>)}
          <p>Casting from the Grimoire spends ink. Drawing and preparing spells in the Lab are free.</p>
          <label className="range-setting">Max Ink
            <input type="number" min={0} step="any" value={settings.maxInk} onChange={event => {
              const maxInk = event.target.valueAsNumber;
              if (Number.isFinite(maxInk) && maxInk >= 0) onChange({ ...settings, maxInk });
            }} />
          </label>
        </section>)}

      {renderGroup("GM Laboratory", <section className="dm-panel">
          <h3>Construction Limits</h3>
          <label className="range-setting">Maximum GM sigils ({settings.gmSigilCapacity})
            <input type="range" min={1} max={GM_CONSTRUCTION_LIMITS.sigils} step={1} value={settings.gmSigilCapacity}
              onChange={event => onChange({ ...settings, gmSigilCapacity: event.target.valueAsNumber })} />
          </label>
          <label className="range-setting">Maximum connection stages ({settings.gmConnectionStageLimit})
            <input type="range" min={1} max={GM_CONSTRUCTION_LIMITS.stages} step={1} value={settings.gmConnectionStageLimit}
              onChange={event => onChange({ ...settings, gmConnectionStageLimit: event.target.valueAsNumber })} />
          </label>
        </section>)}

      </div>

      {renderGroup("Elemental Balance", <ElementalBalanceParameters settings={settings} onChange={onChange} />)}

      </div>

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
import InformationPopover from "./InformationPopover";
