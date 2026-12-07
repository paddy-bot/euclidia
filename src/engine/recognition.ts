import { generateMatrixPoints } from "./geometry";
import { distance as segmentDistance } from "./separation";
import { getGlowColor, runeVertexCategory } from "./runes";
import type {
  Rune,
  Stroke,
} from "./runes";

import type { 
    GeometryMode 
} from "../settings/game";

/* Recognition types */

interface Point {
  x: number;
  y: number;
}

interface Segment {
  a: Point;
  b: Point;
  strokeIndices: number[];
}

export interface RecognizedRune {
  rune: Rune;
  fidelity: number;
  potency: number;
  strokeIndices: number[];
  center: Point;
  scale: number;
  rotation: number;
  exact: boolean;
  color: string;
}

export interface RecognitionResult {
  matches: RecognizedRune[];
  strokeColors: Record<number, string>;
  unrecognizedStrokeIndices: number[];
}

/* Recognition settings */

const EPSILON = 0.00001;

/* Vector mathematics */

function subtract(a: Point, b: Point): Point {
  return {
    x: a.x - b.x,
    y: a.y - b.y,
  };
}

function magnitude(point: Point): number {
  return Math.hypot(point.x, point.y);
}

function distance(a: Point, b: Point): number {
  return magnitude(subtract(a, b));
}

function dot(a: Point, b: Point): number {
  return a.x * b.x + a.y * b.y;
}

function cross(a: Point, b: Point): number {
  return a.x * b.y - a.y * b.x;
}

function samePoint(
  a: Point,
  b: Point
): boolean {
  return distance(a, b) < EPSILON;
}

function geometryCenter(
  segments: Segment[]
): Point {
  const points = segments.flatMap(
    segment => [segment.a, segment.b]
  );

  if (!points.length) {
    return { x: 0, y: 0 };
  }

  const minX = Math.min(
    ...points.map(point => point.x)
  );

  const maxX = Math.max(
    ...points.map(point => point.x)
  );

  const minY = Math.min(
    ...points.map(point => point.y)
  );

  const maxY = Math.max(
    ...points.map(point => point.y)
  );

  return {
    x: (minX + maxX) / 2,
    y: (minY + maxY) / 2,
  };
}

/* Convert strokes into individual segments */

function createSegments(
  strokes: Stroke[]
): Segment[] {
  const segments: Segment[] = [];

  strokes.forEach((stroke, strokeIndex) => {
    for (
      let index = 0;
      index < stroke.length - 1;
      index++
    ) {
      const a = stroke[index];
      const b = stroke[index + 1];

      if (samePoint(a, b)) continue;

      const duplicate = segments.find(
        segment =>
          (
            samePoint(segment.a, a) &&
            samePoint(segment.b, b)
          ) ||
          (
            samePoint(segment.a, b) &&
            samePoint(segment.b, a)
          )
      );

      if (duplicate) {
        duplicate.strokeIndices.push(strokeIndex);
        continue;
      }

      segments.push({
        a: { ...a },
        b: { ...b },
        strokeIndices: [strokeIndex],
      });
    }
  });

  return segments;
}

/* Merge collinear segments */

function mergeCollinear(
  segments: Segment[]
): Segment[] {
  const result = segments.map(segment => ({
    a: { ...segment.a },
    b: { ...segment.b },
    strokeIndices: [...segment.strokeIndices],
  }));

  let changed = true;

  while (changed) {
    changed = false;

    outer:
    for (let i = 0; i < result.length; i++) {
      for (
        let j = i + 1;
        j < result.length;
        j++
      ) {
        const first = result[i];
        const second = result[j];

        let shared: Point | null = null;
        let a: Point | null = null;
        let b: Point | null = null;

        if (samePoint(first.a, second.a)) {
          shared = first.a;
          a = first.b;
          b = second.b;
        } else if (
          samePoint(first.a, second.b)
        ) {
          shared = first.a;
          a = first.b;
          b = second.a;
        } else if (
          samePoint(first.b, second.a)
        ) {
          shared = first.b;
          a = first.a;
          b = second.b;
        } else if (
          samePoint(first.b, second.b)
        ) {
          shared = first.b;
          a = first.a;
          b = second.a;
        }

        if (!shared || !a || !b) continue;

        const u = subtract(a, shared);
        const v = subtract(b, shared);

        const length =
          magnitude(u) * magnitude(v);

        if (length < EPSILON) continue;

        const collinear =
          Math.abs(cross(u, v)) / length <
          EPSILON;

        const opposite =
          dot(u, v) < 0;

        if (!collinear || !opposite) {
          continue;
        }

        const connections = result.filter(
          segment =>
            samePoint(segment.a, shared!) ||
            samePoint(segment.b, shared!)
        ).length;

        // Preserve branching vertices.

        if (connections !== 2) continue;

        result[i] = {
          a,
          b,
          strokeIndices: [
            ...new Set([
              ...first.strokeIndices,
              ...second.strokeIndices,
            ]),
          ],
        };

        result.splice(j, 1);

        changed = true;

        break outer;
      }
    }
  }

  return result;
}

