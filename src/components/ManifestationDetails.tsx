import { elementDisplayName, fmt } from "../engine/elementalLaws";
import type { ManifestationResolution } from "../engine/manifestationState";

export default function ManifestationDetails({ resolutions }: { resolutions: readonly ManifestationResolution[] }) {
  const name = (resolution: ManifestationResolution, id: string) => {
    const position = resolution.initial.findIndex(state => state.ids.includes(id));
    return position < 0 ? "Sigil" : `${elementDisplayName(resolution.initial[position].effect.element)} ${position + 1}`;
  };
  const stages = resolutions.flatMap(resolution => resolution.transformations.map(event => ({
    event, elements: `${event.sources.map(id => name(resolution, id)).join(" + ")} ${event.kind === "synthesis" ? "↔" : "→"} ${event.targets.map(id => name(resolution, id)).join(" + ")}`,
  }))).sort((a, b) => a.event.stage - b.event.stage);
  const allocations = resolutions.flatMap(resolution => resolution.applications.filter(({ allocation }) =>
    allocation.spent && allocation.intensity !== 0).map(({ source, before, allocation }) => ({
    ...allocation,
    sourceName: source.ids.map(id => name(resolution, id)).join(" + "),
    targetName: before.ids.map(id => name(resolution, id)).join(" + "),
  })));
  if (!stages.length) return null;
  return <details className="manifestation-stages">
    <summary>Manifestation Stages</summary>
    <ol>{stages.map(({ event, elements }, index) => <li key={index}>
      <strong>Stage {event.stage} · <span className="stage-elements">{elements}</span></strong>
      <div>{event.label}{event.status === "undefined" && " · Open to GM interpretation"}</div>
    </li>)}</ol>
    {allocations.length > 0 && <p>{allocations.map(allocation =>
      `${allocation.sourceName} → ${allocation.targetName}: ${fmt(allocation.intensity)} allocated intensity`).join(" · ")}</p>}
  </details>;
}
