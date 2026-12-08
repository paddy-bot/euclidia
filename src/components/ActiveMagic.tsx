import { fmtInk } from "../engine/ink";
import { useState } from "react";
import { recordedCreation, recordedPhysicalStates, timeLabel, type ActiveMagic as MagicInstance, type TimeUnit } from "../engine/campaignTime";
import { advanceCampaignTime, loadActiveMagic, setCampaignPaused } from "../engine/preparedSpells";
import { fmt } from "../engine/elementalLaws";
import InformationPopover from "./InformationPopover";
import { completedApplications, secondsIn, SECONDS_PER_ROUND, temporalModeLabel } from "../engine/temporal";
import SpellPreview from "./SpellPreview";
import LifePowerReadout from "./LifePowerReadout";
import SpaceReadout from "./SpaceReadout";
import TimeReadout from "./TimeReadout";

type Campaign = ReturnType<typeof loadActiveMagic>;
const clockLabel = (clock: Campaign["clock"]["world"]) =>
  `${timeLabel({ amount: clock.seconds, unit: "seconds" })} · ${timeLabel({ amount: clock.rounds, unit: "rounds" })}`;

function ProcessCard({ spell }: { spell: MagicInstance }) {
  const casting = spell.status === "casting";
  const span = casting ? spell.timing.casting : spell.timing.duration;
  const elapsed = casting ? spell.castingElapsed : spell.manifestationElapsed;
  const timed = span !== "unbounded" && span.amount > 0;
  const physical = recordedPhysicalStates(spell);
  const creation = recordedCreation(spell).filter(batch => batch.repetitions > 0);
  const continuous = spell.inscription.temporalMode === "continuation";
  const period = spell.continuation?.periodSeconds ?? SECONDS_PER_ROUND;
  const maximum = spell.timing.duration === "unbounded" ? undefined
    : completedApplications(secondsIn(spell.timing.duration), period);
  const remaining = timed && (casting || spell.status === "active") ? timeLabel({ ...span, amount: Math.max(0, span.amount - elapsed) }) : undefined;
  return <details className="active-magic-card">
    <summary>
      <strong>{spell.name}</strong> · {spell.status}{remaining && ` · ${remaining} left`}
      {remaining && span !== "unbounded" && <progress
        aria-label={casting ? "Casting progress" : "Manifestation progress"} value={elapsed} max={span.amount} />}
    </summary>
    <dl className="manifestation-summary">
      {spell.witch && <><dt>Witch</dt><dd>{spell.witch}</dd></>}
      <dt>Manifestation stage</dt><dd>{casting ? "Awaiting manifestation" : spell.currentState.length ? "Initial manifestation resolved" : "No resolved snapshot"}</dd>
      <dt>Activated at</dt><dd>{clockLabel(spell.activatedAt)}</dd>
      {spell.manifestedAt && <><dt>Manifested at</dt><dd>{clockLabel(spell.manifestedAt)}</dd></>}
      {spell.endedAt && <><dt>Magic ended at</dt><dd>{clockLabel(spell.endedAt)}</dd></>}
      <dt>Casting time</dt><dd>{timeLabel(spell.timing.casting)}</dd>
      <dt>Manifestation duration</dt><dd>{spell.timing.duration === "unbounded" ? "Unbounded" : timeLabel(spell.timing.duration)}</dd>
      {spell.inscription.time > 0 && <><dt>Temporal behavior</dt><dd>{temporalModeLabel(spell.inscription.temporalMode)}</dd></>}
      {spell.timing.applicationPeriod && <><dt>Application period</dt><dd>{timeLabel(spell.timing.applicationPeriod)}</dd></>}
      {(spell.continuation || continuous && spell.plannedState.some(state => state.effect?.element === "vitality" || state.spatial)) &&
        <><dt>Completed applications</dt><dd>{spell.applications}</dd></>}
      {spell.accumulatedIntensity !== undefined && <><dt>Accumulated intensity</dt><dd>{fmt(spell.accumulatedIntensity)}</dd></>}
      {spell.temporalFactor !== 1 && <><dt>Temporal Factor (λ)</dt><dd>{fmt(spell.temporalFactor)}</dd></>}
      {spell.material && <><dt>Inscription material</dt><dd>{spell.material.name}</dd></>}
      {<><dt>Casting Cost</dt><dd>{fmtInk(spell.inkSpent)} {spell.material?.unit}</dd></>}
    </dl>
    {spell.continuation && <ul>{spell.continuation.applications.map((application, index) =>
      <li key={index}>Stage {application.stage} · {application.kind === "thermal" ? "Thermal" : "Force"} · {fmt(application.intensity)}
        {" allocated intensity per application"}
        {!!application.travel && ` · ${fmt(application.travel)} ft per ${period === SECONDS_PER_ROUND ? "round" : `${period} s`}`}
        {!!application.travel && !continuous && maximum !== undefined && ` · ${fmt(application.travel * maximum)} ft maximum travel`}</li>)}</ul>}
    {creation.length > 0 && <ul>{creation.map(batch => <li key={batch.ids.join(":")}>
      {fmt(Math.abs(batch.total))} {batch.unit} of {batch.material} {batch.total < 0 ? "removed" : "created"}
      {spell.creation?.continuous && ` · ${batch.repetitions} completed rounds`}
      {spell.creation?.continuous && ` · ${fmt(Math.abs(batch.perRound))} ${batch.unit} per round`}
    </li>)}</ul>}
    <SpellPreview drawing={spell.inscription} />
    {!!spell.currentState.length && <ul>{spell.currentState.map(state => <li key={state.ids.join(":")}>
      {state.thermal?.label ?? state.material ?? state.effect.nature}
      {!!state.kinetic?.travel && ` · ${fmt(state.kinetic.travel)} ft ${continuous ? "per application" : "traveled"}`}
      {state.kinetic?.airflow && " · Airflow travel unresolved"}
      {state.effect?.element === "vitality" && <dl className="manifestation-summary manifestation-summary-compact">
        <LifePowerReadout state={state} time={spell.inscription.time} mode={spell.inscription.temporalMode} />
      </dl>}
      {state.spatial && <dl className="manifestation-summary manifestation-summary-compact">
        <SpaceReadout alteration={state.spatial.alteration} time={spell.inscription.time} mode={spell.inscription.temporalMode} />
      </dl>}
      {state.temporal && <dl className="manifestation-summary manifestation-summary-compact">
        <TimeReadout rate={state.temporal.rate} time={spell.inscription.time} />
      </dl>}
      {state.kinetic?.massUnknown && " · Travel depends on mass"}
      {state.intensity !== undefined && ` · Intensity ${fmt(state.intensity)}`}
      {state.thermal?.water && ` · ${fmt(state.thermal.water.ice * 100)}% ice · ${fmt(state.thermal.water.liquid * 100)}% liquid · ${fmt(state.thermal.water.steam * 100)}% steam`}
    </li>)}</ul>}
    {spell.status === "completed" && physical.length > 0 && <p>Recorded physical result · {physical.map(state =>
      state.thermal?.structuralChange ?? state.thermal?.label ?? state.material ?? state.effect.nature).join(", ")}. Physical persistence has no automatic countdown.</p>}
  </details>;
}

