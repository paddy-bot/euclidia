import { useState } from "react";
import { runeCalculations, scaleModifierCounts } from "../engine/calculationBreakdown";
import CalculationPresentation from "./CalculationPresentation";
import { evaluateRune } from "../engine/evaluation";
import type { Rune } from "../engine/runes";
import { CORE_ELEMENTS, elementDisplayName, fmt, thresholds, DIRECT_DAMAGE_THRESHOLD, INTENSE_THERMAL_THRESHOLD, waterVolumeLabel,
  type ElementConstants, type Threshold } from "../engine/elementalLaws";
import { saturationLabel } from "../engine/saturation";
import { configuredWaterThresholds, waterThresholds } from "../engine/materialAlchemy";

function ThresholdTable({ title, measure, bands, scale = 1 }: {
  title: string; measure: string; bands: readonly Threshold[]; scale?: number;
}) {
  return <details>
    <summary>{title}</summary>
    <table className="calculation-table">
      <thead><tr><th scope="col">Result</th><th scope="col">{measure}</th></tr></thead>
      <tbody>{bands.map(([name, low, exclusive], index) => {
        const [, high, previousExclusive] = bands[index - 1] ?? [];
        const range = low !== undefined && low === high
          ? fmt(low * scale)
          : [
              low === undefined ? "" : (exclusive ? "> " : "≥ ") + fmt(low * scale),
              high === undefined ? "" : (previousExclusive ? "≤ " : "< ") + fmt(high * scale),
            ].filter(Boolean).join(" and ");
        return <tr key={name}><th scope="row">{name}</th><td>{range}</td></tr>;
      })}</tbody>
    </table>
  </details>;
}

const elementTables = {
  heat: ["Entropy and cold", "Intensity"],
  psychic: ["Psychic influence", "Signed Intensity"],
  light: ["Light and darkness", "Intensity"],
} as const;

const ELEMENT_SCALE_PREVIEW_RANGE = 9;
const elementScaleLevels = Array.from(
  { length: 2 * ELEMENT_SCALE_PREVIEW_RANGE + 1 },
  (_, index) => index - ELEMENT_SCALE_PREVIEW_RANGE,
);

function ElementScaleSlider({ leftLabel, rightLabel, value, onChange }: {
  leftLabel: string; rightLabel: string; value: number; onChange: (value: number) => void;
}) {
  return <label className="range-setting element-scale-slider">
    <span className="element-scale-labels" aria-hidden="true">
      <span>{leftLabel}</span>
      <span>{rightLabel}</span>
    </span>
    <input type="range" aria-label={`${leftLabel} / ${rightLabel}`}
      min={-ELEMENT_SCALE_PREVIEW_RANGE} max={ELEMENT_SCALE_PREVIEW_RANGE}
      step={1} value={value} onChange={event => onChange(event.target.valueAsNumber)} />
    <span className="element-scale-ticks" aria-hidden="true">
      {elementScaleLevels.map(level => <span key={level} className={level === 0 ? "element-scale-zero" : undefined}>
        {level < 0 ? `−${Math.abs(level)}` : level > 0 ? `+${level}` : 0}
      </span>)}
    </span>
  </label>;
}

function ElementThresholds({ elements }: { elements: readonly string[] }) {
  return <>{Object.entries(elementTables).map(([element, [title, measure]]) =>
    elements.includes(element) && <ThresholdTable key={element} title={title} measure={measure}
      bands={thresholds[element as keyof typeof elementTables]} />)}
    {elements.includes("heat") && <p>Thermal Power starts at |ιθ| = {DIRECT_DAMAGE_THRESHOLD} and doubles at |ιθ| = {INTENSE_THERMAL_THRESHOLD}.</p>}
  </>;
}

