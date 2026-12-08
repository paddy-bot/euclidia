import { useState } from "react";
import { elementalIntensity, sigilPower, wardDefensivePower, wardDirectionCount, thermalPower, materialOutput, DIRECT_DAMAGE_THRESHOLD, airAmountLabel, waterVolumeLabel, waterEffect } from "../engine/elementalLaws";
import type { Rune } from "../engine/runes";
import { CORE_ELEMENTS, airNature, elementalBaseEnergy, elementalConstant, elementalEnergy, relativeElementArea, type ElementConstants, fmt, lightNature, psychicNature, matterEffect, matterMassLabel, matterNature, matterProperties, runeCanGoNegative, thermalNature, thresholds, type Threshold } from "../engine/elementalLaws";
import { sigilFootprint, targetsMaterialByFootprint, wardBarrierLabel } from "../engine/sigilFootprint";
import { resolveWaterInteractions } from "../engine/spellResolution";
import type { PatternContext } from "../engine/spellPatterns";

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
  heat: ["Heat and cold", "Intensity"],
  psychic: ["Psychic effects", "Intensity magnitude"],
  light: ["Light and darkness", "Intensity"],
  matter: ["Matter density", "Pounds per cubic foot"],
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

export function ElementThresholds({ elements, waterCanGoNegative, elementConstants }: { elements: readonly string[]; waterCanGoNegative?: boolean; elementConstants?: ElementConstants }) {
  return <>{Object.entries(elementTables).map(([element, [title, measure]]) =>
    elements.includes(element) && <ThresholdTable key={element} title={title} measure={measure}
      bands={thresholds[element as keyof typeof elementTables]} />)}
    {elements.includes("water") && <ElementScaleTable element="Water" canGoNegative={waterCanGoNegative} elementConstants={elementConstants} />}
  </>;
}

function formatScaleValue(value: number) {
  return value.toLocaleString("en-US", {
    maximumFractionDigits: value !== 0 && Math.abs(value) < 0.01 ? 4 : 2,
  });
}

function scaleOutput(element: string, value: number) {
  switch (element) {
    case "Water": return waterVolumeLabel(value);
    case "Matter": return matterMassLabel(value);
    case "Air": return airAmountLabel(value);
    case "Light": return `${formatScaleValue(Math.abs(value) * 100)} lumens ${value < 0 ? "suppressed" : "generated"}`;
    case "Heat": return `${formatScaleValue(value)} units`;
    case "Ward": return `${formatScaleValue(value)} barrier Power`;
    case "Psychic": return `${formatScaleValue(value)} mental intensity`;
    case "Force": return `${formatScaleValue(value)} propulsion intensity`;
    case "Void": return `${formatScaleValue(value)}? spatial scale`;
    default: return `${formatScaleValue(value)} units`;
    case "Vitality": return `${formatScaleValue(Math.abs(value))} ${value < 0 ? "necrotic" : "restorative"} Power`;
  }
}

function ElementScaleTable({ element, canGoNegative, elementConstants }: { element: string; canGoNegative?: boolean; elementConstants?: ElementConstants }) {
  return <details>
    <summary>{element} by net modifier</summary>
    <table className="calculation-table">
      <thead><tr><th scope="col">Amplification // Attenuation</th><th scope="col">Base output</th></tr></thead>
      <tbody>{elementScaleLevels.map(net =>
        <tr key={net}><th scope="row">{net > 0 ? `+${net}` : formatScaleValue(net)}</th>
          <td>{scaleOutput(element, elementalBaseEnergy(element.toLowerCase(), net, canGoNegative, elementConstants, net === 0))}</td></tr>
      )}</tbody>
    </table>
  </details>;
}

