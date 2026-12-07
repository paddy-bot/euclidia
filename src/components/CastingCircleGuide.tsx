import { useId } from "react";
import { castingCircleLayout } from "../engine/castingCircleLayout";
import { SPELL_TEMPORAL_RADIUS } from "../engine/geometry";
import { spellRingInk } from "../engine/ink";
import { getGlowColor, loadRunes } from "../engine/runes";
import CastingOrnaments from "./CastingOrnaments";
import Lens from "./Lens";

const accent = "var(--matrix-accent)";
const borderInk = spellRingInk(0, 0);
const features = [
  { name: "Spell border", text: `Encloses the inscription. The border costs ${borderInk} ink.`,
    anchor: [25, 220], badge: [14, 255] },
  { name: "Temporal lens", text: `Sets duration. Each 30-degree step costs ${spellRingInk(0, 1) - borderInk} ink. An empty lens is instantaneous. A full turn lasts 24 hours.`,
    anchor: [371, 113], badge: [414, 97] },
  { name: "Aperture lens", text: `Sets the shape and spread. Each 30-degree step costs ${spellRingInk(30, 0) - borderInk} ink.`,
    anchor: [376, 262], badge: [412, 285] },
  { name: "Sigils", text: "The center holds the elemental rune. The space around it holds modifiers.",
    anchor: [145, 288], badge: [145, 323] },
  { name: "Connections", text: "The arrow points from the acting sigil to its target. The number of arrowheads gives the stage. An unmarked connection resolves with stage 1.",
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
      <svg viewBox="-6 0 452 440" role="img" aria-label="Radial casting circle with two sigils and five numbered callouts">
        <defs>
          <marker id={marker} markerWidth="7" markerHeight="7" refX="4" refY="3" orient="auto">
            <path d="M0 0L4 3L0 6" fill="none" stroke={accent} strokeWidth="1" />
          </marker>
        </defs>
        <circle cx={220} cy={220} r={195} fill="none" stroke={accent} />
        <CastingOrnaments family="radial" />
        <Lens radius={SPELL_TEMPORAL_RADIUS} value={270} label="Temporal lens" thick color={accent} />
        <Lens radius={162} value={120} label="Aperture lens" color={accent} />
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
