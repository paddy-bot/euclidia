import { DISPLACEMENT_FEET, elementalConstant, elementalFamily, forceLiftingCapacity, lifeInfluence, manifestationInterpretation, movementDistance, spatialInfluence, temporalInfluence, thermalPower } from "./elementalLaws";
import { wardBoundary } from "./wardBoundary";
import { materialAffinity } from "./inscriptionMaterials";
import { continuedTravel, SECONDS_PER_ROUND, type TemporalMode } from "./temporal";
import { connectionStage, MAX_CONNECTION_STAGE } from "./inscription";
import { airProperties, balanceValue, forceMovement, materialThermalResponse, WATER_POUNDS_PER_GALLON, specificThermalInfluence, waterPhases } from "./materialAlchemy";
import type { ElementEffect } from "./interpretation";
import { apertureManifestation, effectCoverage, pooledManifestation } from "./spellGeometry";
import type { PatternContext, SpellEdge } from "./spellPatterns";
import { targetsMaterialByFootprint } from "./sigilFootprint";

export type ApplicationAllocation = {
  source: string;
  target: string;
  stage: number;
  power: number;
  intensity: number;
  spent: boolean;
  contributions: { source: string; power: number; intensity: number }[];
};

export type PowerBudget = { source: string; initial: number; allocated: number; spent: number; remaining: number };

export type Transformation = {
  stage: number;
  sources: string[];
  targets: string[];
  kind: "synthesis" | "application";
  status: "resolved" | "undefined";
  label: string;
};

/** Snapshots captured at the point the interpreter commits each result. */
export type ManifestationEvent = Transformation & {
  source: ResolvedManifestation;
  before: ResolvedManifestation;
  after?: ResolvedManifestation;
  visual?: ReturnType<typeof applicationKind>;
};

type ThermalState = {
  cumulative: number;
  q: number;
  label?: string;
  structuralChange?: string;
  water?: ReturnType<typeof waterPhases>;
};

export type ResolvedApplication<T extends ElementEffect = ElementEffect> = {
  source: ResolvedManifestation<T>;
  before: ResolvedManifestation<T>;
  after: ResolvedManifestation<T>;
  allocation: ApplicationAllocation;
  kind: ReturnType<typeof applicationKind>;
};

export type ResolvedManifestation<T extends ElementEffect = ElementEffect> = {
  ids: string[];
  input: T;
  effect: T;
  family: ReturnType<typeof elementalFamily>;
  energy: number;
  spread: number;
  intensity?: number;
  originalIntensity: number;
  materialAffinity: number;
  quantity?: number;
  mass?: number;
  concentration?: number;
  coverage: ReturnType<typeof effectCoverage>;
  radius: number;
  aperture: number;
  mode: NonNullable<PatternContext["apertureConservation"]>;
  range: number;
  duration: number;
  power?: number;
  defensivePower?: number;
  restorativePower?: number;
  spatial?: ReturnType<typeof spatialInfluence>;
  temporal?: ReturnType<typeof temporalInfluence>;
  damageType?: string;
  interpretationStatus: ReturnType<typeof manifestationInterpretation>;
  material?: string;
  thermal?: ThermalState;
  airflow?: ReturnType<typeof airProperties>;
  boundary?: ReturnType<typeof wardBoundary>;
  kinetic?: { travel: number; power: number; intensity?: number; massUnknown?: boolean; airflow?: boolean; direction: "chosen at casting" };
  optical?: { refracted: true; frozen: boolean };
  inherited?: string[];
};

