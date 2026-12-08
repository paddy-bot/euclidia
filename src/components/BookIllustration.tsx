import { creationBatches, creationTotals } from "../engine/physicalCreation";
import { fmtInk, sigilInk, temporalInkCost } from "../engine/ink";
import { canonicalElement, forceLiftingCapacity, matterMass, thermalEffect } from "../engine/elementalLaws";
import { generateMatrixPoints, getGridSpacing, MATRIX_CENTER } from "../engine/geometry";
import { getGlowColor, type Rune, type Stroke } from "../engine/runes";
import { pastePolarShape } from "../engine/polarMove";
import { recognizeRunes } from "../engine/recognition";
import { sigilEquilibriumAnalysis } from "../engine/equilibrium";
import { modifierSaturation } from "../engine/saturation";
import { effectCoverage } from "../engine/spellGeometry";
import { temporalLensStops } from "../engine/temporal";
import type { Inscription } from "../engine/inscription";
import CastingMatrix from "./CastingMatrix";
import SigilFootprintPreview from "./SigilFootprintPreview";
import SpellPreview from "./SpellPreview";
import MathEquation from "./MathEquation";
import { continuationPlan, continuedManifestations, resolveManifestationStates } from "../engine/manifestationState";
import { evaluateRune } from "../engine/evaluation";
import { materialImpact } from "../engine/combat";
import { runeCalculations, scaleModifierCounts } from "../engine/calculationBreakdown";
import { advanceConnection, drawConnection } from "../engine/inscription";
import { completedApplications, continuedTravel, SECONDS_PER_ROUND } from "../engine/temporal";
import { useContext, useEffect, useState } from "react";
import { bookIllustrationTitles, type BookIllustrationId } from "../engine/spellbookContent";
import { balanceValue, forceMovement, waterPhases } from "../engine/materialAlchemy";
import { hexPolygon, hexWidth } from "../engine/hexGrid";
import { fmt } from "../engine/elementalLaws";
import { applySpatialAlteration, experiencedTime, spatialSchedule } from "../engine/spatialInfluence";
import type { TemporalMode } from "../engine/temporal";
import { FigureBalance, FigureInkBalance } from "./FigureBalance";

type FigureRunes = readonly Rune[];
const emptyRunes: FigureRunes = [];
const grid = generateMatrixPoints(5);

function figureSigil(name: string, counts: ReadonlyMap<string, number>, runes: FigureRunes, opposing = false) {
  const base = runes.find(rune => rune.category === "Element" && canonicalElement(rune) === canonicalElement({ name }) && rune.tier !== "Great");
  let strokes: Stroke[] = base ? [...base.strokes] : [];
  const colors: Record<number, string> = Object.fromEntries(strokes.map((_, index) => [index, getGlowColor(base!)]));
  let missing = !base;
  for (const [name, count] of counts) {
    const modifier = runes.find(rune => rune.category === "Modifier" && rune.name.toLowerCase() === name);
    const point = modifier?.strokes[0]?.[0];
    const anchor = point && grid.find(vertex => Math.hypot(vertex.x - point.x, vertex.y - point.y) < 1e-5);
    if (!modifier || !anchor) { missing = true; continue; }
    for (let copy = 0; copy < Math.min(count, 9); copy++) {
      const vertices = opposing && copy === 1 ? [...grid].sort((a, b) =>
        Math.hypot(a.x + anchor.x, a.y + anchor.y) - Math.hypot(b.x + anchor.x, b.y + anchor.y)) : grid;
      let next: Stroke[] | null = null;
      for (const destination of vertices) {
        next = pastePolarShape(strokes, modifier.strokes, grid, anchor, destination);
        if (next) break;
      }
      if (!next) { missing = true; break; }
      for (let index = strokes.length; index < next.length; index++) colors[index] = getGlowColor(modifier);
      strokes = next;
    }
  }
  return { diameter: 5, strokes, colors, missing };
}

function SigilFigure({ name, sigil, counts }: {
  name: string; sigil: ReturnType<typeof figureSigil>; counts: ReadonlyMap<string, number>;
}) {
  const spacing = getGridSpacing(sigil.diameter);
  return <div className="book-sigil-figure">
    <CastingMatrix diameter={sigil.diameter}>
      {sigil.strokes.map((stroke, index) => <polyline key={index} fill="none" stroke={sigil.colors[index]} strokeWidth={4}
        points={stroke.map(({ x, y }) => `${MATRIX_CENTER + x * spacing},${MATRIX_CENTER - y * spacing}`).join(" ")} />)}
    </CastingMatrix>
    <small>{name}{[...counts].map(([label, count]) => ` · ${count} ${label}`).join("")}</small>
    {sigil.missing && <small>Some registered geometry is unavailable or does not fit.</small>}
  </div>;
}