export function ElementScaleGuide({ runes, elementConstants, affinityElement, affinityMultiplier }: {
  runes: readonly Rune[]; elementConstants?: ElementConstants; affinityElement?: string; affinityMultiplier?: number;
}) {
  const [selection, setSelection] = useState("Entropy");
  const [net, setNet] = useState(0);
  const [spread, setSpread] = useState(0);
  const [wardAperture, setWardAperture] = useState(0);
  const [focusWard, setFocusWard] = useState(false);
  const elements = [...new Set([...CORE_ELEMENTS.map(elementDisplayName), ...runes.filter(rune => rune.category === "Element").map(rune => elementDisplayName(rune.name))])];
  const element = elements.includes(selection) ? selection : elements[0];
  const rune = runes.find(rune => rune.category === "Element" && elementDisplayName(rune.name.trim()).toLowerCase() === element.toLowerCase());
  const evaluated = evaluateRune(rune ?? { name: element }, scaleModifierCounts(net, spread), affinityElement, affinityMultiplier, elementConstants);
  const calculations = runeCalculations(evaluated, evaluated.element === "ward" ? wardAperture : 0, focusWard ? "radius" : "area");

  return <section className="short-help-content">
    <h2>Element Scales</h2>
    <label>Rune <select value={element} onChange={event => setSelection(event.target.value)}>
      {elements.map(name => <option key={name}>{name}</option>)}
    </select></label>
    <p>{evaluated.tier} · {evaluated.runeFamily ?? "Unclassified"}</p>
    <ElementScaleSlider leftLabel="Attenuation Runes (β)" rightLabel="Amplification Runes (α)" value={net} onChange={setNet} />
    <ElementScaleSlider leftLabel="Condense Runes (γ)" rightLabel="Disperse Runes (δ)" value={spread} onChange={setSpread} />
    {evaluated.element === "ward" && spread >= 0 && <><label className="range-setting">
      Aperture (θ) <select value={wardAperture} onChange={event => setWardAperture(Number(event.target.value))}>
        {Array.from({ length: 13 }, (_, index) => index * 30).map(angle => <option key={angle} value={angle}>{angle}°</option>)}
      </select>
    </label><label><input type="checkbox" checked={focusWard} onChange={event => setFocusWard(event.target.checked)} /> Focusing</label></>}
    <p>The sliders explore net modifier counts. Opposing modifiers can coexist in a drawing. Geometric fit depends on the actual strokes.</p>
    {evaluated.saturation.status === "oversaturated"
      ? <p role="status">{saturationLabel(evaluated.saturation)}</p>
      : <p role="status">{evaluated.saturation.status === "saturated" ? "At the safe limit for at least one modifier." : "Within the saturation limit."}</p>}
    <h3 className="calculations-heading">Calculations</h3>
    <CalculationPresentation entries={calculations.entries} />
  </section>;
}

export function ReferenceTables({ elementConstants }: { elementConstants?: ElementConstants }) {
  const values = configuredWaterThresholds(elementConstants);
  return <>
    <ElementThresholds elements={Object.keys(elementTables)} />
    <details>
      <summary>Fundamental Water by net modifier</summary>
      <table className="calculation-table">
        <thead><tr><th scope="col">Net Amplify (α − β)</th><th scope="col">Base quantity (μ)</th></tr></thead>
        <tbody>{elementScaleLevels.map(net => {
          const water = evaluateRune({ name: "Water" }, scaleModifierCounts(net, 0), "", 1, elementConstants);
          return <tr key={net}><th scope="row">{net}</th><td>{waterVolumeLabel(water.energy)}</td></tr>;
        })}</tbody>
      </table>
    </details>
    <details>
      <summary>Water thermal thresholds</summary>
      <table className="calculation-table">
        <thead><tr><th scope="col">Water state</th><th scope="col">Specific thermal influence (q)</th></tr></thead>
        <tbody>{waterThresholds.map(([key, , label], index) => <tr key={key}><th scope="row">{label}</th><td>{fmt(values[index])}</td></tr>)}</tbody>
      </table>
    </details>
    <ThresholdTable title="Water propulsion thresholds" measure="Force intensity" bands={thresholds.waterPropulsion} />
  </>;
}