export function ElementScaleGuide({ runes, elementConstants }: { runes: readonly Rune[]; elementConstants?: ElementConstants }) {
  const [selection, setSelection] = useState<string>("Heat");
  const [net, setNet] = useState(0);
  const [spread, setSpread] = useState(0);
  const elements = [...new Set([...CORE_ELEMENTS, ...runes.filter(rune => rune.category === "Element").map(rune => rune.name)])];
  const element = elements.includes(selection) ? selection : elements[0];
  const key = element.toLowerCase();
  const rune = runes.find(rune => rune.category === "Element" && rune.name.trim().toLowerCase() === key);
  const signed = runeCanGoNegative(rune ?? { name: element });
  const constant = elementalConstant(key, elementConstants);
  const area = relativeElementArea(spread);
  const total = elementalBaseEnergy(key, net, signed, elementConstants, net === 0 && spread === 0);
  const energy = elementalEnergy(net, signed);
  const wardEncloses = key === "ward" && sigilFootprint(spread, key).hexCount > 0;

  const intensity = elementalIntensity(energy, spread);
  const descriptor = key === "heat" || key === "fire" ? thermalNature(intensity)
    : key === "psychic" ? psychicNature(intensity)
    : key === "water" ? waterEffect(total)
    : key === "ward" ? total <= 0 ? "No Protection" : wardEncloses ? "Ward" : "Mental Ward"
    : key === "light" ? lightNature(intensity)
    : key === "matter" ? total > 0 ? matterNature(matterProperties({ energy: total, area, spread }).density) : matterEffect(total)
    : key === "air" ? airNature(total)
    : key === "force" ? "Directed Force"
    : element;

  return <section className="short-help-content">
    <h2>Element Scales</h2>
    <label>Element <select value={element} onChange={event => setSelection(event.target.value)}>
      {elements.map(name => <option key={name}>{name}</option>)}
    </select></label>
    <ElementScaleSlider leftLabel="Attenuation Runes" rightLabel="Amplification Runes" value={net} onChange={setNet} />
    <ElementScaleSlider leftLabel="Condense Runes" rightLabel="Disperse Runes" value={spread} onChange={setSpread} />
    <p>{targetsMaterialByFootprint(key) ? key === "matter" ? "Mass" : "Volume" : "Power"} <strong>{key === "water"
      ? waterVolumeLabel(total)
      : key === "air" ? airAmountLabel(total)
      : key === "matter" ? matterMassLabel(total)
      : key === "ward" ? fmt(Math.max(0, total)) : fmt(key === "heat" ? thermalPower(intensity) : key === "psychic" && Math.abs(intensity) < DIRECT_DAMAGE_THRESHOLD ? 0 : sigilPower(intensity))}</strong></p>
    <p>Spread <strong>{fmt(spread)}</strong></p>
    {key === "ward" ? <p>Area of Effect <strong>{wardBarrierLabel(spread)}</strong></p>
      : <p>Area of Effect <strong>{sigilFootprint(spread, key).hexLabel}</strong></p>}
    {key === "matter" && total > 0 && <p>Density <strong>{fmt(matterProperties({ energy: total, mass: Math.abs(total), area, spread }).density)} lb/ft³</strong></p>}
    {!targetsMaterialByFootprint(key) && key !== "ward" && <p>Intensity <strong>{fmt(intensity)}</strong></p>}
    <p><strong>{descriptor}</strong></p>
    <section>
      <h3 className="calculations-heading">Calculations</h3>
      <ElementScaleFormulas element={key} net={net} spread={spread} signed={signed} energy={energy} constant={constant} />
      {key === "ward" && <details>
        <summary>Defensive Power by aperture</summary>
        <table className="calculation-table">
          <thead><tr><th scope="col">Aperture</th><th scope="col">Directions</th><th scope="col">Defensive Power</th></tr></thead>
          <tbody>{[0, 30, 90, 150, 210, 270, 330].map(angle => {
            const directions = wardDirectionCount(angle);
            const apertureLabel = angle === 0 ? "0°" : `${angle}°–${angle + 30}°`;
            return <tr key={angle}><th scope="row">{apertureLabel}</th>
              <td>{directions}</td><td>{fmt(wardDefensivePower(total))}</td></tr>;
          })}</tbody>
        </table>
      </details>}
    </section>
  </section>;
}

export function SpellThresholds({ context, elementConstants }: { context: PatternContext; elementConstants?: ElementConstants }) {
  const interactions = resolveWaterInteractions(context);
  return <>
    <ElementThresholds elementConstants={elementConstants} elements={context.effects.map(effect => effect.element)}
      waterCanGoNegative={context.effects.find(effect => effect.element === "water")?.canGoNegative} />
    {interactions.filter(interaction => interaction.kind === "thermal").map(({ target, stage, heat, gallons }) => <section key={target + ":" + stage}>
        <p>Stage {stage} &middot; Water sigil {context.ids.indexOf(target) + 1} &middot; Net heat {fmt(heat)}</p>
        <ThresholdTable title="Water temperature thresholds" measure="Net heat for this volume" bands={thresholds.water} scale={gallons} />
      </section>)}
    {interactions.some(interaction => interaction.kind === "propel") &&
      <ThresholdTable title="Water propulsion thresholds" measure="Force intensity" bands={thresholds.waterPropulsion} />}
  </>;
}