function HexFigure({ cells, color = "currentColor" }: { cells: {q: number; r: number}[]; color?: string }) {
  if (!cells.length) return <svg viewBox="-2 -2 4 4" role="img" aria-label="Point or touch effect">
    <circle r=".35" fill={color} />
  </svg>;
  const positions = cells.map(({q, r}) => ({ x: hexWidth * (q + r / 2), y: 1.5 * r }));
  const minX = Math.min(...positions.map(point => point.x)) - 1;
  const width = Math.max(...positions.map(point => point.x)) - minX + 1;
  const height = Math.max(...positions.map(point => Math.abs(point.y))) + 1.5;
  return <svg viewBox={`${minX} ${-height} ${width} ${2 * height}`} role="img" aria-label={`${cells.length} affected hexes`}>
    {positions.map(({x, y}) => <polygon key={`${x}:${y}`} transform={`translate(${x} ${y})`} points={hexPolygon}
      fill={color} fillOpacity=".18" stroke={color} strokeWidth=".07" />)}
  </svg>;
}

function FigureCircle({ names, runes, modifiers = [], kind = "application", stage = 1, angle = 0, time = 0,
  apertureConservation = "area", temporalMode = "persistence" }: {
  names: string[]; runes: FigureRunes; modifiers?: ReadonlyMap<string, number>[]; kind?: "synthesis" | "application";
  stage?: number; angle?: number; time?: number; apertureConservation?: "area" | "radius"; temporalMode?: "persistence" | "continuation";
}) {
  const sigils = names.map((name, index) => figureSigil(name, modifiers[index] ?? new Map(), runes));
  const drawing: Inscription = {
    parts: sigils.map((sigil, index) => ({ id: String(index), sigil })),
    links: names.length > 1 ? [{ a: { id: "0" }, b: { id: "1" }, kind, stage }] : [],
    angle, time, family: "radial", apertureConservation, temporalMode,
  };
  return <div className="book-circle-figure">
    <SpellPreview drawing={drawing} prepared colors={Object.fromEntries(sigils.map((sigil, index) => [index, sigil.colors]))} />
    <small>{names.join(kind === "synthesis" ? " + " : " → ")}</small>
  </div>;
}

function ApertureFigure({ runes }: { runes: FigureRunes }) {
  const balance = useContext(FigureBalance);
  const [element, setElement] = useState("Water");
  const [angle, setAngle] = useState(60);
  const [conserveRadius, setConserveRadius] = useState(false);
  const mode = conserveRadius ? "radius" : "area";
  const counts = scaleModifierCounts(3, element === "Ward" ? 0 : 2);
  const result = evaluateRune({ name: element }, counts, "", 1, balance);
  const { state } = runeCalculations(result, angle, mode);
  if (!state) return null;
  return <>
    <div className="book-figure-controls"><label>Element <select value={element} onChange={event => setElement(event.target.value)}>
      {["Water", "Air", "Light", "Ward"].map(value => <option key={value}>{value}</option>)}
    </select></label><label>Aperture <select value={angle} onChange={event => setAngle(Number(event.target.value))}>
      {Array.from({ length: 13 }, (_, index) => index * 30).map(value => <option key={value} value={value}>{value}°</option>)}
    </select></label>
    <label><input type="checkbox" checked={conserveRadius} onChange={event => setConserveRadius(event.target.checked)} /> Focusing</label></div>
    <div className="book-figure-pair"><FigureCircle names={[element]} runes={runes}
      modifiers={[counts]} angle={angle} apertureConservation={mode} />
      <SigilFootprintPreview effect={state.input} color="var(--matrix-accent)" range={0} aperture={angle} mode={mode} /></div>
    <output>{state.boundary?.channel
      ? `${fmt(state.boundary.channel.lengthFeet)} ft long × ${fmt(state.boundary.channel.heightFeet)} ft high · ${fmt(state.boundary.channel.areaSquareFeet)} ft² surface area · ${fmt(state.defensivePower ?? 0)} defensive Power`
      : state.boundary
      ? `${state.boundary.length} protected segments · ${fmt(state.defensivePower ?? 0)} defensive Power`
      : `${state.coverage.cells.length} affected hexes · ${fmt(state.coverage.concentration)}× concentration`}</output>
  </>;
}

