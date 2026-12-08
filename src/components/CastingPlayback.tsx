import { creationBatches, creationTotals } from "../engine/physicalCreation";
import { useEffect, useId, useState, type CSSProperties, type ReactNode } from "react";
import { castingTimeline, loadCastPresentation } from "../engine/castingTimeline";
import { castingCircleLayout } from "../engine/castingCircleLayout";
import { getGridSpacing } from "../engine/geometry";
import { DISPLACEMENT_FEET, fmt } from "../engine/elementalLaws";
import { hexPolygon, hexWidth } from "../engine/hexGrid";
import type { Inscription } from "../engine/inscription";
import { continuationPlan, continuedManifestations, type ManifestationResolution, type ResolvedManifestation } from "../engine/manifestationState";
import { completedApplications, secondsIn, temporalLensStops, temporalModeLabel } from "../engine/temporal";
import { thermalColor } from "../engine/thermalColor";
import ManifestationDetails from "./ManifestationDetails";
import ManifestationGeometry from "./ManifestationGeometry";
import LifePowerReadout from "./LifePowerReadout";
import SpellPreview from "./SpellPreview";

export type CastingScene = {
  drawing: Inscription;
  colors: Record<string, Record<number, string>>;
  great: string[];
  modifiers: { id: string; runeId: string; name: string; x: number; y: number; color: string }[];
  resolution: ManifestationResolution;
  finalPanel?: ReactNode;
  materialId?: string;
};

const keyOf = (state: ResolvedManifestation) => JSON.stringify(state.ids);

function CastFootprint({ state, previous, progress, color, compact }: {
  state: ResolvedManifestation; previous?: ResolvedManifestation; progress: number; color: string; compact: boolean;
}) {
  const origin = state.range / DISPLACEMENT_FEET;
  const range = origin + (state.kinetic?.travel ?? 0) / DISPLACEMENT_FEET;
  const priorRange = previous ? (previous.range + (previous.kinetic?.travel ?? 0)) / DISPLACEMENT_FEET : range;
  const travel = priorRange + (range - priorRange) * progress;
  const cells = state.coverage.cells;
  const priorCells = previous?.coverage.cells ?? [];
  const center = ({ q, r }: { q: number; r: number }) => [hexWidth * (q + r / 2), 1.5 * r];
  const boundary = state.boundary?.points ?? [];
  const locations = [...[...cells, ...priorCells].map(center), ...boundary];
  const xMin = Math.min(0, ...locations.map(([x]) => x + hexWidth * Math.min(priorRange, range))) - 2;
  const xMax = Math.max(range * hexWidth, ...locations.map(([x]) => x + hexWidth * Math.max(priorRange, range))) + 2;
  const y = Math.max(2, ...locations.map(([, y]) => Math.abs(y) + 2));
  const phase = (key: "ice" | "steam") => {
    const from = previous?.thermal?.water?.[key] ?? 0;
    const to = state.thermal?.water?.[key] ?? 0;
    return from + (to - from) * progress;
  };
  const ice = phase("ice"), steam = phase("steam");
  const phaseGradient = useId();
  const { element } = state.effect;
  const magnitude = Math.abs(state.quantity ?? state.intensity ?? state.energy);
  const size = .35 + Math.min(.65, Math.log1p(magnitude) / 8);
  const pulse = Math.sin(progress * Math.PI);
  const inward = (state.quantity ?? 0) < 0 || state.spread < 0;
  const motifScale = size * (1 + pulse * (inward ? -.25 : .25));
  const rise = element === "heat" ? pulse * ((state.intensity ?? 0) < 0 ? .3 : -.3) : 0;
  const cellKey = ({ q, r }: { q: number; r: number }) => `${q}:${r}`;
  const finalKeys = new Set(cells.map(cellKey));
  const oldKeys = new Set(priorCells.map(cellKey));
  if (element === "ward" && state.spread < 0) return null;
  return <div className="cast-footprint" data-element={element} data-material={state.material}
    data-motion={state.kinetic ? "directed" : (state.quantity ?? 0) < 0 || state.spread < 0 ? "inward" : "outward"}
    style={{ "--cast-color": color } as CSSProperties}>
    <ManifestationGeometry compact={compact}>
      <svg viewBox={`${xMin} ${-y} ${xMax - xMin} ${2 * y}`} role="img" aria-label="Resolved manifestation coverage">
        {element === "water" && state.thermal?.water && <defs>
          <linearGradient id={phaseGradient}>
            <stop offset={0} stopColor="var(--cast-ice)" />
            <stop offset={ice} stopColor="var(--cast-ice)" />
            <stop offset={ice} stopColor={color} />
            <stop offset={1 - steam} stopColor={color} />
            <stop offset={1 - steam} stopColor="var(--cast-steam)" />
            <stop offset={1} stopColor="var(--cast-steam)" />
          </linearGradient>
        </defs>}
        <circle r=".13" fill="var(--matrix-gold)" />
        {range > 0 && <path d={`M0 0H${hexWidth * range}`} stroke="var(--matrix-gold)" strokeWidth=".07" strokeDasharray=".34 .22" />}
        <g transform={`translate(${hexWidth * travel} 0)`}>
          {!boundary.length && [...cells, ...priorCells.filter(cell => !finalKeys.has(cellKey(cell)))].map((cell, index) => {
            const [x, y] = center(cell);
            const key = cellKey(cell);
            const opacity = !finalKeys.has(key) ? 1 - progress : oldKeys.has(key) ? 1
              : Math.max(0, Math.min(1, progress * 2 - index / Math.max(1, cells.length)));
            return <polygon key={key} points={hexPolygon} transform={`translate(${x} ${y})`} opacity={opacity}
              fill={element === "water" && state.thermal?.water ? `url(#${phaseGradient})` : color} fillOpacity=".34" stroke={color} strokeWidth=".055" />;
          })}
          <circle r=".12" fill={color} />
          {!state.boundary?.channel && state.interpretationStatus === "resolved" && <g className="cast-element-motif" fill="none" stroke={color}
            strokeWidth=".10" transform={`translate(0 ${rise}) scale(${motifScale})`} opacity={previous ? 1 : progress}>
            {element === "force" || state.kinetic ? <path d="M-1 0H1M.5 -.4L1 0 .5 .4" /> :
              element === "air" || element === "heat" ? <path d="M-1 .3Q-.5 -.4 0 .25T1 .15 M-.8 -.15Q-.4 -.75 .15 -.17T.9 -.34" /> :
              element === "matter" ? <path d="M-1 .2L-.5 -.5 0 .12 .5 -.45 1 .2ZM-.65 .42H.7" /> :
              element === "water" ? <path d="M-1 .15Q-.5 .55 0 .15T1 .15M-.75 .4Q0 .8 .75 .4" /> :
              <circle r={element === "ward" ? 1.1 : .7} />}
          </g>}
          {boundary.length > 1 && <polyline points={boundary.map(point => point.join(",")).join(" ")}
            stroke={color} strokeWidth=".13" fill="none" opacity={progress} />}
        </g>
      </svg>
    </ManifestationGeometry>
    {element === "water" && state.thermal?.water && <div className="water-phase-bar" aria-hidden="true">
      <span data-phase="Ice" style={{ width: `${ice * 100}%` }} />
      <span data-phase="Liquid" style={{ width: `${(1 - ice - steam) * 100}%` }} />
      <span data-phase="Steam" style={{ width: `${steam * 100}%` }} />
    </div>}
  </div>;
}

