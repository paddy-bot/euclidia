import type { ElementEffect } from "./interpretation";
export type SpellEdge = {
  a: { id: string };
  b: { id: string };
  kind: "synthesis" | "application";
};
export type PatternContext = {
  ids: string[];
  effects: ElementEffect[];
  links: SpellEdge[];
  angle: number;
  family: string;
  projection: number;
  duration?: number;
};
export function prismatic(c: PatternContext) {
  return c.effects.some(
    (w, i) =>
      !w.warnings.length &&
      w.element === "water" &&
      w.energy > 0 &&
      c.effects.reduce(
        (sum, h, j) =>
          sum +
          (!h.warnings.length &&
          h.element === "heat" &&
          c.links.some(
            (l) =>
              l.kind === "application" &&
              l.a.id === c.ids[j] &&
              l.b.id === c.ids[i],
          )
            ? h.energy
            : 0),
        0,
      ) /
        w.energy <=
        -5 &&
      c.effects.some(
        (l, k) =>
          !l.warnings.length &&
          l.element === "light" &&
          l.energy > 0 &&
          c.links.some(
            (e) =>
              e.kind === "application" &&
              e.a.id === c.ids[k] &&
              e.b.id === c.ids[i],
          ),
      ),
  );
}
