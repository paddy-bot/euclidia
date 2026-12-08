import reference from "../../MAGICAL_LAWS.md?raw";
import type { Calculation } from "../engine/calculationBreakdown";

const vocabulary = reference.split("## 1. Vocabulary and notation")[1]?.split("\n## ")[0] ?? "";

export const magicalNotation = [...vocabulary.matchAll(/^\| ([^|\r\n]+?) \| ([^|\r\n]+?) \|\s*$/gm)]
  .filter(([, symbol]) => symbol !== "Symbol")
  .map(([, symbol, meaning]) => ({ symbol, meaning }));

export function notationFor(entries: readonly Calculation[]) {
  const used = new Set(entries.flatMap(({ expression, substitution }) =>
    [...`${expression} ${substitution}`.matchAll(/χθ|ιθ|χ₀|[αβγδνεσικμρηθζΠωξφλτ]|\b[qnCGg]\b/g)].map(([symbol]) => symbol)));
  return magicalNotation.filter(({ symbol }) => used.has(symbol));
}
