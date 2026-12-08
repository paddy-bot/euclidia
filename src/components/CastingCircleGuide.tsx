import { useId } from "react";
import { castingCircleLayout } from "../engine/castingCircleLayout";
import { SPELL_BORDER_RADIUS, SPELL_TEMPORAL_RADIUS } from "../engine/geometry";
import { spellRingInk } from "../engine/ink";
import { getGlowColor, loadRunes } from "../engine/runes";
import Lens from "./Lens";

const accent = "var(--matrix-accent)";
const borderInk = spellRingInk(0, 0);
const features = [
  { name: "Spell border", text: `Encloses the inscription. The border contributes ${borderInk} before the Ink Cost Divisor.`,
    anchor: [220 - SPELL_BORDER_RADIUS, 220], badge: [14, 255] },
  { name: "Temporal lens", text: `Sets duration. The total duration determines its cost. Both sustained modes pay the same amount once at casting. An empty lens is instantaneous. A full turn lasts 24 hours. Read the taper from thin to thick. It grows clockwise for Persistent and counterclockwise for Continuous. Press Shift + Right or Shift + Left on the lens to choose its direction at the current duration.`,
    anchor: [371, 113], badge: [414, 97] },
  { name: "Aperture lens", text: `Drag clockwise for Channeling or counterclockwise for Focusing. Channeling retains affected hexes and Focusing retains radius for ordinary effects. Ward Channeling preserves barrier surface area and Ward Focusing concentrates defense on fewer sides. Press Shift + Right or Shift + Left to switch mode at the current angle. Each 30-degree step costs ${spellRingInk(30, 0) - borderInk} before the Ink Cost Divisor in either mode.`,
    anchor: [376, 262], badge: [412, 285] },
  { name: "Sigils", text: "The center holds the elemental rune. The space around it holds modifiers.",
    anchor: [145, 288], badge: [145, 323] },
  { name: "Connections", text: "With Draw, select the source first and then the target. A new connection starts as Synthesis, marked by a perpendicular stroke. Click it once for Stage 1 Application, then click again to advance the stage. Clicking after the highest stage returns the connection to Synthesis. The chevrons follow the original drawing direction, and their count shows the stage.",
    anchor: [199, 103], badge: [184, 146] },
];

const left = { id: "heat", target: "water" };
const right = { id: "water", target: "heat" };
const { positioned, radius, route } = castingCircleLayout([right, left]);

export default function CastingCircleGuide() {
  const marker = useId();
  const runes = loadRunes();

  return <section className="library-group casting-circle-guide">
    <h2>Anatomy of a Casting Circle</h2>
    <div className="casting-guide-layout">
      <svg viewBox="-6 0 452 440" role="img" aria-label="Casting circle with two sigils and five numbered callouts">
        <defs>
          <marker id={marker} markerWidth="7" markerHeight="7" refX="4" refY="3" orient="auto">
            <path d="M0 0L4 3L0 6" fill="none" stroke={accent} strokeWidth="1" />
          </marker>
        </defs>
        <circle cx={220} cy={220} r={SPELL_BORDER_RADIUS} fill="none" stroke={accent} />
        <Lens radius={SPELL_TEMPORAL_RADIUS} value={270} temporalMode="persistence" label="Temporal lens" thick color={accent} />
        <Lens radius={162} value={120} apertureMode="area" label="Aperture lens" color={accent} />
        <path d={route(left, right).path} fill="none" stroke={accent} strokeWidth="1.8" markerMid={`url(#${marker})`} />
        {positioned.map(({ id, x, y }) => {
          const rune = runes.find(item => item.active && item.name.trim().toLowerCase() === id);
          const points = rune?.strokes.flat() ?? [];
          const scale = 19 / Math.max(1, ...points.map(point => Math.hypot(point.x, point.y)));
          return <g key={id} transform={`translate(${x} ${y})`}>
            <circle r={radius} fill="none" stroke={accent} />
            <circle r={23} fill="none" stroke={accent} />
            {points.length ? rune?.strokes.map((line, index) =>
              <polyline key={index} points={line.map(point => `${point.x * scale},${-point.y * scale}`).join(" ")}
                fill="none" stroke={getGlowColor(rune)} strokeWidth="2" />)
              : <text textAnchor="middle" dominantBaseline="central" fill={accent} fontSize="10">{id}</text>}
          </g>;
        })}
        {features.map(({ name, anchor: [x, y], badge: [bx, by] }, index) => <g key={name}>
          <line x1={x} y1={y} x2={bx} y2={by} stroke={accent} />
          <circle cx={x} cy={y} r={2} fill={accent} />
          <circle cx={bx} cy={by} r={11} fill={accent} />
          <text x={bx} y={by} textAnchor="middle" dominantBaseline="central"
            fill="var(--matrix-background)" fontSize="12">{index + 1}</text>
        </g>)}
      </svg>
      <ol>
        {features.map(({ name, text }) => <li key={name}><strong>{name}</strong><p>{text}</p></li>)}
      </ol>
    </div>
    <p>Drag either lens clockwise in 30-degree steps. Most spells with no displacement or travel start at a target you touch.</p>
  </section>;
}
