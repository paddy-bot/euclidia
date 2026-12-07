import type { MatrixPoint } from "./geometry";
import type { RunePoint, Stroke } from "./runes";
import { distance, segments } from "./separation";

function polarVertex(point: MatrixPoint) {
  const [ring, index] = point.id.split(":");
  if (ring === "0,0") return { region: "e", ring: 0, angle: 0 };
  const radial = Number(ring.slice(1));
  return {
    region: ring[0],
    ring: radial,
    angle: ring[0] === "e" ? Number(index) : 2 * Number(index) + (radial - 1) % 2,
  };
}

export function movePolarShape(
  strokes: Stroke[],
  selected: number[],
  vertices: MatrixPoint[],
  anchor: MatrixPoint,
  destination: MatrixPoint,
  allowOriginalPosition = false,
): Stroke[] | null {
  if (!selected.length || (!allowOriginalPosition && anchor.id === destination.id)) return null;
  const origin = polarVertex(anchor);
  const target = polarVertex(destination);
  if (origin.region !== target.region || !origin.ring || !target.ring) return null;

  const period = origin.region === "e" ? 6 : 36;
  const radialShift = target.ring - origin.ring;
  const angularShift = target.angle - origin.angle;
  const polar = vertices.map(point => ({ point, ...polarVertex(point) }));
  const findVertex = ({ x, y }: RunePoint) =>
    polar.find(vertex => Math.hypot(vertex.point.x - x, vertex.point.y - y) < 1e-5);

  const moved = [...strokes];
  for (const index of selected) {
    const next: Stroke = [];
    for (const point of strokes[index]) {
      const from = findVertex(point);
      if (!from || from.region !== origin.region) return null;
      const ring = from.ring + radialShift;
      const angle = from.ring === 0 ? 0 : (from.angle + angularShift + period) % period;
      const snapped = polar.find(vertex => vertex.region === from.region && vertex.ring === ring && vertex.angle === angle);
      if (!snapped) return null;
      next.push({ x: snapped.point.x, y: snapped.point.y });
    }
    moved[index] = next;
  }

  const stationary = segments(strokes, strokes.flatMap((_, index) => selected.includes(index) ? [] : [index]));
  if (segments(moved, selected).some(([a, b]) =>
    stationary.some(([c, d]) => distance(a, b, c, d) < 1e-5)
  )) return null;

  return moved;
}

export function pastePolarShape(
  strokes: Stroke[],
  copied: Stroke[],
  vertices: MatrixPoint[],
  anchor: MatrixPoint,
  destination: MatrixPoint,
): Stroke[] | null {
  const indices = copied.map((_, index) => strokes.length + index);
  return movePolarShape([...strokes, ...copied], indices, vertices, anchor, destination, true);
}