function MatterSpecimen({ runes }: { runes: FigureRunes }) {
  const balance = useContext(FigureBalance);
  const [amplify, setAmplify] = useState(3);
  const [spread, setSpread] = useState(-3);
  const [split, setSplit] = useState(false);
  const matterCounts = scaleModifierCounts(amplify, spread);
  const forceCounts = scaleModifierCounts(3, -3);
  const matter = { ...evaluateRune({ name: "Matter" }, matterCounts, "", 1, balance), warnings: [] };
  const force = { ...evaluateRune({ name: "Force" }, forceCounts, "", 1, balance), warnings: [] };
  const ids = split ? ["force", "matter", "second"] : ["force", "matter"];
  const resolution = resolveManifestationStates({
    ids, effects: split ? [force, matter, matter] : [force, matter], family: "radial", projection: 0, angle: 0,
    links: ids.slice(1).map((id, index) => ({ a: { id: "force" }, b: { id }, kind: "application", stage: index + 1 })),
  });
  const allocated = resolution.applications.find(event => event.allocation.target === "matter")?.allocation.power ?? 0;
  const bodyMass = matterMass(matter);
  const impact = materialImpact(allocated);
  return <>
    <div className="book-figure-controls">
      <label>Amplify <input type="range" min={1} max={6} value={amplify}
        onChange={event => setAmplify(event.target.valueAsNumber)} /> {amplify}</label>
      <label>Spread <input type="range" min={-6} max={6} value={spread}
        onChange={event => setSpread(event.target.valueAsNumber)} /> {spread}</label>
      <label><input type="checkbox" checked={split} onChange={event => setSplit(event.target.checked)} /> Share Force with a second recipient</label>
    </div>
    <div className="book-figure-pair">
      <SigilFigure name="Matter" sigil={figureSigil("Matter", matterCounts, runes)} counts={matterCounts} />
      <HexFigure cells={effectCoverage(matter, 0).cells} color="#755238" />
    </div>
    <output>{matter.material} · {fmt(bodyMass)} lb · {effectCoverage(matter, 0).cells.length} hexes</output>
    <output>{fmt(allocated)} allocated Force Power · {fmt(impact)} offensive Power per recipient</output>
  </>;
}

function ForceFigure({ runes }: { runes: FigureRunes }) {
  const [example, setExample] = useState("travel");
  return <>
    <label>Study <select value={example} onChange={event => setExample(event.target.value)}>
      <option value="travel">Travel and mass</option>
      <option value="matter">Matter footprint and impact</option>
    </select></label>
    {example === "travel" ? <ForceTravelFigure runes={runes} /> : <MatterSpecimen runes={runes} />}
  </>;
}

function ForceTravelFigure({ runes }: { runes: FigureRunes }) {
  const balance = useContext(FigureBalance);
  const forceExamples = [[0, 0], [1, 0], [3, 0], [3, -2], [3, -3], [3, -4], [6, -3], [6, -4], [6, -5]];
  const [example, setExample] = useState(4);
  const modifiers = forceExamples.map(([net, spread]) => scaleModifierCounts(net, spread));
  const intensities = modifiers.map(counts => evaluateRune({ name: "Force" }, counts, "", 1, balance).intensity);
  const intensity = intensities[example];
  const [mass, setMass] = useState(3);
  const [duration, setDuration] = useState(0);
  const motion = forceMovement(intensity, "material", mass, balance);
  const period = Math.max(1, balanceValue("temporal.applicationSeconds", balance));
  const applications = duration === 0 ? 1 : completedApplications(duration * SECONDS_PER_ROUND, period);
  const travel = continuedTravel(motion.travel ?? 0, applications);
  const span = Math.max(1, forceMovement(30, "material", 1, balance).travel ?? 0) * Math.max(1, applications);
  return <>
    <label>Force intensity <select value={example} onChange={event => setExample(Number(event.target.value))}>
      {intensities.map((value, index) => <option key={index} value={index}>{fmt(value)}</option>)}
    </select></label>
    <label>Mass (lb) <input type="range" min={1} max={30} value={mass}
      onChange={event => setMass(event.target.valueAsNumber)} /> {mass}</label>
    <label>Duration (rounds) <input type="range" min={0} max={5} value={duration}
      onChange={event => setDuration(event.target.valueAsNumber)} /> {duration}</label>
    <div className="book-figure-pair"><FigureCircle names={["Force", "Matter"]} runes={runes} modifiers={[modifiers[example]]} />
    <svg viewBox="0 0 100 12" role="img" aria-label={`Travel ${fmt(travel)} feet`}>
      <path d={`M3 4H${3 + 94 * travel / span}`} stroke="currentColor" strokeDasharray="2 2" />
      <circle cx="3" cy="4" r="2" fill="currentColor" />
      <circle cx={3 + 94 * travel / span} cy="4" r="2" fill="currentColor" />
    </svg></div>
    <MathEquation latex={String.raw`d=${fmt(motion.coefficient)}\times(${intensity}/${mass})\times${applications}=${fmt(travel)}\,\mathrm{ft}`} />
    <p>{fmt(motion.specificForce ?? 0)} specific Force · <output>{fmt(travel)} ft travel</output> · {applications} completed {applications === 1 ? "application" : "applications"}</p>
  </>;
}

