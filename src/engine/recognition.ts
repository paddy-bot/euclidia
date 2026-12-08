import { generateLegacyRuneTemplatePoints, generateMatrixPoints, LEGACY_MODIFIER_RING_COUNT, MODIFIER_RING_COUNT } from "./geometry";
import { distance as segmentDistance } from "./separation";
import { getGlowColor, runeVertexCategory } from "./runes";
import type {
  Rune,
  Stroke,
} from "./runes";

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
  strokeIndices: number[];
  center: Point;
  scale: number;
  rotation: number;
  radialShift?: number;
  exact: boolean;
  color: string;
}

export interface RecognitionResult {
  matches: RecognizedRune[];
  strokeColors: Record<number, string>;
  unrecognizedStrokeIndices: number[];
  ambiguousRunes?: string[][];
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
const recognitionGrid = generateMatrixPoints(5);
const legacyRecognitionGrid = generateLegacyRuneTemplatePoints(5);
const innerVertices = recognitionGrid.filter(v => v.id === "0,0" || v.id.startsWith("e"));

function polarSegments(strokes: Stroke[]): Segment[] {
  const vertices = innerVertices;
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

type PolarVertex = [ring: number, angle: number];

function encodeVertex(point: Point, grid: typeof recognitionGrid, element: boolean): PolarVertex | null {
  const vertex = grid.find(candidate => distance(point, candidate) < EPSILON);
  if (!vertex) return null;
  if (vertex.id === "0,0") return element ? [0, 0] : null;
  const [ring, index] = vertex.id.split(":");
  if (!ring.startsWith(element ? "e" : "m")) return null;
  const radius = Number(ring.slice(1));
  return [radius, element ? Number(index) : 2 * Number(index) + (radius - 1) % 2];
}

function polarEdgeKey(a: PolarVertex, b: PolarVertex, dr: number, da: number, period: number) {
  const vertexKey = ([ring, angle]: PolarVertex) =>
    `${ring + dr}:${period === 6 && ring === 0 ? 0 : (angle + da + period) % period}`;
  const first = vertexKey(a), second = vertexKey(b);
  return first < second ? `${first}-${second}` : `${second}-${first}`;
}

type PolarTemplate = { separate: boolean; transforms: { keys: Set<string>; dr: number; rotation: number }[] };
const templateCache = new Map<string, PolarTemplate>();

function compilePolarTemplate(rune: Rune): PolarTemplate {
  // Geometry and category are the only template inputs. Match metadata still comes from the current rune.
  const cacheKey = JSON.stringify([rune.category, rune.strokes]);
  const cached = templateCache.get(cacheKey);
  if (cached) return cached;

  const element = rune.category === "Element";
  const template = polarSegments(rune.strokes);
  const grid = element ? recognitionGrid : legacyRecognitionGrid;
  const edges = template.map(({ a, b }) => [encodeVertex(a, grid, element), encodeVertex(b, grid, element)] as const);
  const result: PolarTemplate = { separate: connectedComponents(template).length > 1, transforms: [] };
  if (edges.every(([a, b]) => a && b)) {
    const period = element ? 6 : 36;
    // Legacy templates can shift inward, but every matched edge must exist on the current grid.
    const ringShifts = element ? [0] : Array.from(
      { length: MODIFIER_RING_COUNT + LEGACY_MODIFIER_RING_COUNT - 1 },
      (_, i) => i + 1 - LEGACY_MODIFIER_RING_COUNT,
    );
    for (const dr of ringShifts) {
      for (let da = 0; da < period; da++) {
        const keys = new Set(edges.map(([a, b]) => polarEdgeKey(a!, b!, dr, da, period)));
        if (keys.size === template.length) result.transforms.push({ keys, dr, rotation: da * 2 * Math.PI / period });
      }
    }
  }
  if (templateCache.size >= 128) {
    const oldest = templateCache.keys().next();
    if (!oldest.done) templateCache.delete(oldest.value);
  }
  templateCache.set(cacheKey, result);
  return result;
}

function indexPolarComponents(components: Segment[][], element: boolean) {
  const componentByEdge = new Map<string, Segment[]>();
  const edgeBySegment = new Map<Segment, string>();
  for (const component of components) {
    for (const segment of component) {
      const a = encodeVertex(segment.a, recognitionGrid, element);
      const b = encodeVertex(segment.b, recognitionGrid, element);
      if (!a || !b) continue;
      const key = polarEdgeKey(a, b, 0, 0, element ? 6 : 36);
      componentByEdge.set(key, component);
      edgeBySegment.set(segment, key);
    }
  }
  return { componentByEdge, edgeBySegment };
}

function recognizePolar(rune: Rune, { componentByEdge, edgeBySegment }: ReturnType<typeof indexPolarComponents>): RecognizedRune[] {
  if (!componentByEdge.size) return [];
  const { separate, transforms } = compilePolarTemplate(rune);
  const matches: RecognizedRune[] = [];
  for (const { keys, dr, rotation } of transforms) {
    const matched = new Set<Segment[]>();
    for (const key of keys) {
      const component = componentByEdge.get(key);
      if (component) matched.add(component);
    }
    if (!separate && matched.size !== 1) continue;
    const segments = [...matched].flat();
    if (segments.length !== keys.size ||
      !segments.every(segment => keys.has(edgeBySegment.get(segment)!))) continue;
    matches.push({ ...createRecognition(rune, segments, 1, 1, rotation), radialShift: dr });
  }
  return matches;
}

export function findRuneGeometryConflict(rune: Rune, registry: readonly Rune[]) {
  function recognizesWholeGeometry(template: Rune, drawing: Rune) {
    const result = recognizeRunes(drawing.strokes, [{ ...template, active: true, temporalIndex: 0 }]);
    return result.unrecognizedStrokeIndices.length === 0 && result.matches.length === 1 && result.matches[0].exact;
  }
  return registry.find(other => other.id !== rune.id && other.category === rune.category &&
    (recognizesWholeGeometry(other, rune) || recognizesWholeGeometry(rune, other)));
}

/* Main recognition function */

export function recognizeRunes(
  strokes: Stroke[],
  runes: Rune[],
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
  const elements = indexPolarComponents(inRegion("Element"), true);
  const modifiers = indexPolarComponents(inRegion("Modifier"), false);
  const possibleMatches = activeRunes.flatMap(rune => {
    if (rune.category === "Element") return recognizePolar(rune, elements);
    if (rune.category === "Modifier") return recognizePolar(rune, modifiers);
    return [];
  });
  const candidatesByRune = removeDuplicates(possibleMatches);
  const matches = resolveMatches(candidatesByRune);
  const ambiguousRunes = matches.flatMap(match => {
    const alternatives = candidatesByRune.filter(other => other.rune.id !== match.rune.id &&
      Math.abs(other.fidelity - match.fidelity) < EPSILON &&
      other.strokeIndices.length === match.strokeIndices.length &&
      other.strokeIndices.every(index => match.strokeIndices.includes(index)));
    return alternatives.length ? [[...new Set([match.rune.name, ...alternatives.map(other => other.rune.name)])]] : [];
  });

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
    ...(ambiguousRunes.length ? { ambiguousRunes } : {}),
  };
}

export function countRuneSegments(strokes: Stroke[]): number {
  return mergeCollinear(createSegments(strokes)).length;
}
export function hasGreatElement(recognition: RecognitionResult) {
  return recognition.matches.some(({ rune }) => rune.category === "Element" && rune.tier === "Great");
}