function makeState<T extends ElementEffect>(id: string, input: T, context: PatternContext): ResolvedManifestation<T> {
  const { angle, apertureConservation = "area" } = context;
  const coefficient = targetsMaterialByFootprint(input.element) ? 1 : materialAffinity(context.materialAffinities, input.element);
  const original = apertureManifestation(input, angle, apertureConservation);
  const effect = coefficient === 1 ? original : apertureManifestation({ ...input, intensity: input.intensity * coefficient }, angle, apertureConservation);
  const ward = effect.element === "ward";
  const family = elementalFamily(effect.element) ?? effect.runeFamily;
  const quantity = targetsMaterialByFootprint(effect.element) ? effect.energy : undefined;
  const interpretationStatus = manifestationInterpretation(effect.element, effect.sigilEnergy ?? effect.energy);
  const boundary = ward && interpretationStatus === "resolved" && effect.intensity > 0
    ? wardBoundary(effect.spread ?? 0, angle, apertureConservation) : undefined;
  const coverage = ward ? effectCoverage(input, 0) : effectCoverage(input, angle, apertureConservation);
  if (ward && !boundary?.enclosedHexes) coverage.cells = [];
  const life = effect.element === "vitality" ? lifeInfluence(effect.intensity,
    effect.outputConstant ?? elementalConstant("vitality", effect.balance)) : undefined;
  const power = effect.element === "heat" ? thermalPower(effect.intensity)
    : life && effect.intensity < 0 ? life.power : undefined;
  const damageType = !power ? undefined : effect.element === "heat" ? effect.intensity < 0 ? "cold" : "fire"
    : effect.element === "vitality" ? "offensive" : effect.element;
  return {
    ids: [id], input, effect, family, energy: effect.sigilEnergy ?? effect.energy, spread: effect.spread ?? 0,
    intensity: quantity === undefined ? effect.intensity : undefined, originalIntensity: original.intensity, materialAffinity: coefficient,
    quantity, mass: effect.element === "matter" ? effect.mass ?? quantity
      : effect.element === "water" && quantity !== undefined ? quantity * WATER_POUNDS_PER_GALLON : undefined,
    concentration: quantity !== undefined && coverage.cells.length ? effect.intensity : undefined,
    material: effect.material ?? (effect.element === "water" ? "Water" : effect.element === "air" ? "Air" : undefined),
    airflow: effect.element === "air" ? airProperties(effect.energy, effect.spread ?? 0) : undefined,
    boundary, coverage, radius: Math.max(0, ...coverage.cells.map(({ q, r }) => Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)))),
    aperture: angle, mode: apertureConservation,
    range: effect.element === "force" || ward && (effect.spread ?? 0) < 0 ? 0 : movementDistance(effect.projection),
    duration: context.duration ?? 0,
    power, damageType, interpretationStatus, restorativePower: life?.restorative ? life.power : undefined,
    spatial: effect.element === "space" ? spatialInfluence(effect.intensity,
      effect.outputConstant ?? elementalConstant("space", effect.balance), effect.balance?.["space.growth"]) : undefined,
    temporal: effect.element === "time" ? temporalInfluence(effect.intensity, effect.balance?.["time.growth"]) : undefined,
    defensivePower: ward && interpretationStatus === "resolved"
      ? boundary && !boundary.channel ? Math.max(0, effect.intensity) * boundary.originalLength / boundary.length
        : Math.max(0, effect.intensity) : undefined,
  };
}

const edgeKey = (edge: SpellEdge) => JSON.stringify([
  edge.kind, connectionStage(edge),
  ...(edge.kind === "synthesis" ? [edge.a.id, edge.b.id].sort() : [edge.a.id, edge.b.id]),
]);

function validatedEdges(context: PatternContext, warnings: string[]) {
  const ids = new Set(context.ids);
  const cap = Math.max(1, Math.min(2048, Math.floor(balanceValue("graph.maxEdges", context.effects[0]?.balance))));
  if (context.links.length > cap) {
    warnings.push(`Connection graph exceeds the configured limit of ${cap} edges. Manifestations were evaluated independently.`);
    return [];
  }
  const seen = new Set<string>();
  const edges = context.links.filter(edge => {
    if (!ids.has(edge.a.id) || !ids.has(edge.b.id) || edge.a.id === edge.b.id ||
        !["synthesis", "application"].includes(edge.kind) ||
        !Number.isInteger(connectionStage(edge)) || connectionStage(edge) > MAX_CONNECTION_STAGE) {
      warnings.push("An invalid connection was skipped.");
      return false;
    }
    const key = edgeKey(edge);
    if (seen.has(key)) {
      warnings.push("A duplicate connection was skipped.");
      return false;
    }
    seen.add(key);
    return true;
  }).sort((a, b) => connectionStage(a) - connectionStage(b) || edgeKey(a).localeCompare(edgeKey(b)));
  const outgoing = new Map<string, Set<string>>();
  for (const { kind, a, b } of edges) if (kind === "application") {
    const targets = outgoing.get(a.id) ?? new Set<string>();
    targets.add(b.id);
    outgoing.set(a.id, targets);
  }
  const active = new Set<string>();
  const done = new Set<string>();
  function cyclic(id: string): boolean {
    if (active.has(id)) return true;
    if (done.has(id)) return false;
    active.add(id);
    const cycle = [...(outgoing.get(id) ?? [])].some(cyclic);
    active.delete(id);
    done.add(id);
    return cycle;
  }
  if (context.ids.some(cyclic)) warnings.push("Circular applications resolve once per recorded stage.");
  return edges;
}