/* Geometry transformations */

function calculatePotency(
  fidelity: number
): number {
  if (fidelity >= 1 - EPSILON) return 1;

  return fidelity * fidelity;
}

function createRecognition(
  rune: Rune,
  segments: Segment[],
  fidelity: number,
  scale: number,
  rotation: number
): RecognizedRune {
  return {
    rune,
    fidelity,
    potency: calculatePotency(fidelity),

    strokeIndices: [
      ...new Set(
        segments.flatMap(
          segment => segment.strokeIndices
        )
      ),
    ].sort((a, b) => a - b),

    center: geometryCenter(segments),

    scale,
    rotation,

    exact: fidelity >= 1 - EPSILON,

    color: getGlowColor(rune),
  };
}

function connectedComponents(
  segments: Segment[]
): Segment[][] {
  const remaining = new Set(
    segments.map((_, index) => index)
  );

  const components: Segment[][] = [];

  while (remaining.size) {
    const first = remaining.values().next()
      .value as number;

    remaining.delete(first);

    const queue = [first];
    const component: Segment[] = [];

    while (queue.length) {
      const index = queue.pop()!;
      const segment = segments[index];

      component.push(segment);

      for (const otherIndex of remaining) {
        const other = segments[otherIndex];

        const connected =
          samePoint(segment.a, other.a) ||
          samePoint(segment.a, other.b) ||
          samePoint(segment.b, other.a) ||
          samePoint(segment.b, other.b) ||
          segmentDistance(segment.a, segment.b, other.a, other.b) < EPSILON;

        if (!connected) continue;

        remaining.delete(otherIndex);
        queue.push(otherIndex);
      }
    }

    components.push(component);
  }

  return components;
}

/* Remove duplicate recognition candidates */

function removeDuplicates(
  matches: RecognizedRune[]
): RecognizedRune[] {
  const unique = new Map<
    string,
    RecognizedRune
  >();

  for (const match of matches) {
    const key =
      match.rune.id +
      ":" +
      match.strokeIndices.join(",");

    const existing = unique.get(key);

    if (
      !existing ||
      match.fidelity > existing.fidelity
    ) {
      unique.set(key, match);
    }
  }

  return [...unique.values()];
}

/* Resolve competing matches */

function resolveMatches(
  matches: RecognizedRune[]
): RecognizedRune[] {
  const sorted = [...matches].sort(
    (a, b) => {
      // Prefer geometrically accurate matches.

      if (
        Math.abs(a.fidelity - b.fidelity) >
        EPSILON
      ) {
        return b.fidelity - a.fidelity;
      }

      // Prefer more complete geometry.

      return (
        b.strokeIndices.length -
        a.strokeIndices.length
      );
    }
  );

  const accepted: RecognizedRune[] = [];

  const occupied = new Set<number>();

  for (const match of sorted) {
    const conflicting =
      match.strokeIndices.some(
        index => occupied.has(index)
      );

    if (conflicting) continue;

    accepted.push(match);

    match.strokeIndices.forEach(
      index => occupied.add(index)
    );
  }

  return accepted;
}

// Normalize elemental diameters and overlapping radial strokes into atomic edges.
function polarSegments(strokes: Stroke[]): Segment[] {
  const vertices = generateMatrixPoints(5).filter(v=>v.id === "0,0" || v.id.startsWith("e"));
  const result: Segment[] = [];
  for (const line of createSegments(strokes)) {
    const inner = (p:Point)=>vertices.some(v=>samePoint(v,p));
    const d = subtract(line.b,line.a);
    const points = inner(line.a)&&inner(line.b) ? vertices.filter(v=>Math.abs(cross(subtract(v,line.a),d))<EPSILON && dot(subtract(v,line.a),d)>=-EPSILON && dot(subtract(v,line.b),d)<=EPSILON).sort((a,b)=>distance(a,line.a)-distance(b,line.a)) : [line.a,line.b];
    for(let i=1;i<points.length;i++) {
      const a=points[i-1], b=points[i];
      const existing=result.find(s=>(samePoint(s.a,a)&&samePoint(s.b,b))||(samePoint(s.a,b)&&samePoint(s.b,a)));
      if(existing) existing.strokeIndices.push(...line.strokeIndices); else result.push({a,b,strokeIndices:[...line.strokeIndices]});
    }
  }
  return result;
}

