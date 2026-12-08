import { fmt } from "../engine/elementalLaws";
import { lifePowerSchedule } from "../engine/manifestationPresentation";
import type { ResolvedManifestation } from "../engine/manifestationState";
import type { TemporalMode } from "../engine/temporal";

export default function LifePowerReadout({ state, time, mode, each = false }: {
  state: ResolvedManifestation;
  time: number;
  mode?: TemporalMode;
  each?: boolean;
}) {
  const schedule = lifePowerSchedule(state, time, mode);
  if (!schedule) return null;
  const { label, power, total } = schedule;
  const suffix = each ? " each" : "";
  return <>
    <dt>{label}{total !== undefined && " per round"}</dt><dd>{fmt(power)}{suffix}</dd>
    {total !== undefined && <><dt>Total potential {label.toLowerCase()}</dt><dd>{fmt(total)}{suffix}</dd></>}
  </>;
}