function transferablePower(state: ResolvedManifestation) {
  if (state.interpretationStatus === "undefined") return 0;
  if (state.effect.element === "force") return Math.max(0, state.input.intensity * state.materialAffinity);
  if (state.effect.element === "heat") return thermalPower(state.input.intensity * state.materialAffinity);
  return state.power ?? 0;
}

const transferableIntensity = (state: ResolvedManifestation) =>
  state.effect.element === "force" || state.effect.element === "heat" ? state.input.intensity * state.materialAffinity : state.intensity ?? 0;

function thermalState(state: ResolvedManifestation, cumulative: number): ThermalState | undefined {
  const q = specificThermalInfluence(cumulative, state.quantity ?? 0);
  if (q === undefined) return undefined;
  if (state.effect.element === "water") {
    const water = waterPhases(q, state.effect.balance);
    return { cumulative, q, label: water.label, water };
  }
  const response = state.material && materialThermalResponse(state.material, q, state.effect.balance);
  const structuralChange = response && response.permanent ? response.label : state.thermal?.structuralChange;
  return { cumulative, q, label: (response && response.label) || structuralChange, structuralChange };
}

function compatibleSynthesis<T extends ElementEffect>(source: ResolvedManifestation<T>, target: ResolvedManifestation<T>, stage: number) {
  if ((source.thermal?.structuralChange ?? "") !== (target.thermal?.structuralChange ?? "")) return undefined;
  return pooledManifestation([source.input, target.input], ["source", "target"], [
    { a: { id: "source" }, b: { id: "target" }, kind: "synthesis", stage },
  ]);
}

function distinctApplications<T extends ElementEffect>(edges: readonly SpellEdge[], states: ReadonlyMap<string, ResolvedManifestation<T>>) {
  const grouped = new Map<string, { edge: SpellEdge; sourceIds: Set<string> }>();
  for (const edge of edges) {
    if (edge.kind !== "application") continue;
    const source = states.get(edge.a.id)!;
    const target = states.get(edge.b.id)!;
    const key = JSON.stringify([connectionStage(edge), source.ids, target.ids]);
    const group = grouped.get(key) ?? { edge, sourceIds: new Set<string>() };
    group.sourceIds.add(edge.a.id);
    grouped.set(key, group);
  }
  return [...grouped.values()];
}

