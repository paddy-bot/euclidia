import { sigilFootprint } from "../engine/sigilFootprint";

import { hexCorners, hexNeighbors, hexPolygon, hexWidth } from "../engine/hexGrid";

export default function SigilFootprintPreview({ spread, color, range, element }: { spread: number; color: string; range: number; element: string }) {
  const barrier = element === "ward";
  const { radius, hexCount, label } = sigilFootprint(spread, element);
  const shift = range / 5;
  const originX = hexWidth * shift;
  const gridRadius = radius + 1;
  const distanceFromOrigin = (q: number, r: number) => Math.max(Math.abs(q - shift), Math.abs(r), Math.abs(q - shift + r));
  const cells = [];
  for (let r = -gridRadius; r <= gridRadius; r++) {
    for (let q = Math.max(-gridRadius, -r - gridRadius); q <= Math.min(gridRadius, -r + gridRadius) + shift; q++) {
      cells.push({ q, r, distance: distanceFromOrigin(q, r) });
    }
  }
  const halfWidth = hexWidth * (gridRadius + 0.6);
  const halfHeight = 1.5 * gridRadius + 1.2;

  return <svg className="sigil-footprint-preview"
    role="img" aria-label={`${range ? `Origin ${range} ft from caster` : barrier ? "Centered on caster" : "Centered area of effect"}, ${barrier && hexCount > 0 ? `barrier enclosing ${hexCount} ${hexCount > 1 ? "hexes" : "hex"}` : range && !hexCount ? "point effect" : label}, 5 ft per hex`}
    viewBox={`${-halfWidth} ${-halfHeight} ${2 * halfWidth + originX} ${2 * halfHeight}`}>
    {cells.map(({ q, r, distance }) => {
      const affected = !barrier && hexCount > 0 && distance <= radius;
      return <polygon key={`${q},${r}`} points={hexPolygon}
        transform={`translate(${hexWidth * (q + r / 2)} ${1.5 * r})`}
        fill={affected ? color : "none"} fillOpacity={0.24}
        stroke={affected ? color : "currentColor"} strokeOpacity={affected ? 0.85 : 0.28}
        strokeWidth={0.65} vectorEffect="non-scaling-stroke" />;
    })}
    {barrier && hexCount > 0 && cells.filter(cell => cell.distance <= radius).map(({ q, r }) => (
      <g key={`${q},${r}`} transform={`translate(${hexWidth * (q + r / 2)} ${1.5 * r})`}>
        {hexNeighbors.map(([dq, dr], i) => {
          if (distanceFromOrigin(q + dq, r + dr) <= radius) return null;
          const [x1, y1] = hexCorners[i];
          const [x2, y2] = hexCorners[(i + 1) % hexCorners.length];
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2}
            stroke={color} strokeWidth={1.6} vectorEffect="non-scaling-stroke" />;
        })}
      </g>
    ))}
    {range > 0 && <g stroke="currentColor" strokeWidth={0.08}>
      <path d={`M0 0 H${originX}`} strokeDasharray="0.24 0.2" />
      <circle r={0.18} fill="currentColor" />
    </g>}
    <circle cx={originX} r={0.18} fill={color} />
  </svg>;
}