function SustainedPreview({ scene, colorOf }: {
  scene: CastingScene; colorOf: (state: ResolvedManifestation) => string;
}) {
  const mode = scene.drawing.temporalMode ?? "persistence";
  const continuous = mode === "continuation";
  const label = `${temporalModeLabel(mode)} casting preview`;
  const plan = continuationPlan(scene.resolution, mode);
  const batches = continuous ? creationBatches(scene.resolution.remaining) : [];
  const duration = temporalLensStops[scene.drawing.time]?.[1];
  const seconds = duration ? secondsIn(duration) : 0;
  const maximum = completedApplications(seconds, plan.periodSeconds);
  const [elapsed, setElapsed] = useState(0);
  const [playing, setPlaying] = useState(false);
  const count = completedApplications(elapsed, plan.periodSeconds);
  useEffect(() => {
    if (!playing) return;
    let id = 0;
    const start = performance.now();
    const frame = (now: number) => {
      const progress = Math.min(1, (now - start) / 2800);
      setElapsed(seconds * progress);
      if (progress < 1) id = requestAnimationFrame(frame);
      else setPlaying(false);
    };
    id = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(id);
  }, [playing, seconds]);
  if (!plan.applications.length && !batches.length) return null;
  const affected = continuedManifestations(scene.resolution.remaining, plan, count, mode)
    .filter(state => plan.applications.some(application => state.ids.includes(application.target)));
  return <section aria-label={label} className="continuation-preview">
    <h4>{label}</h4>
    <div className="cast-controls">
      <button type="button" onClick={() => {
        if (playing) { setPlaying(false); return; }
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setElapsed(seconds);
        else { setElapsed(0); setPlaying(true); }
      }}>{playing ? "Pause" : "Play"}</button>
      <label>Elapsed time <input type="range" min={0} max={seconds}
        step={Math.min(plan.periodSeconds, 1)} value={elapsed} onChange={event => {
          setPlaying(false);
          setElapsed(event.target.valueAsNumber);
        }} /></label>
    </div>
    <p data-continuation-progress>{fmt(elapsed)} s{plan.applications.length > 0 && ` · ${count} of ${maximum} completed applications`}</p>
    {creationTotals(batches, true, elapsed).map(batch => <p key={batch.ids.join(":")}>
      {batch.repetitions} completed rounds · {fmt(Math.abs(batch.total))} {batch.unit} of {batch.material} {batch.perRound < 0 ? "removed" : "created"}
    </p>)}
    <div className="cast-states" data-compact={affected.length > 1}>{affected.map(state =>
      <section key={keyOf(state)}>
        <h4>{state.thermal?.label ?? state.material ?? state.effect.nature}</h4>
        <CastFootprint state={state} progress={1} color={colorOf(state)} compact={affected.length > 1} />
        {!!state.kinetic?.travel && <p>{fmt(state.kinetic.travel)} ft {continuous ? "per application" : "traveled"}</p>}
        {state.kinetic?.airflow && <p>Airflow travel has no established calculation.</p>}
        {state.kinetic?.massUnknown && <p>Travel depends on target mass.</p>}
        {state.thermal && <p>Specific thermal influence {fmt(state.thermal.q)}</p>}
      </section>)}</div>
  </section>;
}

