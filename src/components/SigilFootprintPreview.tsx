import type { ElementEffect } from "../engine/interpretation";
import type { ApertureConservation } from "../engine/aperture";
import { effectCoverage } from "../engine/spellGeometry";
import { hexPolygon, hexWidth } from "../engine/hexGrid";
import { wardBoundary } from "../engine/wardBoundary";
import ManifestationGeometry from "./ManifestationGeometry";

export default function SigilFootprintPreview({ effect, color, range, aperture, mode }: {
  effect: ElementEffect; color: string; range: number; aperture: number; mode: ApertureConservation;
}) {
  const ward = effect.element === "ward";
  const boundary = ward && effect.intensity > 0 ? wardBoundary(effect.spread ?? 0, aperture, mode) : undefined;
  if (ward && !boundary) return null;
  const cells = ward ? [] : effectCoverage(effect, aperture, mode).cells;
  const origin = hexWidth * range / 5;
  const xs = cells.map(({ q, r }) => origin + hexWidth * (q + r / 2));
  const ys = cells.map(({ r }) => 1.5 * r);
  const boundaryX = boundary?.points.map(([x]) => x + origin) ?? [];
  // Keep the Channeling comparison at the same map scale as the longest barrier.
  const halfOriginal = boundary?.channel ? boundary.originalLength / 2 : 0;
  const left = Math.min(0, origin - halfOriginal, ...xs, ...boundaryX) - 1.5;
  const right = Math.max(origin + halfOriginal, ...xs, ...boundaryX) + 1.5;
  const height = 1.6 + Math.max(0, ...ys.map(Math.abs), ...boundary?.points.map(([, y]) => Math.abs(y)) ?? []);
  return <ManifestationGeometry compact><svg className="sigil-footprint-preview"
    role="img" aria-label={boundary?.channel ? "Straight barrier, top-down view" : boundary ? `${boundary.length} protected boundary segments`
      : `${range ? `Origin ${range} ft from caster` : "Centered on caster"}, ${cells.length ? `${cells.length} affected hexes` : "point effect"}, 5 ft per hex`}
    viewBox={`${left} ${-height} ${right - left} ${height * 2}`}>
    {cells.map(({ q, r }, index) => <polygon key={`${q}:${r}`} points={hexPolygon}
      transform={`translate(${xs[index]} ${ys[index]})`} fill={color} fillOpacity=".24"
      stroke={color} strokeOpacity=".85" strokeWidth=".65" vectorEffect="non-scaling-stroke" />)}
    {boundary && <polyline points={boundary.points.map(point => point.join(",")).join(" ")}
      transform={`translate(${origin} 0)`} fill="none" stroke={color} strokeWidth="1.6" vectorEffect="non-scaling-stroke" />}
    {range > 0 && <g stroke="currentColor" strokeWidth=".08">
      <path d={`M0 0H${origin}`} strokeDasharray=".24 .2" /><circle r=".18" fill="currentColor" />
    </g>}
    <circle cx={origin} r=".18" fill={color} />
    {effect.element === "air" && (effect.spread ?? 0) < 0 && effect.energy > 0 &&
      <circle cx={origin} r=".42" fill="none" stroke={color} strokeWidth=".08" />}
  </svg></ManifestationGeometry>;
}
