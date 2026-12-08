import { MATRIX_CENTER } from "./geometry";
import type { TemporalMode } from "./temporal";

const revolution = 2 * Math.PI;
// SVG geometry only. These dimensions do not set a resource cost.
const initialWidth = 2;
const widthIncreasePerRadian = 12 / revolution;

function angularDistance(degrees: number) {
  return Math.min(360, Math.abs(degrees)) * Math.PI / 180;
}

export function temporalLensWidth(radians: number) {
  return initialWidth + widthIncreasePerRadian * radians;
}

export function temporalLensArea(radius: number, degrees: number) {
  const theta = angularDistance(degrees);
  return radius * (initialWidth * theta + widthIncreasePerRadian * theta * theta / 2);
}

export function taperedTemporalPath(radius: number, degrees: number, mode: TemporalMode = "persistence") {
  const theta = angularDistance(degrees);
  if (theta === 0) return "";

  const direction = mode === "continuation" ? -1 : 1;
  const pieces = Math.ceil(theta / (Math.PI / 12));

  function edgePoint(t: number, edge: number) {
    const angle = t === revolution ? 0 : direction * t;
    const sin = Math.sin(angle);
    const cos = Math.cos(angle);
    const radial = radius + edge * temporalLensWidth(t) / 2;
    const slope = edge * widthIncreasePerRadian / 2;
    return {
      x: MATRIX_CENTER + radial * sin,
      y: MATRIX_CENTER - radial * cos,
      dx: slope * sin + direction * radial * cos,
      dy: -slope * cos + direction * radial * sin,
    };
  }

  function traceEdge(edge: number, start: number, end: number, command: "M" | "L") {
    const step = (end - start) / pieces;
    let from = edgePoint(start, edge);
    let path = `${command}${from.x} ${from.y}`;
    for (let i = 1; i <= pieces; i++) {
      const to = edgePoint(i === pieces ? end : start + i * step, edge);
      // Match the position and tangent of the polar curve at both ends of each cubic.
      path += `C${from.x + from.dx * step / 3} ${from.y + from.dy * step / 3} ` +
        `${to.x - to.dx * step / 3} ${to.y - to.dy * step / 3} ${to.x} ${to.y}`;
      from = to;
    }
    return path;
  }

  // At a full turn the radial end caps meet, exposing the wider end on both sides of the start.
  return `${traceEdge(1, 0, theta, "M")}${traceEdge(-1, theta, 0, "L")}Z`;
}