export function resolveManifestationStates<T extends ElementEffect>(context: Omit<PatternContext, "effects"> & { effects: T[] }) {
  const warnings = [...new Set(context.effects.flatMap(effect => effect.warnings))];
  const eventsTimeline: ManifestationEvent[] = [];
  const initial = context.effects.map((effect, index) => makeState(context.ids[index], effect, context));
  const byId = new Map(initial.map(state => [state.ids[0], state]));
  if (byId.size !== initial.length || context.ids.length !== initial.length) {
    warnings.push("Sigil identities are missing or duplicated. Connections were skipped.");
    return { initial, events: eventsTimeline, final: initial, remaining: initial, transformations: [] as Transformation[], allocations: [] as ApplicationAllocation[],
      applications: [] as ResolvedApplication<T>[], budgets: [] as PowerBudget[], warnings, edges: [] as SpellEdge[] };
  }
  const edges = validatedEdges(context, warnings);
  const history: Transformation[] = [];
  const allocations: ApplicationAllocation[] = [];
  const resolvedApplications: ResolvedApplication<T>[] = [];
  function replace(state: ResolvedManifestation<T>) {
    for (const id of state.ids) byId.set(id, state);
  }
  const originStates = new Map(initial.map(state => [state.ids[0], state]));
  const outgoing = edges.filter(edge => edge.kind === "application");
  const reservations = new Map(initial.map(state => [state.ids[0], { power: 0, intensity: 0 }]));
  const stageNumbers = [...new Set(edges.map(connectionStage))];
  for (const stage of stageNumbers) {
    const current = edges.filter(edge => connectionStage(edge) === stage);
    for (const edge of current.filter(edge => edge.kind === "synthesis")) {
      const source = byId.get(edge.a.id)!;
      const target = byId.get(edge.b.id)!;
      if (source === target) continue;
      const joined = compatibleSynthesis(source, target, stage);
      if (!joined) {
        const transformation: Transformation = { stage, sources: source.ids, targets: target.ids, kind: "synthesis", status: "undefined", label: "No compatible synthesis" };
        history.push(transformation);
        eventsTimeline.push({ ...transformation, source, before: target });
        continue;
      }
      const merged = makeState(edge.a.id, joined, context);
      merged.ids = [...source.ids, ...target.ids].sort();
      const thermal = (source.thermal?.cumulative ?? 0) + (target.thermal?.cumulative ?? 0);
      if (source.thermal || target.thermal) {
        merged.thermal = thermalState({ ...merged, thermal: source.thermal ?? target.thermal }, thermal);
      }
      if (source.kinetic || target.kinetic) {
        merged.kinetic = {
          travel: Math.max(source.kinetic?.travel ?? 0, target.kinetic?.travel ?? 0),
          power: (source.kinetic?.power ?? 0) + (target.kinetic?.power ?? 0),
          intensity: (source.kinetic?.intensity ?? 0) + (target.kinetic?.intensity ?? 0),
          massUnknown: source.kinetic?.massUnknown || target.kinetic?.massUnknown,
          airflow: source.kinetic?.airflow || target.kinetic?.airflow,
          direction: "chosen at casting",
        };
      }
      merged.optical = source.optical ?? target.optical;
      merged.inherited = [...new Set([...inheritedProperties(source), ...inheritedProperties(target)])];
      replace(merged);
      const transformation: Transformation = { stage, sources: source.ids, targets: target.ids, kind: "synthesis", status: "resolved", label: "Compatible manifestations synthesized" };
      history.push(transformation);
      eventsTimeline.push({ ...transformation, source, before: target, after: merged });
    }

    const snapshot = new Map(byId);
    const applications = distinctApplications(current, snapshot).map(group => group.edge);
    // Preview only group membership for later reservations. Later stages still
    // resolve against their real inherited state when their turn arrives.
    const projected = new Map(snapshot);
    const future: { sourceIds: Set<string>; distinct: boolean }[] = [];
    for (const later of stageNumbers.filter(number => number > stage)) {
      const pending = edges.filter(edge => connectionStage(edge) === later);
      for (const edge of pending.filter(edge => edge.kind === "synthesis")) {
        const source = projected.get(edge.a.id)!;
        const target = projected.get(edge.b.id)!;
        if (source === target) continue;
        const joined = compatibleSynthesis(source, target, later);
        if (!joined) continue;
        const merged = { ...source, input: joined, ids: [...source.ids, ...target.ids].sort() };
        for (const id of merged.ids) projected.set(id, merged);
      }
      for (const { edge, sourceIds } of distinctApplications(pending, projected)) {
        const source = projected.get(edge.a.id)!;
        future.push({ sourceIds, distinct: source !== projected.get(edge.b.id) });
      }
    }
    const applicationsThisStage: { edge: SpellEdge; source: ResolvedManifestation<T>; target: ResolvedManifestation<T>; allocation: ApplicationAllocation; kind: ReturnType<typeof applicationKind> }[] = [];
    for (const [index, edge] of applications.entries()) {
      const source = snapshot.get(edge.a.id)!;
      const target = snapshot.get(edge.b.id)!;
      if (source === target || source.effect.warnings.length || target.effect.warnings.length) {
        const transformation: Transformation = { stage, sources: source.ids, targets: target.ids, kind: "application", status: "undefined", label: "Application has no distinct valid source and target" };
        history.push(transformation);
        eventsTimeline.push({ ...transformation, source, before: target });
        continue;
      }
      const remainingEdges = applications.slice(index).filter(link =>
        snapshot.get(link.a.id) === source && snapshot.get(link.b.id) !== source).length +
        future.filter(candidate => candidate.distinct && source.ids.some(id => candidate.sourceIds.has(id))).length;
      const origins = source.ids.map(id => {
        const origin = originStates.get(id)!;
        const reserved = reservations.get(id)!;
        return { id, reserved, remainingPower: Math.max(0, transferablePower(origin) - reserved.power),
          remainingIntensity: Math.sign(transferableIntensity(origin)) *
            Math.max(0, Math.abs(transferableIntensity(origin)) - reserved.intensity) };
      });
      const powerAvailable = origins.reduce((sum, origin) => sum + origin.remainingPower, 0);
      const powerReserved = origins.reduce((sum, origin) => sum + origin.reserved.power, 0);
      const power = Math.min(powerAvailable, Math.max(0, transferablePower(source) - powerReserved)) / remainingEdges;
      // Warmth can transfer signed intensity even when the source has no offensive Power.
      const net = origins.reduce((sum, origin) => sum + origin.remainingIntensity, 0);
      const sign = Math.sign(source.intensity ?? 0);
      const intensity = Math.sign(net) === sign ? net / remainingEdges : 0;
      const matchingIntensity = origins.filter(origin => Math.sign(origin.remainingIntensity) === sign)
        .reduce((sum, origin) => sum + Math.abs(origin.remainingIntensity), 0);
      const contributions = origins.flatMap(origin => {
        const powerShare = powerAvailable > 0 ? power * (origin.remainingPower / powerAvailable) : 0;
        const intensityShare = matchingIntensity > 0 && Math.sign(origin.remainingIntensity) === sign
          ? intensity * (Math.abs(origin.remainingIntensity) / matchingIntensity) : 0;
        origin.reserved.power += powerShare;
        origin.reserved.intensity += Math.abs(intensityShare);
        return powerShare || intensityShare ? [{ source: origin.id, power: powerShare, intensity: intensityShare }] : [];
      });
      const allocation = { source: edge.a.id, target: edge.b.id, stage, power, intensity, spent: false, contributions };
      allocations.push(allocation);
      // Transfers are resolved from the same stage snapshot. State mutations are committed below.
      const kind = applicationKind(source, target);
      allocation.spent = kind === "thermal" || kind === "kinetic" || kind === "radiance";
      applicationsThisStage.push({ edge, source, target, allocation, kind });
    }
    for (const targetId of new Set(applicationsThisStage.map(event => event.target.ids[0]))) {
      const events = applicationsThisStage.filter(event => event.target.ids[0] === targetId);
      const previous = events[0].target;
      const next = { ...previous };
      const thermal = events.filter(event => event.kind === "thermal");
      if (thermal.length) {
        const cumulative = (previous.thermal?.cumulative ?? 0) + thermal.reduce((sum, event) => sum + event.allocation.intensity, 0);
        next.thermal = thermalState(previous, cumulative);
      }
      for (const { source, target, allocation, kind } of events) {
        let label = source.spatial || target.spatial ? "No defined spatial Application" : "No defined elemental application";
        if (kind === "thermal") label = next.thermal?.label ?? "Thermal influence recorded";
        if (kind === "kinetic") {
          const airflow = target.effect.element === "air";
          const material = targetsMaterialByFootprint(target.effect.element);
          const modeled = material || target.effect.element === "heat";
          const motion = modeled ? forceMovement(allocation.intensity, material ? "material" : "nonmaterial", target.mass, source.effect.balance) : undefined;
          const travel = modeled ? motion?.travel ?? 0 : movementDistance(source.effect.projection);
          next.kinetic = {
            travel: Math.max(next.kinetic?.travel ?? 0, travel),
            power: (next.kinetic?.power ?? 0) + allocation.power,
            intensity: (next.kinetic?.intensity ?? 0) + allocation.intensity,
            massUnknown: (next.kinetic?.massUnknown || material && !airflow && motion?.travel === undefined) || undefined,
            airflow: airflow || undefined,
            direction: "chosen at casting",
          };
          label = airflow ? "Directed airflow" : material && motion?.travel === undefined
            ? "Movement distance depends on target mass" : target.material ? `${target.material} redistributed` : "Directed movement";
        }
        if (kind === "refraction") {
          // Keep the established same-stage Color Spray compatibility rule.
          next.optical = { refracted: true, frozen: next.thermal?.water?.ice === 1 };
          label = next.optical.frozen ? "Light refracts through ice" : "Light refracts through water";
        }
        if (kind === "inheritance") {
          next.inherited = [...new Set([...(next.inherited ?? []), ...inheritedProperties(source)])];
          label = "Ward inherits transformed properties";
        }
        if (kind === "radiance") label = "Thermal influence applied to Light";
        const transformation: Transformation = { stage, sources: source.ids, targets: target.ids, kind: "application", status: kind ? "resolved" : "undefined", label };
        history.push(transformation);
        eventsTimeline.push({ ...transformation, source, before: target, after: kind ? next : undefined, visual: kind });
        resolvedApplications.push({ source, before: target, after: kind ? next : target, allocation, kind });
      }
      if (events.some(event => event.kind)) replace(next);
    }
  }
  const budgets = initial.filter(state => outgoing.some(edge => edge.a.id === state.ids[0]) ||
    allocations.some(allocation => allocation.contributions.some(entry => entry.source === state.ids[0]))).map(state => {
    const source = state.ids[0];
    const records = allocations.flatMap(record => record.contributions.filter(entry => entry.source === source)
      .map(entry => ({ power: entry.power, spent: record.spent })));
    const initial = transferablePower(state);
    const allocated = records.reduce((sum, record) => sum + record.power, 0);
    const spent = records.filter(record => record.spent).reduce((sum, record) => sum + record.power, 0);
    return { source, initial, allocated, spent, remaining: Math.max(0, initial - spent) };
  });
  const final = [...new Set(byId.values())];
  const remaining = final.filter(state => {
    const outgoingEvents = eventsTimeline.filter(event => event.kind === "application" &&
      event.sources.some(id => state.ids.includes(id)));
    if (!outgoingEvents.length || outgoingEvents.some(event => event.status === "undefined")) return true;
    const outgoingAllocations = allocations.filter(allocation => state.ids.includes(allocation.source));
    if (outgoingAllocations.some(allocation => !allocation.spent)) return true;
    const lastTransfer = Math.max(...outgoingEvents.map(event => event.stage));
    // A receiver updated in the same stage is a new output of the shared snapshot.
    if (eventsTimeline.some(event => event.after === state && event.stage >= lastTransfer)) return true;
    const contributions = outgoingAllocations.flatMap(allocation => allocation.contributions);
    const usedPower = contributions.reduce((sum, entry) => sum + entry.power, 0);
    const usedIntensity = contributions.reduce((sum, entry) => sum + Math.abs(entry.intensity), 0);
    return (usedPower === 0 && usedIntensity === 0) ||
      usedPower + 1e-9 < transferablePower(state) || usedIntensity + 1e-9 < Math.abs(transferableIntensity(state));
  });
  return { initial, events: eventsTimeline, final, remaining, transformations: history, allocations, budgets,
    applications: resolvedApplications, warnings: [...new Set(warnings)], edges };
}