export default function CastingPlayback({ scene, onClose, finalPanel }: {
  scene: CastingScene; onClose?: () => void; finalPanel?: ReactNode;
}) {
  const [mode] = useState(loadCastPresentation);
  const [beats] = useState(() => castingTimeline(scene.resolution));
  const tempo = mode === "Analytical" ? 1.65 : 1;
  const starts = beats.map((_, index) => beats.slice(0, index).reduce((sum, beat) => sum + beat.duration * tempo, 0));
  const end = starts.at(-1) ?? 0;
  const [time, setTime] = useState(mode === "Instant" ? end : 0);
  const [playing, setPlaying] = useState(mode !== "Instant");
  const [speed, setSpeed] = useState(1);
  const finished = time >= end;
  useEffect(() => {
    if (!playing || finished) return;
    let id = 0;
    let previous: number | undefined;
    const frame = (now: number) => {
      const elapsed = previous === undefined ? 0 : Math.min(100, now - previous);
      previous = now;
      setTime(value => Math.min(end, value + elapsed * speed));
      id = requestAnimationFrame(frame);
    };
    id = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(id);
  }, [end, finished, playing, speed]);
  const index = starts.findLastIndex(start => start <= time);
  const beat = beats[index];
  const progress = finished ? 1 : (time - starts[index]) / (beat.duration * tempo);
  const { positioned, radius, route } = castingCircleLayout(scene.drawing.parts);
  const byId = new Map(positioned.map(part => [part.id, part]));
  function seek(next: number) { setPlaying(false); setTime(next); }
  const showing = index < 2 ? [] : beat.after;
  const colorOf = (state: ResolvedManifestation) => state.effect.element === "heat"
    ? thermalColor(state.intensity ?? 0) : Object.values(scene.colors[state.ids[0]] ?? {})[0] ?? "var(--matrix-gold)";
  return <section className="cast-playback" data-mode={mode} aria-label="Casting sequence">
    <header className="cast-playback-header"><div className="section-heading"><h3 aria-live="polite">{beat.title}</h3>
      {onClose && <button type="button" onClick={onClose}>Close result</button>}
    </div>
    {mode !== "Instant" && <div className="cast-controls">
      <button type="button" onClick={() => { if (finished) setTime(0); setPlaying(!playing || finished); }}>{playing && !finished ? "Pause" : "Play"}</button>
      <button type="button" onClick={() => { setTime(0); setPlaying(true); }}>Replay</button>
      <button type="button" onClick={() => seek(starts[Math.max(0, index - 1)])} disabled={!index}>Previous stage</button>
      <button type="button" onClick={() => seek(starts[Math.min(beats.length - 1, index + 1)])} disabled={finished}>Next stage</button>
      <button type="button" onClick={() => seek(end)} disabled={finished}>Skip to final</button>
      <label>Speed <select value={speed} onChange={event => setSpeed(Number(event.target.value))}>
        {[.5, 1, 1.5, 2].map(value => <option key={value} value={value}>{value}×</option>)}
      </select></label>
      <label className="cast-scrubber">Step {index + 1} of {beats.length} <input type="range" min={0} max={end} step="any" value={time}
        aria-valuetext={beat.title} onChange={event => seek(event.target.valueAsNumber)} /></label>
    </div>}
    {scene.drawing.time > 0 && <small>{temporalModeLabel(scene.drawing.temporalMode)}</small>}
    </header>
    {!finished && <div className="cast-circle" style={{ opacity: index === 0 ? .48 + progress * .52 : 1 }}>
      <SpellPreview drawing={scene.drawing} colors={scene.colors} great={scene.great} />
      <svg viewBox="0 0 440 440" aria-hidden="true">
        {index === 1 && scene.modifiers.map((modifier, i) => {
          const part = byId.get(modifier.id);
          if (!part) return null;
          const scale = getGridSpacing(part.sigil.diameter) * radius / 178;
          const inward = /amplify|condense/i.test(modifier.name);
          const position = inward ? 1 - progress : progress;
          const alpha = /attenuate/i.test(modifier.name) ? 1 - progress * .8 : .3 + progress * .7;
          return <circle key={`${modifier.runeId}:${i}`} cx={part.x + modifier.x * scale * position} cy={part.y - modifier.y * scale * position}
            r={/condense/i.test(modifier.name) ? 5 - 3 * progress : 2 + 3 * progress} fill={modifier.color} opacity={alpha} />;
        })}
        {beat.events.filter(event => event.status === "resolved").map((event, i) => {
          const a = byId.get(event.source.ids[0]), b = byId.get(event.before.ids[0]);
          if (!a || !b) return null;
          const color = colorOf(event.source);
          const t = event.kind === "synthesis" ? progress / 2 : progress;
          const connection = scene.drawing.links.find(link => link.kind === event.kind && (link.stage ?? 1) === event.stage &&
            event.source.ids.includes(link.a.id) && event.before.ids.includes(link.b.id));
          const path = connection ? route({ id: connection.a.id, target: connection.b.id }, { id: connection.b.id, target: connection.a.id }) : undefined;
          const pointAt = (fraction: number) => path?.point(fraction) ?? {
            x: a.x + (b.x - a.x) * fraction, y: a.y + (b.y - a.y) * fraction,
          };
          const pulse = pointAt(t), oppositePulse = pointAt(1 - t);
          const opposing = event.kind === "synthesis" && (event.source.intensity ?? 0) * (event.before.intensity ?? 0) < 0;
          return <g key={i} opacity={opposing ? 1 - progress * .7 : 1}>
            {path ? <path d={path.path} fill="none" stroke={color} strokeWidth="2" /> :
              <path d={`M${a.x} ${a.y}L${b.x} ${b.y}`} stroke={color} strokeWidth="2" />}
            {event.kind === "application" && path && <path d={path.arrowPath} stroke={color} strokeWidth="1.8" fill="none" />}
            <circle cx={pulse.x} cy={pulse.y} r="4" fill={color} />
            {event.kind === "synthesis" && <circle cx={oppositePulse.x} cy={oppositePulse.y} r="4" fill={colorOf(event.before)} />}
          </g>;
        })}
      </svg>
    </div>}
    {index === 0 && <p>The recognized runes awaken in the casting circle.</p>}
    {index === 1 && <p>{scene.modifiers.length ? "Recognized modifiers shape the elemental runes." : "The runes use their unmodified baselines."}</p>}
    {index === 2 && <p>Independent elemental manifestations take shape.</p>}
    {!!beat.events.length && <ul>{beat.events.map((event, i) => <li key={i}>{event.label}
      {event.status === "undefined" && " · Open to GM interpretation"}</li>)}</ul>}
    {finished && (finalPanel ?? scene.finalPanel) ? finalPanel ?? scene.finalPanel : <>
      <div className="cast-states" data-compact={!finished}>{showing.map(state => {
        const event = beat.events.find(event => event.after === state);
        return <section key={keyOf(state)}>
          <h4>{state.thermal?.label ?? state.material ?? state.effect.nature}</h4>
          <CastFootprint state={state} previous={event?.before ?? (beat.before.includes(state) ? state : undefined)}
            compact={!finished || showing.length > 1} progress={mode === "Instant" ? 1 : progress} color={colorOf(state)} />
          {finished && state.effect.element === "vitality" && <dl className="manifestation-summary manifestation-summary-compact">
            <LifePowerReadout state={state} time={scene.drawing.time} mode={scene.drawing.temporalMode} />
          </dl>}
        </section>;
      })}</div>
      {finished && <ManifestationDetails resolutions={[scene.resolution]} />}
    </>}
    {finished && scene.drawing.time > 0 && <SustainedPreview scene={scene} colorOf={colorOf} />}
  </section>;
}