export default function ActiveMagic({ campaign, busy, update }: {
  campaign: Campaign; busy: boolean; update: (write: () => void) => Promise<boolean>;
}) {
  const [interval, setInterval] = useState("1");
  const [unit, setUnit] = useState<TimeUnit>("seconds");
  const { clock, instances } = campaign;
  const operating = instances.filter(instance => instance.status === "casting" || instance.status === "active");
  const finished = instances.filter(instance => instance.status !== "casting" && instance.status !== "active");
  return <>
    <details className="active-magic-clock">
    <summary>Local testing clock · {clockLabel(clock.world)}{clock.paused && " · Paused"}</summary>
    <form className="character-controls" onSubmit={event => {
      event.preventDefault();
      if (busy || clock.paused) return;
      void update(() => advanceCampaignTime(localStorage, { amount: Number(interval), unit }));
    }}>
      <label className="character-field">Advance by
        <input type="number" min={unit === "rounds" ? 1 : 0} step={unit === "rounds" ? 1 : "any"}
          value={interval} onChange={event => setInterval(event.target.value)} required />
      </label>
      <label className="character-field">Time unit
        <select value={unit} onChange={event => setUnit(event.target.value as TimeUnit)}>
          <option value="seconds">Seconds</option><option value="rounds">Rounds</option>
        </select>
      </label>
      <button className="reset-button" type="submit" disabled={busy || clock.paused}>Advance time</button>
      <button className="reset-button" type="button" disabled={busy}
        onClick={() => void update(() => setCampaignPaused(localStorage, !clock.paused))}>{clock.paused ? "Resume clock" : "Pause clock"}</button>
      <InformationPopover label="About the local clock">
        <p>Advancing this clock updates casting and manifestation countdowns on this device. Seconds and rounds advance separately.</p>
      </InformationPopover>
    </form>
    </details>
    {operating.length ? operating.map(spell => <ProcessCard spell={spell} key={spell.id} />) : <p>No spells casting or active.</p>}
    {finished.length > 0 && <details><summary>Finished and interrupted processes ({finished.length})</summary>
      {[...finished].reverse().map(spell => <ProcessCard spell={spell} key={spell.id} />)}
    </details>}
  </>;
}