export function forceSupport(resolution: ManifestationResolution) {
  const assigned = resolution.applications.flatMap(({ source, before, allocation }) => {
    if (source.effect.element !== "force" || !allocation.spent || allocation.intensity <= 0) return [];
    return [{ targetIds: before.ids, stage: allocation.stage, intensity: allocation.intensity, ...forceLiftingCapacity(allocation.intensity, source.effect.balance) }];
  });
  const spent = new Map<string, number>();
  for (const allocation of resolution.allocations) {
    if (!allocation.spent) continue;
    for (const contribution of allocation.contributions) {
      spent.set(contribution.source, (spent.get(contribution.source) ?? 0) + Math.abs(contribution.intensity));
    }
  }
  const available = resolution.final.flatMap(state => {
    if (state.effect.element !== "force" || state.interpretationStatus === "undefined") return [];
    const allocated = state.ids.reduce((total, id) => total + (spent.get(id) ?? 0), 0);
    const intensity = Math.max(0, allocated ? transferableIntensity(state) - allocated : state.intensity ?? 0);
    return intensity > 0 ? [{ ids: state.ids, intensity, ...forceLiftingCapacity(intensity, state.effect.balance) }] : [];
  });
  return { available, assigned };
}

/** The spatial readout and renderer use the same cells and positions. */
export function manifestationFootprint<T extends ElementEffect>(states: readonly ResolvedManifestation<T>[]) {
  const footprints = states.filter(state => !state.effect.warnings.length).map(state => {
    const travel = state.kinetic?.travel ?? (states.length === 1 && state.effect.element === "force" &&
      state.interpretationStatus === "resolved" && state.effect.energy !== 0 ? movementDistance(state.effect.projection) : 0);
    return { state, cells: state.coverage.cells, origin: state.range, travel, column: (state.range + travel) / DISPLACEMENT_FEET };
  });
  const cells = new Set(footprints.flatMap(({ cells, column }) => cells.map(({ q, r }) => `${q + column}:${r}`)));
  return { footprints, hexCount: cells.size, range: Math.max(0, ...footprints.map(({ origin, travel }) => origin + travel)) };
}

