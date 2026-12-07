import { fmt, iceRatio, matterProperties, thresholds, waterVolume, type Threshold } from "../engine/elementalLaws";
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
  light: ["Light and darkness", "Intensity"],
  air: ["Wind speed", "Miles per hour (5 × intensity)"],
  matter: ["Matter density", "Pounds per cubic foot"],
} as const;

export function ElementThresholds({ elements }: { elements: readonly string[] }) {
  return <>{Object.entries(elementTables).map(([element, [title, measure]]) =>
    elements.includes(element) && <ThresholdTable key={element} title={title} measure={measure}
      bands={thresholds[element as keyof typeof elementTables]} />)}
    {elements.includes("water") && <details>
      <summary>Water volume by net Amplify</summary>
      <table className="calculation-table">
        <thead><tr><th scope="col">Net Amplify</th><th scope="col">Gallons before affinity</th></tr></thead>
        <tbody>{Array.from({length: 7}, (_, net) =>
          <tr key={net}><th scope="row">{net}</th><td>{waterVolume(net)}</td></tr>)}
        <tr><th scope="row">Below 0</th><td>0</td></tr>
        <tr><th scope="row">Above 6</th><td>5 per net Amplify</td></tr></tbody>
      </table>
    </details>}
  </>;
}

export function MatterDensityCalculation({ effect }: { effect: PatternContext["effects"][number] }) {
  const { mass, volume, density, impactMultiplier } = matterProperties(effect);
  return <details>
    <summary>Matter density calculation</summary>
    <p>Mass: {fmt(mass)} lb.</p>
    <p>Reference material volume: {fmt(volume)} ft&sup3;.</p>
    <p>Density: {fmt(mass)} lb &divide; {fmt(volume)} ft&sup3; = {fmt(density)} lb/ft&sup3;.</p>
    <p>Impact multiplier: 2 &times; density &divide; (density + 1 lb/ft&sup3;), rounded up to the next 0.05 = {impactMultiplier.toFixed(2)}&times;.</p>
  </details>;
}

export function SpellThresholds({ context }: { context: PatternContext }) {
  const interactions = resolveWaterInteractions(context);
  return <>
    <ElementThresholds elements={context.effects.map(effect => effect.element)} />
    {context.effects.map((effect, index) => effect.element === "matter" && !effect.warnings.length &&
      <MatterDensityCalculation key={context.ids[index]} effect={effect} />)}
    {interactions.filter(interaction => interaction.kind === "thermal").map(({ target, stage, heat, delta, gallons, state }) => {
      const extraCooling = Math.max(0, heat - iceRatio * gallons);
      return <section key={target + ":" + stage}>
        <p>Stage {stage} · Water sigil {context.ids.indexOf(target) + 1}</p>
        <p>Prior net heat {fmt(heat - delta)} + this stage’s change ({fmt(delta)}) = {fmt(heat)} net heat.</p>
        <p>Net heat ÷ water volume = {fmt(heat)} ÷ {fmt(gallons)} = {fmt(heat / gallons)} ({state}).</p>
        <p>Ice starts at {fmt(iceRatio * gallons)} net heat. {extraCooling > 0
          ? `${fmt(extraCooling)} more units of cooling needed.`
          : "The freezing threshold is met."}</p>
        <ThresholdTable title="Water temperature thresholds" measure="Net heat for this volume" bands={thresholds.water} scale={gallons} />
      </section>;
    })}
    {interactions.some(interaction => interaction.kind === "propel") &&
      <ThresholdTable title="Water propulsion thresholds" measure="Force intensity" bands={thresholds.waterPropulsion} />}
  </>;
}
