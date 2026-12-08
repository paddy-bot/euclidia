import { MATRIX_CENTER } from "./geometry";

export const CONNECTION_CHEVRON_WIDTH = 1.6;

export function chevronPath(tip: { x: number; y: number }, heading: number, back = 5, halfWidth = 4) {
  const x = tip.x - back * Math.cos(heading), y = tip.y - back * Math.sin(heading);
  const sideX = halfWidth * Math.sin(heading), sideY = halfWidth * Math.cos(heading);
  return `M${x + sideX} ${y - sideY}L${tip.x} ${tip.y}L${x - sideX} ${y + sideY}`;
}

type Port = { id: string; target: string };

export function castingCircleLayout<T extends { id: string; x?: number; y?: number }>(parts: T[], useStoredPositions = false) {
  const n = parts.length;
  const radius = n <= 1 ? 85 : n === 2 ? 68 : n === 3 ? 60 : n === 4 ? 51 : n === 7 ? 35 : n === 6 ? 38 : n > 7 ? Math.min(35, 90 * Math.sin(Math.PI / n)) : 44;
  const orbit = n <= 1 ? 0 : n === 2 ? 75 : n === 3 ? 77 : n === 4 ? 85 : 98;
  const ring = n === 7 ? 6 : n;
  const center = MATRIX_CENTER;
  const standardPositions = parts.map((part, index) => {
    const angle = index * 2 * Math.PI / ring + (n === 2 ? Math.PI / 2 : 0);
    const distance = index < ring ? orbit : 0;
    return { ...part, x: center + distance * Math.sin(angle), y: center - distance * Math.cos(angle) };
  });
  const canUseStoredPositions = useStoredPositions &&
    parts.every(part => Number.isFinite(part.x) && Number.isFinite(part.y)) &&
    new Set(parts.map(part => `${part.x}:${part.y}`)).size === n;
  const positioned = canUseStoredPositions
    ? parts.map(part => ({ ...part, x: part.x!, y: part.y! })) : standardPositions;
  const standardLayout = !canUseStoredPositions || positioned.every((part, index) =>
    Math.hypot(part.x - standardPositions[index].x, part.y - standardPositions[index].y) < 1e-5);
  const indexOf = (id: string) => parts.findIndex(part => part.id === id);
  const arcRadius = orbit + radius * .65;
  const polar = (angle: number) => ({
    x: center + arcRadius * Math.sin(angle), y: center - arcRadius * Math.cos(angle),
  });

  function outer(id: string, target: string) {
    if (!standardLayout) return false;
    const i = indexOf(id), j = indexOf(target);
    const separation = Math.abs(i - j);
    return i >= 0 && j >= 0 && i < ring && j < ring &&
      (separation === 1 || separation === ring - 1);
  }

  function arcDirection(port: Port) {
    const i = indexOf(port.id), j = indexOf(port.target);
    if (n === 2) return i === 1 ? 1 : -1;
    return (j - i + ring) % ring === 1 ? 1 : -1;
  }

  function endpoint(port: Port) {
    const from = positioned[indexOf(port.id)], to = positioned[indexOf(port.target)];
    if (outer(port.id, port.target)) {
      const angle = Math.atan2(from.x - center, center - from.y);
      const cosOffset = (arcRadius ** 2 + orbit ** 2 - radius ** 2) / (2 * arcRadius * orbit);
      const offset = Math.acos(Math.max(-1, Math.min(1, cosOffset)));
      return polar(angle + arcDirection(port) * offset);
    }
    const dx = to.x - from.x, dy = to.y - from.y;
    const length = Math.hypot(dx, dy);
    return { x: from.x + radius * dx / length, y: from.y + radius * dy / length };
  }

  function route(a: Port, b: Port, arrowCount = 1, reciprocal = false) {
    const from = endpoint(a), to = endpoint(b);
    const dx = to.x - from.x, dy = to.y - from.y;
    const startAngle = Math.atan2(from.x - center, center - from.y);
    const endAngle = Math.atan2(to.x - center, center - to.y);
    const direction = arcDirection(a);
    const turn = 2 * Math.PI;
    const delta = ((direction * (endAngle - startAngle)) % turn + turn) % turn;
    const curved = outer(a.id, b.id);
    const point = (t: number) => curved ? polar(startAngle + direction * delta * t)
      : { x: from.x + dx * t, y: from.y + dy * t };
    const command = curved ? `A${arcRadius} ${arcRadius} 0 0 ${direction === 1 ? 1 : 0}` : "L";
    const pathThrough = (stops: number[]) => stops.map((stop, index) => {
      const { x, y } = point(stop);
      return `${index === 0 ? "M" : command}${x} ${y}`;
    }).join(" ");
    const midpoint = reciprocal ? .70 : .5;
    const spacing = Math.min(reciprocal ? .10 : .12, (reciprocal ? .22 : .58) / Math.max(1, arrowCount - 1));
    const marks = Array.from({ length: arrowCount }, (_, index) =>
      midpoint + (index - (arrowCount - 1) / 2) * spacing);
    const length = curved ? arcRadius * delta : Math.hypot(dx, dy);
    const middle = point(midpoint);
    const before = point(midpoint - .001), after = point(midpoint + .001);
    const tangent = Math.atan2(after.y - before.y, after.x - before.x);
    const crossX = 4 * Math.sin(tangent), crossY = 4 * Math.cos(tangent);
    const crossbarPath = arrowCount === 0
      ? `M${middle.x + crossX} ${middle.y - crossY}L${middle.x - crossX} ${middle.y + crossY}`
      : "";
    const arrowPath = marks.map(mark => {
      const tip = point(mark);
      const ahead = point(mark + .001);
      const heading = Math.atan2(ahead.y - tip.y, ahead.x - tip.x);
      return chevronPath(tip, heading);
    }).join(" ");
    return {
      point,
      arrowPath,
      crossbarPath,
      path: pathThrough([0, ...marks, 1]),
      hitPath: pathThrough([reciprocal ? .5 : 0, 1]),
      length,
    };
  }

  return { positioned, radius, outer, endpoint, route };
}
