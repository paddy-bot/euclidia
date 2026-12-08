export const hexWidth = Math.sqrt(3);
export const hexNeighbors = [[1, -1], [1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1]];
export const hexCorners = Array.from({ length: 6 }, (_, index) => {
  const angle = (index * 60 - 90) * Math.PI / 180;
  return [Math.cos(angle), Math.sin(angle)];
});
export const hexPolygon = hexCorners.map(point => point.join(",")).join(" ");

export function wardHexBoundary(cells: readonly { q: number; r: number }[], directions: number) {
  if (!directions) return [];
  const occupied = new Set(cells.map(({ q, r }) => `${q}:${r}`));
  const vertexKey = ([x, y]: number[]) => `${Math.round(2 * x / hexWidth)}:${Math.round(2 * y)}`;
  const boundary = new Map<string, { start: number[]; end: number[] }>();
  for (const { q, r } of cells) {
    hexNeighbors.forEach(([dq, dr], edge) => {
      if (occupied.has(`${q + dq}:${r + dr}`)) return;
      const corner = ([x, y]: number[]) => [hexWidth * (q + r / 2) + x, 1.5 * r + y];
      const start = corner(hexCorners[edge]);
      const end = corner(hexCorners[(edge + 1) % hexCorners.length]);
      boundary.set(vertexKey(start), { start, end });
    });
  }

  // Find the leading corner of the forward direction, then walk the boundary clockwise.
  let current: { start: number[]; end: number[] } | undefined;
  let closest = Infinity;
  for (const edge of boundary.values()) {
    const [x, y] = edge.start;
    const distance = Math.abs(Math.atan2(y, x) + Math.PI / 6);
    if (distance < closest) {
      closest = distance;
      current = edge;
    }
  }
  if (!current) return [];
  const points = [current.start];
  const edgeCount = Math.round(boundary.size * directions / hexNeighbors.length);
  for (let i = 0; i < edgeCount && current; i++) {
    points.push(current.end);
    current = boundary.get(vertexKey(current.end));
  }
  return points;
}