export type ManifestationResolution = ReturnType<typeof resolveManifestationStates>;

export type UnresolvedInteraction = {
  kind: "application" | "synthesis";
  stage: number;
  sources: string[];
  targets: string[];
  reason: string;
};

export function unresolvedInteractions(resolution: ManifestationResolution): UnresolvedInteraction[] {
  return resolution.transformations.flatMap(event => event.status === "undefined"
    ? [{ kind: event.kind, stage: event.stage, sources: event.sources, targets: event.targets, reason: event.label }] : []);
}

function inheritedProperties(state: ResolvedManifestation) {
  return [state.material, state.thermal?.label, state.optical?.refracted ? "Refracted light" : undefined, ...(state.inherited ?? [])]
    .filter((value): value is string => Boolean(value));
}

function applicationKind(source: ResolvedManifestation, target: ResolvedManifestation) {
  if (source.interpretationStatus === "undefined" || target.interpretationStatus === "undefined") return undefined;
  const a = source.effect.element;
  const b = target.effect.element;
  if (a === "heat" && (target.quantity ?? 0) > 0) return "thermal";
  if (a === "force" && source.effect.energy !== 0 && (target.quantity === undefined || target.quantity > 0) &&
      (targetsMaterialByFootprint(b) || b === "heat" || b === "light" || b === "ward" && target.spread >= 0)) return "kinetic";
  if (a === "light" && source.effect.energy > 0 && b === "water" && (target.quantity ?? 0) > 0) return "refraction";
  if (a === "heat" && b === "light") return "radiance";
  if (b === "ward" && (source.optical || source.thermal || source.inherited?.length)) return "inheritance";
  return undefined;
}