function WaterFigure() {
  const balance = useContext(FigureBalance);
  const [progress, setProgress] = useState(0);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing) return;
    let frame: number;
    const started = performance.now();
    const tick = (now: number) => {
      const fraction = Math.min(1, (now - started) / 2400);
      setProgress(fraction);
      if (fraction < 1) frame = requestAnimationFrame(tick);
      else setPlaying(false);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing]);
  const q = -1 + progress * 7;
  const phases = waterPhases(q, balance);
  return <>
    <button type="button" disabled={playing} onClick={() => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setProgress(1);
      else { setProgress(0); setPlaying(true); }
    }}>Play phase change</button>
    <label>Thermal influence <input type="range" min={0} max={1} step=".01" value={progress}
      onChange={event => { setPlaying(false); setProgress(event.target.valueAsNumber); }} /> {fmt(q)}</label>
    <div className="water-phase-bar" aria-hidden="true">
      {([["Ice", phases.ice], ["Liquid", phases.liquid], ["Steam", phases.steam]] as const).map(([label, fraction]) =>
        <span key={label} data-phase={label} style={{ flexGrow: fraction }} />)}
    </div>
    <p>{fmt(phases.ice * 100)}% ice · {fmt(phases.liquid * 100)}% liquid · {fmt(phases.steam * 100)}% steam</p>
  </>;
}

function RunicFigure({ water = false, runes }: { water?: boolean; runes: FigureRunes }) {
  const balance = useContext(FigureBalance);
  const [net, setNet] = useState(3);
  const [spread, setSpread] = useState(water ? 0 : -3);
  const name = water ? "Water" : "Entropy";
  const counts = scaleModifierCounts(net, spread);
  const result = evaluateRune({ name }, counts, "", 1, balance);
  const coverage = effectCoverage({ ...result, warnings: [] }, 0);
  const sigil = figureSigil(name, counts, runes);
  return <>
    <div className="book-figure-controls">
      <label>Net Amplify <input type="range" min={-6} max={6} value={net}
        onChange={event => setNet(event.target.valueAsNumber)} /> {net}</label>
      <label>Spread <input type="range" min={-6} max={6} value={spread}
        onChange={event => setSpread(event.target.valueAsNumber)} /> {spread}</label>
    </div>
    <div className="book-figure-pair">
      <SigilFigure name={name} sigil={sigil} counts={counts} />
      <HexFigure cells={coverage.cells} color={water ? "#245d90" : result.intensity < 0 ? "#38678e" : "#aa4227"} />
    </div>
    <MathEquation latex={water && !result.unmodifiedFundamental
      ? String.raw`\mu=${fmt(result.outputConstant)}\times(${net})=${fmt(result.energy)}\,\mathrm{gal}`
      : water ? String.raw`\mu=1\,\mathrm{gal}` : String.raw`\iota=${fmt(result.sigilEnergy)}${spread < 0 ? String.raw`\times${-spread}` : spread > 0 ? String.raw`\div${spread}` : ""}=${fmt(result.intensity)}`} />
    <output>{water
      ? `${result.energy < 0 ? "Remove up to" : "Create"} ${fmt(Math.abs(result.energy))} gal · ${coverage.cells.length ? `${coverage.cells.length} affected hexes` : "point or touch"}`
      : `Energy ${fmt(result.sigilEnergy)} · Spread ${fmt(result.spread)} · ${thermalEffect(result.intensity).nature}`}</output>
  </>;
}

const illustrationSource = { id: "source", target: "target" };
const illustrationTarget = { id: "target", target: "source" };
function ConnectionFigure({ runes }: { runes: FigureRunes }) {
  const [connection, setConnection] = useState(() => drawConnection([], illustrationSource, illustrationTarget)[0]);
  return <>
    <FigureCircle names={["Entropy", "Water"]} runes={runes} kind={connection.kind} stage={connection.stage} />
    <button type="button" onClick={() => setConnection(value => advanceConnection(value, 7))}>Advance connection</button>
    <output>{connection.kind === "synthesis" ? "Synthesis" : `Stage ${connection.stage} Application`}</output>
  </>;
}

function ContinuedThermalFigure({ runes }: { runes: FigureRunes }) {
  const balance = useContext(FigureBalance);
  const [net, setNet] = useState(3);
  const [completed, setCompleted] = useState(2);
  const effects = ["Entropy", "Water"].map((name, index) =>
    ({ ...evaluateRune({ name }, scaleModifierCounts(index === 0 ? net : 1, 0), "", 1, balance), warnings: [] }));
  const resolution = resolveManifestationStates({
    ids: ["heat", "water"], effects, family: "radial", angle: 0, projection: 0,
    links: [{ a: { id: "heat" }, b: { id: "water" }, kind: "application", stage: 1 }],
  });
  const water = continuedManifestations(resolution.remaining, continuationPlan(resolution), completed)
    .find(state => state.effect.element === "water");
  return <>
    <label>Net Entropy Amplify <input type="range" min={-6} max={6} value={net}
      onChange={event => setNet(event.target.valueAsNumber)} /> {net}</label>
    <label>Completed applications <input type="range" min={0} max={8} value={completed}
      onChange={event => setCompleted(event.target.valueAsNumber)} /> {completed}</label>
    <FigureCircle names={["Entropy", "Water"]} runes={runes} modifiers={[scaleModifierCounts(net, 0), scaleModifierCounts(1, 0)]} />
    {water?.thermal?.water && <div className="water-phase-bar" aria-label="Water phases">
      {([["Ice", water.thermal.water.ice], ["Liquid", water.thermal.water.liquid], ["Steam", water.thermal.water.steam]] as const)
        .map(([label, fraction]) => <span key={label} data-phase={label} style={{ flexGrow: fraction }} />)}
    </div>}
    {water && <output>{water.thermal?.label ?? "Ambient-temperature water"} · {fmt(water.quantity ?? 0)} gal · {fmt(water.mass ?? 0)} lb{water.thermal?.water && ` · ${fmt(water.thermal.water.ice * 100)}% ice · ${fmt(water.thermal.water.liquid * 100)}% liquid · ${fmt(water.thermal.water.steam * 100)}% steam`}</output>}
  </>;
}

