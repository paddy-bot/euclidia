import { MATRIX_CENTER } from "./geometry";

type Port = { id: string; target: string };

export function castingCircleLayout<T extends { id: string }>(parts: T[]) {
  const n = parts.length;
  const radius = n <= 1 ? 85 : n === 2 ? 68 : n === 3 ? 60 : n === 4 ? 51 : n === 7 ? 39 : 44;
  const orbit = n <= 1 ? 0 : n === 2 ? 75 : n === 3 ? 77 : n === 4 ? 85 : 98;
  const ring = n === 7 ? 6 : n;
  const center = MATRIX_CENTER;
  const positioned = parts.map((part, index) => {
    const angle = index * 2 * Math.PI / ring + (n === 2 ? Math.PI / 2 : 0);
    const distance = index < ring ? orbit : 0;
    return { ...part, x: center + distance * Math.sin(angle), y: center - distance * Math.cos(angle) };
  });
  const indexOf = (id: string) => parts.findIndex(part => part.id === id);
  const arcRadius = orbit + radius * .65;
  const polar = (angle: number) => ({
    x: center + arcRadius * Math.sin(angle), y: center - arcRadius * Math.cos(angle),
  });

  function outer(id: string, target: string) {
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

  function route(a: Port, b: Port) {
    const from = endpoint(a), to = endpoint(b);
    const start = `M${from.x} ${from.y}`;
    if (!outer(a.id, b.id)) {
      const mid = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
      return { path: `${start} L${mid.x} ${mid.y} L${to.x} ${to.y}`, length: Math.hypot(to.x - from.x, to.y - from.y) };
    }
    const startAngle = Math.atan2(from.x - center, center - from.y);
    const endAngle = Math.atan2(to.x - center, center - to.y);
    const direction = arcDirection(a);
    const turn = 2 * Math.PI;
    const delta = ((direction * (endAngle - startAngle)) % turn + turn) % turn;
    const mid = polar(startAngle + direction * delta / 2);
    const arc = `A${arcRadius} ${arcRadius} 0 0 ${direction === 1 ? 1 : 0}`;
    return { path: `${start} ${arc} ${mid.x} ${mid.y} ${arc} ${to.x} ${to.y}`, length: arcRadius * delta };
  }

  return { positioned, radius, outer, endpoint, route };
}
