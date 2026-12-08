import { balanceValue, balancingDefaults, matterSpectrum, waterThresholds } from "../engine/materialAlchemy";
import { CORE_ELEMENTS, DEFAULT_PRIMORDIAL_GROWTH, canonicalElement, elementalConstant, elementDisplayName, fmt } from "../engine/elementalLaws";
import { loadRunes } from "../engine/runes";
import type { GameSettings } from "../settings/game";
import InformationPopover from "./InformationPopover";

const coefficientNotes: Record<string, { units: string; text: string }> = {
  water: { units: "gal per Energy", text: "Gallons of water created or removed per unit of Energy." },
  air: { units: "ft³ per Energy", text: "Cubic feet of air created or removed per unit of Energy." },
  matter: { units: "lb per Energy", text: "Pounds of matter created or removed per unit of Energy." },
  force: { units: "lb per Intensity", text: "Pounds of movable weight per unit of Intensity." },
  heat: { units: "× Energy", text: "Scales the generic signed output used by some elemental interactions. Provisional. Thermal intensity and damage Power use their separate established calculations." },
  psychic: { units: "× Energy", text: "Scales generic Psychic output. Emotional influence is classified using signed Intensity." },
  light: { units: "× Energy", text: "Scales generic Light output. Illumination is classified using signed Intensity." },
  vitality: { units: "Power per Intensity", text: "Restorative or Offensive Power per unit of Intensity." },
  space: { units: "ft scale", text: "Scales expansion and contraction after the signed exponential calculation." },
  time: { units: "× Energy", text: "Provisional. Scales a generic signed output while the Time rune's manifestation equations remain undefined. The Temporal Lens uses separate duration rules." },
  void: { units: "× Energy", text: "Provisional. Scales the existing signed Void output. Its physical relationship remains under review." },
};

const primordial = new Set(["vitality", "space", "time"]);
const waterKeys = waterThresholds.map(([key, , label]) => [`thermal.water.${key}`, label] as const);
const matterKeys = Object.keys(balancingDefaults)
  .filter(key => /^thermal\.(Clay|Metal|Stone|Crystal)\./.test(key))
  .map(key => [key, key.split(".").slice(1).join(" ? ")] as const);
const editableKeys = new Set([...waterKeys, ...matterKeys].map(([key]) => key).concat("force.distance", "temporal.applicationSeconds", "space.scale", "space.growth", "time.growth"));