// Match discrete ring/angle coordinates, not distorted Euclidean lengths.
function recognizePolar(rune: Rune, components: Segment[][]): RecognizedRune[] {
  const points = generateMatrixPoints(5);
  const element = rune.category === "Element";
  const template = polarSegments(rune.strokes);
  function encode(p: Point): [number, number] | null {
    const v = points.find(q => distance(p,q) < EPSILON);
    if (!v) return null;
    if (v.id === "0,0") return element ? [0,0] : null;
    const [ring, index] = v.id.split(":");
    if (element ? !ring.startsWith("e") : !ring.startsWith("m")) return null;
    const r = Number(ring.slice(1));
    return [r, element ? Number(index) : 2*Number(index)+(r-1)%2];
  }
  const period = element ? 6 : 36;
  function edgeKey(line: Segment, dr: number, da: number): string | null {
    const a = encode(line.a);
    const b = encode(line.b);
    if (!a || !b) return null;
    return [a, b].map(([ring, angle]) =>
      `${ring + dr}:${element && ring === 0 ? 0 : (angle + da + period) % period}`
    ).sort().join("-");
  }

  const componentByEdge = new Map<string, Segment[]>();
  for (const component of components) {
    for (const segment of component) {
      const key = edgeKey(segment, 0, 0);
      if (key !== null) componentByEdge.set(key, component);
    }
  }

  const matches: RecognizedRune[] = [];
  const hasSeparatePieces = connectedComponents(template).length > 1;
  for (const dr of element ? [0] : [-2, -1, 0, 1, 2]) {
    for (let da = 0; da < period; da++) {
      const keys = new Set(template.map(segment => edgeKey(segment, dr, da)));
      if (keys.has(null) || keys.size !== template.length) continue;

      // All pieces use the same transform, and every touched component must match in full.
      const matched = new Set<Segment[]>();
      for (const key of keys) {
        const component = key === null ? undefined : componentByEdge.get(key);
        if (component) matched.add(component);
      }
      if (!hasSeparatePieces && matched.size !== 1) continue;
      const segments = [...matched].flat();
      if (segments.length !== keys.size ||
        !segments.every(segment => keys.has(edgeKey(segment, 0, 0)))) continue;

      matches.push(createRecognition(rune, segments, 1, 1, da * 2 * Math.PI / period));
    }
  }
  return matches;
}

/* Main recognition function */

export function recognizeRunes(
  strokes: Stroke[],
  runes: Rune[],
  _mode: GeometryMode = "exact",
  temporalIndex = 0
): RecognitionResult {
  const candidates = polarSegments(strokes);

  const activeRunes = runes.filter(
    rune =>
      rune.active && countRuneSegments(rune.strokes) >= 2 &&
      (
        rune.temporalIndex === 0 ||
        rune.temporalIndex === temporalIndex
      )
  );

  const components = connectedComponents(candidates);
  const inRegion = (category: "Element" | "Modifier") =>
    components.filter(group => group.every(s => runeVertexCategory(s.a) === category && runeVertexCategory(s.b) === category));
  const elements = inRegion("Element");
  const modifiers = inRegion("Modifier");
  const possibleMatches = activeRunes.flatMap(rune => {
    if (rune.category === "Element") return recognizePolar(rune, elements);
    if (rune.category === "Modifier") return recognizePolar(rune, modifiers);
    return [];
  });
  const matches = resolveMatches(removeDuplicates(possibleMatches));

  const strokeColors: Record<number, string> = {};

  for (const match of matches) {
    for (const index of match.strokeIndices) {
      strokeColors[index] = match.color;
    }
  }

  const unrecognizedStrokeIndices = strokes
    .map((_, index) => index)
    .filter(
      index => !(index in strokeColors)
    );

  return {
    matches,
    strokeColors,
    unrecognizedStrokeIndices,
  };
}

export function countRuneSegments(strokes: Stroke[]): number {
  return mergeCollinear(createSegments(strokes)).length;
}

/* Display helpers */

export function formatPotency(
  potency: number
): string {
  return `${Math.round(potency * 100)}%`;
}

export function formatFidelity(
  fidelity: number
): string {
  return `${Math.round(fidelity * 100)}%`;
}

export function getFidelityLabel(
  fidelity: number
): string {
  if (fidelity >= 1 - EPSILON) {
    return "Perfect";
  }

  if (fidelity >= 0.9) {
    return "Excellent";
  }

  if (fidelity >= 0.8) {
    return "Good";
  }

  if (fidelity >= 0.7) {
    return "Distorted";
  }

  return "Unstable";
}