export type ContinuationPlan = {
  periodSeconds: number;
  applications: {
    source: string;
    target: string;
    stage: number;
    kind: "thermal" | "kinetic";
    intensity: number;
    travel?: number;
  }[];
};

export function continuationPlan(resolution: ManifestationResolution, mode: TemporalMode = "continuation"): ContinuationPlan {
  const period = mode === "persistence" ? balanceValue("temporal.applicationSeconds", resolution.initial[0]?.effect.balance) : SECONDS_PER_ROUND;
  const applications = resolution.applications.flatMap(({ kind, allocation, before, source }): ContinuationPlan["applications"] => {
    if (!allocation.spent || allocation.intensity === 0) return [];
    const material = targetsMaterialByFootprint(before.effect.element);
    if (mode === "continuation" && kind === "thermal" && before.effect.element === "water") {
      return [{ ...allocation, kind }];
    }
    if (kind === "kinetic") {
      const modeled = material || before.effect.element === "heat";
      const travel = before.effect.element === "air" ? undefined : modeled
        ? forceMovement(allocation.intensity, material ? "material" : "nonmaterial", before.mass, source.effect.balance).travel
        : movementDistance(source.effect.projection);
      return [{ ...allocation, kind, travel }];
    }
    return [];
  }).map(({ source, target, stage, kind, intensity, travel }) => ({ source, target, stage, kind, intensity, travel }));
  return { periodSeconds: Number.isFinite(period) && period >= 1 ? period : SECONDS_PER_ROUND, applications };
}

/** Reuse the resolved allocation each period. Creation totals are tracked separately. */
export function continuedManifestations<T extends ElementEffect>(states: readonly ResolvedManifestation<T>[], plan: ContinuationPlan,
  completed: number, mode: TemporalMode = "continuation") {
  return states.map(state => {
    const applications = plan.applications.filter(application => state.ids.includes(application.target));
    if (!applications.length) return state;
    const next = { ...state };
    const heat = applications.filter(application => application.kind === "thermal");
    if (heat.length && mode === "continuation") {
      const influence = heat.reduce((sum, application) => sum + application.intensity, 0);
      const retained = (state.thermal?.cumulative ?? influence) - influence;
      next.thermal = retained === 0 && completed === 0
        ? undefined : thermalState(state, retained + influence * Math.min(1, completed));
      if (next.optical) next.optical = { ...next.optical, frozen: next.thermal?.water?.ice === 1 };
    }
    const motion = applications.filter(application => application.kind === "kinetic");
    if (motion.length && next.kinetic) {
      const step = Math.max(0, ...motion.map(application => application.travel ?? 0));
      const periods = mode === "persistence" ? completed : Math.min(1, completed);
      next.kinetic = { ...next.kinetic, travel: Math.max(0, next.kinetic.travel - step) + continuedTravel(step, periods) };
    }
    return next;
  });
}