export function ElementScaleFormulas({ element, net, spread, signed, energy, constant, affinity = 1, displacement = 0, footprintHexCount, damagePower, materialQuantity, unmodifiedFundamental, intrinsicEnergy = 0 }: {
  element: string; net: number; spread: number; signed?: boolean; energy: number; constant: number; affinity?: number; displacement?: number;
  footprintHexCount?: number; damagePower?: number; materialQuantity?: number; unmodifiedFundamental?: boolean; intrinsicEnergy?: number;
}) {
  const isMatter = element === "matter";
  const isWard = element === "ward";
  const isMaterial = targetsMaterialByFootprint(element);
  const amount = isMaterial ? (materialQuantity ?? materialOutput(energy, constant)) : 0;
  const matter = isMatter ? matterProperties({ energy: amount, mass: Math.abs(amount),
    area: relativeElementArea(spread), spread }) : undefined;
  const intensity = elementalIntensity(energy, spread);
  const power = sigilPower(intensity);
  const { radius, hexCount, hexLabel } = sigilFootprint(spread, element);
  const clampEnergy = !signed && net + intrinsicEnergy < 0;
  const intensityFormula = spread < 0 ? "E × |S|" : spread > 0 ? "E ÷ S" : "E";
  const intensityValues = spread < 0 ? `${fmt(energy)} × ${fmt(Math.abs(spread))}`
    : spread > 0 ? `${fmt(energy)} ÷ ${fmt(spread)}` : fmt(energy);
  return <>
    <p><strong>Energy</strong> E = {intrinsicEnergy !== 0 && "Intrinsic Energy + "}Amplify − Attenuate{affinity !== 1 && " before affinity"}<br />
      E = {clampEnergy ? `max(0, ${fmt(net + intrinsicEnergy)}) = 0` : fmt(energy / affinity)}
      {affinity !== 1 && <><br />E after affinity = {fmt(energy / affinity)} &times; {fmt(affinity)} = {fmt(energy)}</>}
    </p>
    <p><strong>Spread</strong> S = Disperse − Condense<br />S = {fmt(spread)}</p>
    {isMaterial && <p><strong>{isMatter ? "Mass" : "Volume"}</strong> {unmodifiedFundamental
        ? " = one unit for an unmodified Fundamental rune"
        : <> = E &times; k<br />{fmt(energy)} &times; {fmt(constant)}</>} = {isMatter ? matterMassLabel(amount)
        : element === "air" ? airAmountLabel(amount) : waterVolumeLabel(amount)}
    </p>}
    {matter && <>
      {amount > 0 && <p><strong>Density</strong> = Mass ÷ Volume = {fmt(matter.mass)} ÷ {fmt(matter.volume)} = {fmt(matter.density)} lb/ft³</p>}
    </>}
    {!isMaterial && !isWard && <p><strong>Intensity</strong> I = {intensityFormula}<br />
      I = {intensityValues}{spread !== 0 && ` = ${fmt(intensity)}`}
    </p>}
    {footprintHexCount !== undefined ? <p><strong>Area of Effect</strong> = {footprintHexCount} {footprintHexCount === 1 ? "hex" : "hexes"}</p>
      : isWard ? <p><strong>Area of Effect</strong> = {wardBarrierLabel(spread, displacement)}</p> : <p><strong>Area of Effect</strong> {hexCount === 0 ? targetsMaterialByFootprint(element) ? " = Touch (0 hexes)" : " = 0 hexes" : <>
      = 1 + 3<var>r</var>(<var>r</var> + 1), where <var>r</var> = {targetsMaterialByFootprint(element) ? "S" : "S − 1"}<br />
      Area of Effect = 1 + 3 &times; {radius} &times; ({radius} + 1) = {hexLabel}
    </>}
    </p>}
    {isWard && <p><strong>Power</strong> P = positive Energy = {fmt(Math.max(0, energy))}<br />
      Radius conservation scales positive Energy by the ratio of the hex budget to affected hexes before rounding.
    </p>}
    {damagePower !== undefined ? <p><strong>Damage Power</strong> {damagePower === 0
      ? <>P = 0 when |I| &lt; {DIRECT_DAMAGE_THRESHOLD}</>
      : <>{fmt(damagePower)}</>}</p>
      : element === "heat" ? <p><strong>Thermal Power</strong> {fmt(thermalPower(intensity))}</p>
      : !isMaterial && !isWard && <p><strong>Power</strong> {element === "psychic" && Math.abs(intensity) < DIRECT_DAMAGE_THRESHOLD
      ? "P = 0 when |I| < 5" : <>P = Round(|I|) = Round(|{fmt(intensity)}|) = {fmt(power)}</>}</p>}
  </>;
}