function SynthesisFigure({ runes }: { runes: FigureRunes }) {
  const balance = useContext(FigureBalance);
  const [other, setOther] = useState(-3);
  const counts = [scaleModifierCounts(3, -3), scaleModifierCounts(other, -3)];
  const effects = counts.map(count => ({ ...evaluateRune({ name: "Entropy" }, count, "", 1, balance), warnings: [] }));
  const result = resolveManifestationStates({ ids: ["0", "1"], effects, family: "radial", projection: 0, angle: 0,
    links: [{ a: { id: "0" }, b: { id: "1" }, kind: "synthesis", stage: 1 }] }).remaining[0];
  return <>
    <label>Second Entropy sigil · Net Amplify <input type="range" min={-6} max={6} value={other}
      onChange={event => setOther(event.target.valueAsNumber)} /> {other}</label>
    <FigureCircle names={["Entropy", "Entropy"]} runes={runes} modifiers={counts} kind="synthesis" />
    <output>{fmt(effects[0].intensity)} + ({fmt(effects[1].intensity)}) = {fmt(result.intensity ?? 0)} intensity</output>
  </>;
}

function DurationFigure({ runes }: { runes: FigureRunes }) {
  const balance = useContext(FigureBalance);
  const [behavior, setBehavior] = useState("continuation");
  const [time, setTime] = useState(3);
  const [round, setRound] = useState(1);
  const counts = [scaleModifierCounts(3, 0), scaleModifierCounts(3, -3)];
  const effects = ["Force", "Entropy"].map((name, index) =>
    ({ ...evaluateRune({ name }, counts[index], "", 1, balance), warnings: [] }));
  const resolution = resolveManifestationStates({ ids: ["0", "1"], effects, family: "radial", projection: 0, angle: 0,
    links: [{ a: { id: "0" }, b: { id: "1" }, kind: "application", stage: 1 }] });
  const continued = behavior === "continuation";
  const plan = continuationPlan(resolution, continued ? "continuation" : "persistence");
  const instantaneous = behavior === "instantaneous";
  const rounds = temporalLensStops[time][1].amount;
  const elapsed = Math.min(round, rounds);
  const count = instantaneous ? 1 : completedApplications(elapsed * SECONDS_PER_ROUND, plan.periodSeconds);
  const state = (instantaneous ? resolution.remaining : continuedManifestations(resolution.remaining, plan, count, continued ? "continuation" : "persistence"))
    .find(state => state.effect.element === "heat");
  const travel = state?.kinetic?.travel ?? 0;
  const maximum = Math.max(1, continuedTravel(resolution.remaining.find(state => state.effect.element === "heat")?.kinetic?.travel ?? 0,
    Math.max(1, completedApplications(rounds * SECONDS_PER_ROUND, plan.periodSeconds))));
  return <>
    <div className="book-figure-controls">
      <label>Temporal inscription <select value={behavior} onChange={event => setBehavior(event.target.value)}>
        <option value="instantaneous">Instantaneous</option><option value="persistence">Persistent</option><option value="continuation">Continuous</option>
      </select></label>
      {!instantaneous && <label>Duration <select value={time} onChange={event => setTime(Number(event.target.value))}>
        {[1, 2, 3, 4].map(index => <option key={index} value={index}>{temporalLensStops[index][0]}</option>)}
      </select></label>}
    </div>
    <div className="book-figure-pair">
      <FigureCircle names={["Force", "Entropy"]} runes={runes} modifiers={counts}
        time={instantaneous ? 0 : time} temporalMode={continued ? "continuation" : "persistence"} />
      <svg className="book-travel" viewBox="0 0 100 20" role="img" aria-label={`Entropy travels ${fmt(travel)} feet`}>
        <path d="M5 10H95" stroke="currentColor" strokeDasharray="2 3" />
        <circle cx="5" cy="10" r="2" fill="currentColor" />
        <circle className="book-travel-marker" cx={5 + 90 * travel / maximum} cy="10" r="3.5" fill="#aa4227" />
      </svg>
    </div>
    {!instantaneous && <label>Elapsed rounds <input type="range" min={0} max={rounds} value={elapsed}
      onChange={event => setRound(event.target.valueAsNumber)} /> {elapsed}</label>}
    <small>Read from thin to thick. Clockwise indicates Persistent and counterclockwise indicates Continuous.</small>
    <output>{count} completed {count === 1 ? "application" : "applications"} · {fmt(travel)} ft travel · {fmt(state?.power ?? 0)} offensive Power</output>
  </>;
}

