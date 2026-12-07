import { sigilEquilibrium } from "./equilibrium";
import { generateMatrixPoints } from "./geometry";
import { movePolarShape } from "./polarMove";
import { recognizeRunes, type RecognitionResult } from "./recognition";
import type { Rune, Stroke } from "./runes";

export function suggestEquilibriumMove(
  strokes: Stroke[],
  recognition: RecognitionResult,
  runes: Rune[],
  diameter: number,
  temporalIndex: number,
) {
  const current = sigilEquilibrium(recognition, strokes);
  if (current === 2 || recognition.unrecognizedStrokeIndices.length) return null;

  const grid = generateMatrixPoints(diameter);
  const outer = grid.filter(vertex => vertex.id.startsWith("m"));
  const signature = (result: RecognitionResult) => result.matches
    .map(match => JSON.stringify([match.rune.id, match.strokeIndices])).sort().join("|");
  const originalSignature = signature(recognition);
  let best: { strokes: Stroke[]; preview: Stroke[]; name: string; multiplier: number } | null = null;

  for (const match of recognition.matches) {
    if (match.rune.category !== "Modifier") continue;
    const point = strokes[match.strokeIndices[0]]?.[0];
    const anchor = point && outer.find(vertex => Math.hypot(vertex.x - point.x, vertex.y - point.y) < 1e-5);
    if (!anchor) continue;

    for (const destination of outer) {
      const moved = movePolarShape(strokes, match.strokeIndices, grid, anchor, destination);
      if (!moved) continue;
      const multiplier = sigilEquilibrium(recognition, moved);
      if (multiplier <= (best?.multiplier ?? current)) continue;

      const recognized = recognizeRunes(moved, runes, "exact", temporalIndex);
      if (recognized.unrecognizedStrokeIndices.length || signature(recognized) !== originalSignature) continue;
      best = {
        strokes: moved, preview: match.strokeIndices.map(index => moved[index]),
        name: match.rune.name, multiplier,
      };
      if (multiplier === 2) return best;
    }
  }
  return best;
}
