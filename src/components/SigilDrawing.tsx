import { getGridSpacing, getRingLayout, MATRIX_RADIUS, SIGIL_GRID_DISPLAY_SCALE } from "../engine/geometry";
import type { Stroke } from "../engine/runes";

type DrawingProps = {
  sigil: { diameter: number; strokes: Stroke[] };
  colors: Record<number, string>;
  radius?: number;
  glow?: boolean;
  great?: boolean;
};

export function SigilDrawing({ sigil, colors, radius = 36, glow = false, great = false }: DrawingProps) {
  const scale = radius / MATRIX_RADIUS * SIGIL_GRID_DISPLAY_SCALE;
  const spacing = getGridSpacing(sigil.diameter) * scale;
  const gold = "var(--inscription-color, var(--matrix-accent))";
  return <>
    <circle r={radius} fill="none" stroke={gold} />
    <circle className={great ? "great-element-ring" : undefined} r={getRingLayout(sigil.diameter).boundary * scale} fill="none" stroke={gold} />
    {sigil.strokes.map((stroke, index) => <polyline key={index}
      points={stroke.map(point => `${point.x * spacing},${-point.y * spacing}`).join(" ")}
      stroke={colors[index] ?? gold} strokeWidth="1.8" fill="none"
      style={glow && colors[index] ? { filter: `drop-shadow(0 0 2px ${colors[index]})` } : undefined} />)}
  </>;
}

export function SigilThumbnail(props: Pick<DrawingProps, "sigil" | "colors" | "great">) {
  return <svg className="sigil-thumbnail" viewBox="-40 -40 80 80" width="40" height="40" aria-hidden="true">
    <SigilDrawing {...props} />
  </svg>;
}