function LiftingFigure() {
  const balance = useContext(FigureBalance);
  const [intensity, setIntensity] = useState(18);
  const [coefficient, setCoefficient] = useState(() => forceLiftingCapacity(1, balance).coefficient);
  const [target, setTarget] = useState(150);
  const lift = forceLiftingCapacity(intensity, { ...balance, force: coefficient });
  const scale = Math.max(1, lift.weight, target);
  return <>
    <div className="book-figure-controls">
      <label>Force intensity <input type="number" min={0} value={intensity}
        onChange={event => setIntensity(Math.max(0, event.target.valueAsNumber || 0))} /></label>
      <label>Coefficient (lb per Intensity) <input type="range" min={1} max={20} value={coefficient}
        onChange={event => setCoefficient(event.target.valueAsNumber)} /> {fmt(coefficient)}</label>
      <label>Target weight (lb) <input type="number" min={0} value={target}
        onChange={event => setTarget(Math.max(0, event.target.valueAsNumber || 0))} /></label>
    </div>
    <svg viewBox="0 0 120 30" role="img" aria-label="Movable weight and target weight on the same scale">
      <rect x="5" y="4" height="8" width={110 * lift.weight / scale} fill="#537b72" />
      <rect x="5" y="18" height="8" width={110 * target / scale} fill="#947541" />
    </svg>
    <MathEquation latex={String.raw`W_{\max}=\kappa_F|\iota_F|=${fmt(coefficient)}\times|${fmt(intensity)}|=${fmt(lift.weight)}\,\mathrm{lb}`} />
    <output>{fmt(lift.weight)} lb capacity · {fmt(target)} lb target · {lift.weight >= target ? "Within movable weight" : "Exceeds movable weight"}</output>
  </>;
}

function CreationDurationFigure({ runes }: { runes: FigureRunes }) {
  const balance = useContext(FigureBalance);
  const [element, setElement] = useState("Water");
  const [mode, setMode] = useState("continuation");
  const [rounds, setRounds] = useState(3);
  const [net, setNet] = useState(3);
  const counts = scaleModifierCounts(net, 0);
  const effect = { ...evaluateRune({ name: element }, counts, "", 1, balance), warnings: [] };
  const resolved = resolveManifestationStates({ ids: ["creation"], effects: [effect], links: [], angle: 0, projection: 0, family: "radial" });
  const [total] = creationTotals(creationBatches(resolved.remaining), mode === "continuation", rounds * SECONDS_PER_ROUND);
  return <>
    <div className="book-figure-controls">
      <label>Element <select value={element} onChange={event => setElement(event.target.value)}>
        {["Water", "Matter", "Air"].map(name => <option key={name}>{name}</option>)}
      </select></label>
      <label>Behavior <select value={mode} onChange={event => setMode(event.target.value)}>
        <option value="instant">Instantaneous</option><option value="persistence">Persistent</option><option value="continuation">Continuous</option>
      </select></label>
      <label>Net Amplify <input type="range" min={-6} max={6} value={net}
        onChange={event => setNet(event.target.valueAsNumber)} /> {net}</label>
      {mode === "continuation" && <label>Completed rounds <input type="range" min={0} max={5} value={rounds}
        onChange={event => setRounds(event.target.valueAsNumber)} /> {rounds}</label>}
    </div>
    <div className="book-figure-pair">
      <FigureCircle names={[element]} runes={runes} modifiers={[counts]} time={mode === "instant" ? 0 : 4}
        temporalMode={mode === "continuation" ? "continuation" : "persistence"} />
      <HexFigure cells={effectCoverage(effect, 0).cells} color={element === "Water" ? "#245d90" : element === "Matter" ? "#755238" : "#537b72"} />
    </div>
    {total && <>
      <MathEquation latex={String.raw`\mu_{\mathrm{total}}=${fmt(total.perRound)}\times${total.repetitions}=${fmt(total.total)}`} />
      <output>{fmt(Math.abs(total.total))} {total.unit} {total.perRound < 0 ? "removed" : "created"}</output>
    </>}
  </>;
}