export default function ElementalBalanceParameters({ settings, onChange }: {
  settings: GameSettings; onChange: (settings: GameSettings) => void;
}) {
  const constants = settings.elementConstants;
  const elements = new Map([
    ...loadRunes().filter(rune => rune.category === "Element").map(rune => [canonicalElement(rune), elementDisplayName(rune.name)] as const),
    ...CORE_ELEMENTS.map(name => [canonicalElement({ name }), elementDisplayName(name)] as const),
    ["time", "Time"],
  ]);
  const setConstant = (key: string, value: number) =>
    onChange({ ...settings, elementConstants: { ...constants, [key]: value } });
  const numberControl = (key: string, label: string, detail: string, min?: number) => <div className="range-setting" key={key}>
    <div className="material-selection">
      <label htmlFor={key}>{label}</label>
      <InformationPopover label={`About ${label}`}><p>{detail}</p></InformationPopover>
    </div>
    <input id={key} type="number" step="any" min={min} value={balanceValue(key, constants)} onChange={event => {
      const value = event.target.valueAsNumber;
      if (Number.isFinite(value) && (min === undefined || value >= min)) setConstant(key, value);
    }} />
  </div>;

  function widget(element: string, name: string) {
    const value = elementalConstant(element, constants);
    const force = element === "force";
    const air = element === "air";
    const space = element === "space";
    const sliderId = `output-${encodeURIComponent(element)}`;
    const min = air || force || space ? 1 : 0;
    const max = air ? 250 : space ? 100 : force ? 20 : 5;
    const notes = coefficientNotes[element] ?? { units: "? Energy", text: "Scales the generic signed output." };
    return <section className="dm-panel" key={element}>
      <h3>{name}</h3>
      {element !== "ward" && element !== "time" && <div className="range-setting">
        <div className="material-selection">
          <label htmlFor={sliderId}><strong>{fmt(value)} {notes.units}</strong></label>
          <InformationPopover label={`About the ${name} coefficient`}><p>{notes.text}</p></InformationPopover>
        </div>
        <input id={sliderId} type="range" min={min} max={max} step={air || force || space ? 1 : 0.1}
          value={Math.max(min, Math.min(max, value))} aria-label={`${name} output coefficient`}
          aria-valuetext={`${fmt(value)} ${notes.units}`}
          onKeyDown={event => {
            if (!air) return;
            if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
              event.preventDefault();
              setConstant("air", Math.max(1, Math.floor((value - 1) / 5) * 5));
            }
            if (event.key === "ArrowRight" || event.key === "ArrowUp") {
              event.preventDefault();
              setConstant("air", Math.min(250, (Math.floor(value / 5) + 1) * 5));
            }
          }}
          onChange={event => {
            const next = event.target.valueAsNumber;
            setConstant(space ? "space.scale" : element, air ? Math.max(1, Math.round(next / 5) * 5) : next);
          }} />
      </div>}
      {(space || element === "time") && <div className="range-setting">
        <div className="material-selection">
          <label htmlFor={`${element}-growth`}>Growth coefficient</label>
          <InformationPopover label={`About ${name} growth`}><p>Scales Intensity in the exponent. The default is exactly one third.</p></InformationPopover>
        </div>
        <input id={`${element}-growth`} type="number" min="0.05" max="1" step="any"
          value={constants[`${element}.growth`] ?? DEFAULT_PRIMORDIAL_GROWTH}
          onChange={event => {
            const value = event.target.valueAsNumber;
            if (value >= .05 && value <= 1) setConstant(`${element}.growth`, value);
          }} />
      </div>}
      {force && numberControl("force.distance", "Propulsion distance coefficient (ft)", "Feet per unit of Force Intensity for nonmaterial projection, or feet per unit of Intensity per pound for material. The same configured value serves both equations.", 0)}
      {element === "ward" && <div className="material-selection">
        <span>Base barrier height: 5 ft</span>
        <InformationPopover label="About Ward balance"><p>Height is fixed. Defensive Power uses Ward Intensity and the aperture mode.</p></InformationPopover>
      </div>}
      {element === "water" && <details className="calculation-section"><summary>Thermal phase thresholds (q)</summary>
        {waterKeys.map(([key, label]) => numberControl(key, label, "Threshold in signed thermal influence per gallon. Thresholds must increase in order, or the interpreter uses defaults."))}
      </details>}
      {element === "matter" && <>
        <details className="calculation-section"><summary>Thermal response thresholds (q)</summary>
          {matterKeys.map(([key, label]) => numberControl(key, label, "Threshold in thermal influence per pound for this material response.", 0))}
        </details>
        <details className="calculation-section"><summary>Material spectrum and descriptions</summary>
          {matterSpectrum.map(material => <div key={material} className="range-setting">
            <div className="material-selection">
              <label htmlFor={`material-description-${encodeURIComponent(material)}`}>{material}</label>
              <InformationPopover label={`About the ${material} description`}><p>Campaign wording shown when a manifestation creates this material.</p></InformationPopover>
            </div>
            <input id={`material-description-${encodeURIComponent(material)}`} value={settings.materialDescriptions[material] ?? ""} onChange={event => onChange({
              ...settings, materialDescriptions: { ...settings.materialDescriptions, [material]: event.target.value },
            })} /></div>)}
        </details>
      </>}
    </section>;
  }

  return <div className="element-balance-sections">
    {["Fundamental", "Primordial"].map(group => <section key={group} className="element-balance-group" aria-label={`${group} elements`}>
      <h4>{group} elements</h4>
      <div className="element-widget-grid">
        {[...elements].filter(([element]) => primordial.has(element) === (group === "Primordial"))
          .sort(([, a], [, b]) => a.localeCompare(b)).map(([element, name]) => widget(element, name))}
      </div>
    </section>)}
    <section className="element-widget-grid" aria-label="Shared rules">
      <section className="dm-panel">
        <h3>Temporal Application</h3>
        {numberControl("temporal.applicationSeconds", "Seconds per Persistent application", "Cadence of sustained Force motion. Continuous Creation and Space use six-second rounds.", 1)}
      </section>
      <section className="dm-panel">
        <h3>Elemental Affinity</h3>
        <div className="range-setting">
          <div className="material-selection">
            <label htmlFor="affinity-coefficient">Multiplier ({settings.affinityMultiplier.toFixed(2)}?)</label>
            <InformationPopover label="About Elemental Affinity"><p>Multiplies signed Energy for matching pure-element inscriptions. A multiplier of 1 disables the bonus.</p></InformationPopover>
          </div>
          <input id="affinity-coefficient" type="range" min={1} max={2} step={0.05} value={settings.affinityMultiplier}
            onChange={event => onChange({ ...settings, affinityMultiplier: event.target.valueAsNumber })} />
        </div>
      </section>
    </section>
    <button type="button" onClick={() => onChange({ ...settings, materialDescriptions: {},
      elementConstants: Object.fromEntries(Object.entries(constants).filter(([key]) => !editableKeys.has(key))) })}>
      Restore balancing defaults
    </button>
  </div>;
}
