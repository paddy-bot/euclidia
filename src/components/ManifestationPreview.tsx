import ManifestationGeometry from "./ManifestationGeometry";
import WardBoundaryReadout from "./WardBoundaryReadout";
import { describeWardForm } from "../engine/manifestationPresentation";
import LifePowerReadout from "./LifePowerReadout";
import SpaceReadout from "./SpaceReadout";
import TimeReadout from "./TimeReadout";
import { describeSpatialInfluence } from "../engine/spatialInfluence";
import { apertureModeLabel, type ApertureConservation } from "../engine/aperture";
import { runeCalculations } from "../engine/calculationBreakdown";
import { elementalOutput, fmt } from "../engine/elementalLaws";
import type { evaluate } from "../engine/evaluation";
import { hexPolygon, hexWidth } from "../engine/hexGrid";
import { thermalColor } from "../engine/thermalColor";
import { temporalModeLabel, type TemporalMode } from "../engine/temporal";

export default function ManifestationPreview({ value, mode, time = 0, temporalMode }: {
  value: ReturnType<typeof evaluate>; mode: ApertureConservation; time?: number; temporalMode?: TemporalMode;
}) {
  if (value.warnings.length) return <p>{value.warnings.join(" ")}</p>;
  const { aperture, range } = value;
  const { descriptor, power, state } = runeCalculations(value, aperture, mode);
  if (!state) return null;
  const { effect: adjusted, coverage: { cells } } = state;
  const boundary = state.boundary?.points ?? [];
  const mentalWard = value.element === "ward" && state.spread < 0;
  const column = range / 5;
  const centers = cells.map(({ q, r }) => ({ x: hexWidth * (column + q + r / 2), y: 1.5 * r }));
  const origin = hexWidth * column;
  const xs = [...centers.map(point => point.x), ...boundary.map(([x]) => origin + x)];
  const left = Math.min(0, ...xs) - 1.5;
  const width = Math.max(origin, ...xs) - left + 1.5;
  const height = Math.max(2, ...centers.map(point => Math.abs(point.y) + 1.5), ...boundary.map(([, y]) => Math.abs(y) + 1));
  const color = value.element === "heat" ? thermalColor(adjusted.intensity) : value.color;
  return <>
    {!mentalWard && <ManifestationGeometry>
    <svg viewBox={`${left} ${-height} ${width} ${2 * height}`} preserveAspectRatio="xMidYMid meet"
      role="img" aria-label={state.boundary?.channel ? "Straight barrier, top-down view"
        : cells.length ? `${cells.length} affected hexes` : "Point or touch manifestation"}>
      {range > 0 && <path d={`M0 0H${origin}`} stroke="var(--matrix-gold)" strokeDasharray=".35 .25"
        strokeWidth=".05" />}
      <g fill={color} fillOpacity=".2" stroke={color} strokeWidth=".045">
        {!boundary.length && centers.map(({ x, y }, index) => <polygon key={index} points={hexPolygon} transform={`translate(${x} ${y})`} />)}
      </g>
      {boundary.length > 0 && <polyline points={boundary.map(point => point.join(",")).join(" ")}
        transform={`translate(${origin} 0)`} fill="none" stroke={color} strokeWidth=".08" />}
      {value.element === "air" && state.spread < 0 && (state.quantity ?? 0) > 0 &&
        <circle cx={origin} r=".42" fill="none" stroke={color} strokeWidth=".08" />}
      <circle r=".13" fill="var(--matrix-gold)" />
      <circle cx={origin} r=".09" fill={color} />
    </svg>
    </ManifestationGeometry>}
    <dl className="manifestation-summary manifestation-summary-compact">
      <dt>Effect</dt><dd>{state.spatial ? describeSpatialInfluence(state.spatial.alteration, time, temporalMode)
        : state.boundary?.channel ? describeWardForm(state.spread, false, false, time > 0 && temporalMode !== "continuation") : descriptor}</dd>
      {!mentalWard && aperture > 0 && <><dt>Aperture</dt><dd>{aperture}° · {apertureModeLabel(mode).split(" · ")[0]}</dd></>}
      {cells.length > 0 && <><dt>{boundary.length ? "Enclosed coverage" : "Coverage"}</dt><dd>{cells.length} {cells.length === 1 ? "hex" : "hexes"}</dd></>}
      {state.boundary && <WardBoundaryReadout boundary={state.boundary} />}
      {value.element === "heat" && (power ?? 0) > 0 && <><dt>Offensive Power</dt><dd>{fmt(power ?? 0)}</dd></>}
      {(value.element === "light" || value.element === "psychic") && <><dt>Intensity</dt><dd>{fmt(adjusted.intensity)}</dd></>}
      {value.element === "vitality" && <LifePowerReadout state={state} time={time} mode={temporalMode} />}
      {state.spatial && <SpaceReadout alteration={state.spatial.alteration} time={time} mode={temporalMode} />}
      {state.temporal && <TimeReadout rate={state.temporal.rate} time={time} />}
      {state.interpretationStatus === "resolved" && !["heat", "light", "psychic", "vitality", "ward", "space", "time"].includes(value.element) &&
        <><dt>Output</dt><dd>{elementalOutput(adjusted)}</dd></>}
      {value.element === "ward" && state.interpretationStatus === "resolved" && <><dt>Defensive Power</dt><dd>{fmt(power ?? 0)}</dd></>}
      {!mentalWard && range > 0 && <><dt>{value.element === "force" && state.interpretationStatus === "resolved" ? "Movement" : "Displacement"}</dt><dd>{fmt(range)} ft</dd></>}
      <dt>Duration</dt><dd>{value.duration}</dd>
      {time > 0 && <><dt>Temporal mode</dt><dd>{temporalModeLabel(temporalMode)}</dd></>}
    </dl>
  </>;
}