function MatterSynthesisFigure({ runes }: { runes: FigureRunes }) {
  const constants = useContext(FigureBalance);
  const [parts, setParts] = useState(2);
  const [spread, setSpread] = useState(-6);
  const count = 6 / parts;
  const modifiers = scaleModifierCounts(count, spread);
  const matter = { ...evaluateRune({ name: "Matter" }, modifiers, "", 1, constants), warnings: [] };
  const ids = Array.from({ length: parts }, (_, index) => String(index));
  const resolution = resolveManifestationStates({ ids, effects: ids.map(() => matter), angle: 0, family: "radial", projection: 0,
    links: ids.slice(1).map((id, index) => ({ a: { id: String(index) }, b: { id }, kind: "synthesis", stage: 1 })) });
  const combined = resolution.remaining[0];
  const quantity = resolution.remaining.reduce((total, state) => total + (state.quantity ?? 0), 0);
  const cellCount = resolution.remaining.reduce((total, state) => total + state.coverage.cells.length, 0);
  return <>
    <div className="book-figure-controls">
      <label>Identical Matter sigils <input type="range" min={1} max={3} step={1} value={parts}
        onChange={event => setParts(event.target.valueAsNumber)} /> {parts}</label>
      <label>Shared Spread <input type="range" min={-6} max={3} step={1} value={spread}
        onChange={event => setSpread(event.target.valueAsNumber)} /> {spread}</label>
    </div>
    <div className="book-figure-pair">
      <SigilFigure name="Matter" sigil={figureSigil("Matter", modifiers, runes)} counts={modifiers} />
      <HexFigure cells={combined?.coverage.cells ?? []} color="#755238" />
    </div>
    <MathEquation latex={String.raw`\mu_{\mathrm{total}}=${parts}\times${fmt(matter.energy)}=${fmt(quantity)}\,\mathrm{lb}`} />
    <output>{matter.material} · Spread {spread} · {cellCount} {cellCount === 1 ? "hex" : "hexes"}</output>
  </>;
}

function TemporalCostFigure({ runes }: { runes: FigureRunes }) {
  const balance = useContext(FigureInkBalance);
  const [time, setTime] = useState(3);
  const [mode, setMode] = useState<"persistence" | "continuation">("persistence");
  const temporal = temporalInkCost(time, balance.durationMultiplier);
  return <>
    <div className="book-figure-controls">
      <label>Duration <select value={time} onChange={event => setTime(Number(event.target.value))}>
        {temporalLensStops.map(([label], index) => <option key={label} value={index}>{label}</option>)}
      </select></label>
      <label>Mode <select value={mode} onChange={event => setMode(event.target.value as typeof mode)}>
        <option value="persistence">Persistent</option><option value="continuation">Continuous</option>
      </select></label>
    </div>
    <FigureCircle names={["Water"]} runes={runes} time={time} temporalMode={mode} />
    <MathEquation latex={String.raw`C_T=${balance.durationMultiplier}[\log_{10}(1+${temporal.rounds})]^2=\boxed{${fmtInk(temporal.cost)}}`} />
    <output>{fmtInk(temporal.cost / balance.inkCostDivisor)} ink from the lens after the divisor</output>
  </>;
}

function StabilityFigure({ runes }: { runes: FigureRunes }) {
  const [count, setCount] = useState(6);
  const counts = scaleModifierCounts(count, 0);
  const saturation = modifierSaturation(counts);
  return <>
    <label>Amplify runes <input type="range" min={0} max={9} value={count}
      onChange={event => setCount(event.target.valueAsNumber)} /> {count}</label>
    <SigilFigure name="Water" sigil={figureSigil("Water", counts, runes)} counts={counts} />
    <output>{saturation.totalExcess ? `${saturation.totalExcess} excess · advisory` : count === 6 ? "At the safe threshold" : "Within the safe threshold"}</output>
  </>;
}

function EquilibriumFigure({ runes }: { runes: FigureRunes }) {
  const [opposing, setOpposing] = useState(true);
  const counts = scaleModifierCounts(2, 0);
  const sigil = figureSigil("Entropy", counts, runes, opposing);
  const result = recognizeRunes(sigil.strokes, [...runes]);
  const analysis = sigilEquilibriumAnalysis(result, sigil.strokes);
  const { inkCostDivisor } = useContext(FigureInkBalance);
  return <>
    <label><input type="checkbox" checked={opposing} onChange={event => setOpposing(event.target.checked)} /> Opposing placement</label>
    <SigilFigure name="Entropy" sigil={sigil} counts={counts} />
    <output>{analysis.balance === null ? "Register Entropy and Amplify to inspect balance and symmetry."
      : `Balance ${fmt(analysis.balance)} · Symmetry ${fmt(analysis.symmetry ?? 0)} · Equilibrium ${fmt(analysis.score)} · ${fmtInk(sigilInk(sigil.strokes, analysis.multiplier).total / inkCostDivisor)} ink`}</output>
  </>;
}

