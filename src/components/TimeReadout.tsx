import { fmt } from "../engine/elementalLaws";
import { experiencedTime } from "../engine/spatialInfluence";

export default function TimeReadout({ rate, time = 0 }: { rate: number | undefined; time?: number }) {
  const experienced = experiencedTime(rate, time);
  return <>
    <dt>Relative temporal rate</dt><dd>{rate === undefined ? "Outside numerical precision" : `${fmt(rate)}×`}</dd>
    {time > 0 && <><dt>Experienced time</dt><dd>{experienced === undefined ? "Outside numerical precision" : `${fmt(experienced)} s`}</dd></>}
  </>;
}
