import { fmt } from "../engine/elementalLaws";
import type { wardBoundary } from "../engine/wardBoundary";

export default function WardBoundaryReadout({ boundary, each = false }: {
  boundary: NonNullable<ReturnType<typeof wardBoundary>>;
  each?: boolean;
}) {
  const suffix = each ? " each" : "";
  if (boundary.channel) {
    return <>
      <dt>Barrier length</dt><dd>{fmt(boundary.channel.lengthFeet)} ft{suffix}</dd>
      <dt>Barrier height</dt><dd>{fmt(boundary.channel.heightFeet)} ft{suffix}</dd>
    </>;
  }
  const count = boundary.sides ?? boundary.length;
  const unit = boundary.sides === undefined ? (count === 1 ? "segment" : "segments") : (count === 1 ? "side" : "sides");
  return <><dt>Protected boundary</dt><dd>{count} {unit}{suffix}</dd></>;
}