function SpaceFigure({ temporal = false }: { temporal?: boolean }) {
  const balance = useContext(FigureBalance);
  const [net, setNet] = useState(0);
  const [spread, setSpread] = useState(0);
  const [combine, setCombine] = useState(false);
  const [other, setOther] = useState(0);
  const [time, setTime] = useState(0);
  const [mode, setMode] = useState<TemporalMode>("persistence");
  const [angle, setAngle] = useState(0);
  const [focus, setFocus] = useState(false);
  const [distance, setDistance] = useState(30);
  const effects = (combine ? [net, other] : [net]).map(value =>
    ({ ...evaluateRune({ name: temporal ? "Time" : "Space" }, scaleModifierCounts(value, spread), "", 1, balance), warnings: [] }));
  const { remaining: [state] } = resolveManifestationStates({
    ids: combine ? ["first", "second"] : ["first"], effects, angle, apertureConservation: focus ? "radius" : "area",
    family: "radial", projection: 0, links: combine ? [{ a: { id: "first" }, b: { id: "second" }, kind: "synthesis" }] : [],
  });
  const alteration = state.spatial?.alteration;
  const { cumulative } = spatialSchedule(alteration, time, mode);
  const experienced = experiencedTime(state.temporal?.rate, time);
  return <div className="book-figure-controls">
    <label>Net Amplify <input type="range" min={-6} max={6} value={net} onChange={event => setNet(event.target.valueAsNumber)} /> {net}</label>
    <label>Net Spread <input type="range" min={-3} max={3} value={spread} onChange={event => setSpread(event.target.valueAsNumber)} /> {spread}</label>
    <label><input type="checkbox" checked={combine} onChange={event => setCombine(event.target.checked)} /> Synthesize with a second sigil</label>
    {combine && <label>Second net Amplify <input type="range" min={-6} max={6} value={other} onChange={event => setOther(event.target.valueAsNumber)} /> {other}</label>}
    <label>Aperture <select value={angle} onChange={event => setAngle(Number(event.target.value))}>
      {[0, 30, 60, 120, 180, 360].map(value => <option key={value} value={value}>{value}°</option>)}
    </select></label>
    <label><input type="checkbox" checked={focus} onChange={event => setFocus(event.target.checked)} /> Focusing</label>
    <label>Duration <select value={time} onChange={event => setTime(Number(event.target.value))}>
      {temporalLensStops.slice(0, 5).map(([name], index) => <option key={name} value={index}>{name}</option>)}
    </select></label>
    {time > 0 && <label>Temporal mode <select value={mode} onChange={event => setMode(event.target.value === "continuation" ? "continuation" : "persistence")}>
      <option value="persistence">Persistent</option><option value="continuation">Continuous</option>
    </select></label>}
    {!temporal && <label>Example starting distance (ft) <input type="range" min={0} max={150} value={distance}
      onChange={event => setDistance(event.target.valueAsNumber)} /> {distance}</label>}
    {temporal ? <output>Intensity {fmt(state.effect.intensity)} · Rate {state.temporal?.rate === undefined ? "outside numerical precision" : `${fmt(state.temporal.rate)}×`}
      {experienced !== undefined && ` · ${fmt(experienced)} s experienced`}</output>
      : alteration === undefined ? <output>Alteration outside numerical precision</output>
      : <output>Intensity {fmt(state.effect.intensity)} · {state.coverage.cells.length} hexes · Δd {fmt(alteration)} ft{cumulative !== undefined && " per round"}
      {cumulative !== undefined && ` · ${fmt(cumulative)} ft potential cumulative alteration`}
      { ` · Example resulting distance ${fmt(applySpatialAlteration(distance, cumulative ?? alteration))} ft`}</output>}
  </div>;
}

export default function BookIllustration({ illustration, caption, runes: registry }: {
  illustration: BookIllustrationId; caption: string; runes?: ReadonlyMap<string, Rune>;
}) {
  const runes = registry ? [...registry.values()] : emptyRunes;
  const figures = {
    "spatial-influence": <SpaceFigure />,
    "temporal-influence": <SpaceFigure temporal />,
    aperture: <ApertureFigure runes={runes} />, "specific-force": <ForceFigure runes={runes} />, "water-phases": <WaterFigure />,
    connections: <ConnectionFigure runes={runes} />, "continued-thermal": <ContinuedThermalFigure runes={runes} />,
    "runic-properties": <RunicFigure runes={runes} />, "water-quantity": <RunicFigure water runes={runes} />,
    "water-spread": <RunicFigure water runes={runes} />, synthesis: <SynthesisFigure runes={runes} />,
    duration: <DurationFigure runes={runes} />, "matter-synthesis": <MatterSynthesisFigure runes={runes} />,
    "temporal-cost": <TemporalCostFigure runes={runes} />, "force-lifting": <LiftingFigure />, "creation-duration": <CreationDurationFigure runes={runes} />, stability: <StabilityFigure runes={runes} />, equilibrium: <EquilibriumFigure runes={runes} />,
  };
  return <figure className="educational-figure">
    <figcaption>{bookIllustrationTitles[illustration]}</figcaption>
    {figures[illustration]}
    {caption && <p className="book-prose">{caption}</p>}
  </figure>;
}
