import { spatialDistanceLabel, spatialSchedule } from "../engine/spatialInfluence";
import type { TemporalMode } from "../engine/temporal";

export default function SpaceReadout({ alteration, time = 0, mode, each = false }: {
  alteration: number | undefined; time?: number; mode?: TemporalMode; each?: boolean;
}) {
  const { cumulative, rounds } = spatialSchedule(alteration, time, mode);
  const signed = (value: number | undefined) => value === undefined ? "Outside numerical precision"
    : `${value === 0 ? "" : value > 0 ? "+" : "−"}${spatialDistanceLabel(value)}${each ? " each" : ""}`;
  return <>
    <dt>{rounds === undefined ? "Spatial alteration" : "Spatial alteration per round"}</dt><dd>{signed(alteration)}</dd>
    {rounds !== undefined && <><dt>Potential cumulative alteration</dt><dd>{signed(cumulative)}</dd></>}
  </>;
}
