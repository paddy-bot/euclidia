import type { ManifestationEvent, ManifestationResolution, ResolvedManifestation } from "./manifestationState";

export const PRESENTATION_MODES = ["Cinematic", "Analytical", "Instant"] as const;
export const CAST_PRESENTATION_KEY = "euclidia.castPresentation.v1";
export type CastPresentationMode = typeof PRESENTATION_MODES[number];
export function loadCastPresentation(): CastPresentationMode {
  const value = localStorage.getItem(CAST_PRESENTATION_KEY);
  if (value === "Instant" || value === "Analytical" || value === "Cinematic") return value;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "Instant" : "Cinematic";
}

export type CastBeat = {
  title: string;
  duration: number;
  events: (ManifestationEvent & { dependencies: number[] })[];
  before: readonly ResolvedManifestation[];
  after: readonly ResolvedManifestation[];
};

export function castingTimeline(resolution: ManifestationResolution): CastBeat[] {
  const opening = (title: string, duration: number): CastBeat => ({
    title, duration, events: [], before: [], after: resolution.initial,
  });
  const beats = [
    opening("Awakening", 420), opening("Modification", 500), opening("Elemental manifestation", 620),
  ];
  const lastChange = new Map<ResolvedManifestation, number>();
  const active = new Set(resolution.initial);
  const batches: ManifestationEvent[][] = [];
  for (const event of resolution.events) {
    const batch = batches.at(-1);
    const first = batch?.[0];
    // Applications in a stage read a single snapshot, including when they share a target.
    if (first && event.kind === "application" && first.kind === event.kind && first.stage === event.stage) {
      batch.push(event);
    } else if (first && event.kind === "synthesis" && first.kind === event.kind && first.stage === event.stage &&
        !batch.some(previous => [event.source, event.before].includes(previous.after ?? previous.before))) {
      batch.push(event);
    } else batches.push([event]);
  }
  for (const batch of batches) {
    const before = [...active];
    const events = batch.map(event => ({
      ...event,
      dependencies: [...new Set([lastChange.get(event.source), lastChange.get(event.before)].filter(index => index !== undefined))],
    }));
    for (const event of events) {
      if (!event.after) continue;
      active.delete(event.before);
      if (event.kind === "synthesis") active.delete(event.source);
      active.add(event.after);
      lastChange.set(event.after, beats.length);
    }
    const { kind, stage } = events[0];
    beats.push({ title: `${kind === "synthesis" ? "Synthesis" : "Application"} · Stage ${stage}`, duration: 750,
      events, before, after: [...active] });
  }
  beats.push({ title: "Final manifestation", duration: 0, events: [], before: [...active], after: resolution.remaining });
  return beats;
}
