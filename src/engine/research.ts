import type { TheoryTrace } from "./calculationBreakdown";
import type { Inscription } from "./inscription";
import { validateInscription, validateRegisteredSpell } from "./libraryTransfer";
import type { RegisteredSpell } from "./spellRecognition";
import type { UnresolvedInteraction } from "./manifestationState";

export const researchStatuses = ["Pending", "Under Review", "Revision Requested", "Approved", "Rejected"] as const;
export type ResearchStatus = typeof researchStatuses[number];
export const researchKey = "euclidia.research.v1";

export type ResearchEvidence = {
  inscription: Inscription;
  placements: Record<string, { runeId: string; strokeIndices: number[]; rotation: number; radialShift: number }[]>;
  material: { id: string; name: string; profile?: unknown } | null;
  ink: number;
  analysis: TheoryTrace;
  established: { ids: string[]; description: string; properties: object }[];
  unresolved: UnresolvedInteraction[];
  interpreterVersion: string;
  settingsVersion: string;
  settings: object;
};
export type ResearchText = { name: string; manifestation: string; justification: string; notes: string; character: string };
export type ResearchProposal = ResearchText & { id: string; submittedAt: string; revision: number; evidence: ResearchEvidence };
export type ResearchReview = {
  status: ResearchStatus; feedback: string; interpretation: string; gmNotes: string;
  discoverers: string[]; discoveryDate: string; published: boolean; reviewedAt: string;
};
export type ResearchRecord = {
  proposal: ResearchProposal; version: number; review: ResearchReview;
  history: { proposal: ResearchProposal; review: ResearchReview }[];
  spellId?: string;
};
export type ReviewResponse = {
  format: "euclidia-research-review"; schemaVersion: 1; id: string; proposalRevision: number; version: number;
  status: ResearchStatus; feedback: string; interpretation: string; discovery?: RegisteredSpell;
};
export type ResearchEdit = Pick<ResearchReview, "status" | "feedback" | "interpretation" | "gmNotes" | "discoverers" | "discoveryDate" | "published">;
export type ResearchAction =
  | { action: "import"; packet: unknown }
  | { action: "review"; id: string; version: number; edit: ResearchEdit }
  | { action: "register"; id: string; version: number };

function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid research record.");
  return value as Record<string, unknown>;
}
function text(value: unknown, required = false, limit = 16000): string {
  if (typeof value !== "string" || (required && !value.trim()) || value.length > limit) throw new Error("Invalid or missing research text.");
  return value.trim();
}
function version(value: unknown): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 1) throw new Error("Invalid research revision.");
  return value;
}
function date(value: unknown) {
  const stamp = text(value, true, 64);
  if (!Number.isFinite(Date.parse(stamp))) throw new Error("Invalid research date.");
  return stamp;
}
function status(value: unknown): ResearchStatus {
  const result = researchStatuses.find(item => item === value);
  if (!result) throw new Error("Invalid research status.");
  return result;
}

export function proposalPacket(proposal: ResearchProposal) {
  return { format: "euclidia-research-proposal", schemaVersion: 1, proposal } as const;
}

export function parseProposalPacket(packet: unknown): ResearchProposal {
  const envelope = object(packet);
  if (envelope.format !== "euclidia-research-proposal" || envelope.schemaVersion !== 1) throw new Error("Choose a Euclidia research proposal file.");
  const proposal = object(envelope.proposal);
  const evidence = object(proposal.evidence);
  const inscription = validateInscription(evidence.inscription, "research inscription");
  if (!inscription.parts.length || typeof evidence.ink !== "number" || !Number.isFinite(evidence.ink) || evidence.ink < 0)
    throw new Error("Research requires an inscription and valid ink calculation.");
  const analysis = object(evidence.analysis);
  const placements = object(evidence.placements);
  const matches = Object.fromEntries(inscription.parts.map(part => {
    const runes = placements[part.id];
    if (!Array.isArray(runes) || !runes.length) throw new Error("Research requires recognized sigil placements.");
    return [part.id, runes.map(entry => {
      const item = object(entry);
      const indices = item.strokeIndices;
      if (!Array.isArray(indices) || indices.some(index => !Number.isInteger(index) || index < 0 || index >= part.sigil.strokes.length) ||
          typeof item.rotation !== "number" || !Number.isFinite(item.rotation) ||
          typeof item.radialShift !== "number" || !Number.isFinite(item.radialShift)) throw new Error("Invalid rune placement.");
      return { runeId: text(item.runeId, true, 200), strokeIndices: indices as number[], rotation: item.rotation, radialShift: item.radialShift };
    })];
  }));
  const sections = analysis.sections;
  if (!Array.isArray(sections) || !Array.isArray(evidence.established) || !Array.isArray(evidence.unresolved))
    throw new Error("Invalid research evidence.");
  const checkedSections: TheoryTrace["sections"] = sections.map(raw => {
    const section = object(raw);
    if (!Array.isArray(section.entries)) throw new Error("Invalid research calculations.");
    return { title: text(section.title), entries: section.entries.map(value => {
      const entry = object(value);
      if (typeof entry.result !== "string" && (typeof entry.result !== "number" || !Number.isFinite(entry.result))) throw new Error("Invalid research result.");
      return { label: text(entry.label), expression: text(entry.expression), substitution: text(entry.substitution),
        result: entry.result, ...(entry.unit === undefined ? {} : { unit: text(entry.unit) }),
        ...(entry.latex === undefined ? {} : { latex: text(entry.latex) }),
        ...(entry.substitutionLatex === undefined ? {} : { substitutionLatex: text(entry.substitutionLatex) }) };
    }) };
  });
  const partIds = new Set(inscription.parts.map(part => part.id));
  const ids = (value: unknown) => {
    if (!Array.isArray(value) || !value.every(id => partIds.has(id))) throw new Error("Unknown research sigil.");
    return value as string[];
  };
  const material = evidence.material === null ? null : object(evidence.material);
  return {
    id: text(proposal.id, true, 100), submittedAt: date(proposal.submittedAt), revision: version(proposal.revision),
    name: text(proposal.name, true, 160), manifestation: text(proposal.manifestation, true),
    justification: text(proposal.justification, true), notes: text(proposal.notes), character: text(proposal.character, true, 200),
    evidence: {
      inscription, placements: matches,
      ink: evidence.ink, material: material && { id: text(material.id, true), name: text(material.name, true), profile: material.profile },
      analysis: { title: text(analysis.title), sections: checkedSections },
      established: evidence.established.map(value => {
        const item = object(value);
        return { ids: ids(item.ids), description: text(item.description), properties: object(item.properties) };
      }),
      unresolved: evidence.unresolved.map(value => {
        const item = object(value);
        if (item.kind !== "synthesis" && item.kind !== "application") throw new Error("Invalid unresolved interaction.");
        return { kind: item.kind, stage: version(item.stage), sources: ids(item.sources), targets: ids(item.targets), reason: text(item.reason) };
      }),
      interpreterVersion: text(evidence.interpreterVersion, true), settingsVersion: text(evidence.settingsVersion, true), settings: object(evidence.settings),
    },
  };
}

export function createProposal(fields: ResearchText, evidence: ResearchEvidence, previous?: ResearchProposal) {
  return parseProposalPacket(proposalPacket({ ...fields, evidence, id: previous?.id ?? crypto.randomUUID(),
    submittedAt: previous?.submittedAt ?? new Date().toISOString(), revision: (previous?.revision ?? 0) + 1 }));
}

export function importProposal(existing: ResearchRecord | undefined, packet: unknown): ResearchRecord {
  const proposal = parseProposalPacket(packet);
  if (existing) {
    if (JSON.stringify(existing.proposal) === JSON.stringify(proposal) ||
        existing.history.some(item => JSON.stringify(item.proposal) === JSON.stringify(proposal))) return existing;
    if (existing.review.status !== "Revision Requested" || proposal.revision !== existing.proposal.revision + 1 ||
        proposal.submittedAt !== existing.proposal.submittedAt || JSON.stringify(proposal.evidence) !== JSON.stringify(existing.proposal.evidence))
      throw new Error("Proposal ID already exists. Only a requested revision of the same inscription can replace it.");
    return { ...existing, proposal, version: existing.version + 1,
      review: { ...existing.review, status: "Pending", published: false },
      history: [...existing.history, { proposal: existing.proposal, review: existing.review }] };
  }
  if (proposal.revision !== 1) throw new Error("Import the original submission before a revision.");
  return { proposal, version: 1, history: [], review: {
    status: "Pending", feedback: "", interpretation: proposal.manifestation, gmNotes: "", discoverers: [proposal.character],
    discoveryDate: "", published: false, reviewedAt: "",
  } };
}

export function reviewResearch(record: ResearchRecord, input: unknown, now = new Date().toISOString()): ResearchRecord {
  const edit = object(input);
  const next = status(edit.status);
  if (record.spellId && next !== "Approved") throw new Error("A registered discovery must remain approved.");
  if (!Array.isArray(edit.discoverers) || !edit.discoverers.length || edit.discoverers.length > 30) throw new Error("Enter at least one discovering character.");
  const review: ResearchReview = {
    status: next, feedback: text(edit.feedback), interpretation: text(edit.interpretation, next === "Approved"),
    gmNotes: text(edit.gmNotes), discoverers: edit.discoverers.map(name => text(name, true, 200)),
    discoveryDate: next === "Approved" ? date(edit.discoveryDate || now) : record.review.discoveryDate,
    reviewedAt: now, published: next === "Approved" && edit.published === true,
  };
  return { ...record, version: record.version + 1, review,
    history: [...record.history, { proposal: record.proposal, review: record.review }] };
}

export function discoverySpell(record: ResearchRecord, id: string): RegisteredSpell {
  if (record.review.status !== "Approved") throw new Error("Approve the interpretation before registering the spell.");
  const { proposal, review } = record;
  const original = proposal.evidence.inscription;
  const inscription = { ...original, parts: original.parts.map(part => ({
    ...part, sigil: { diameter: part.sigil.diameter, strokes: part.sigil.strokes,
      ...("temporalIndex" in part.sigil && { temporalIndex: part.sigil.temporalIndex }) },
  })) };
  return { id, name: proposal.name, inscription, description: review.interpretation,
    source: "player", rules: [], active: true, private: !review.published,
    discovery: { proposalId: proposal.id, discoverers: review.discoverers, date: review.discoveryDate, interpretation: review.interpretation } };
}

export function reviewResponse(record: ResearchRecord, publishedSpell?: RegisteredSpell): ReviewResponse {
  return { format: "euclidia-research-review", schemaVersion: 1, id: record.proposal.id,
    proposalRevision: record.proposal.revision, version: record.version, status: record.review.status,
    feedback: record.review.feedback, interpretation: record.review.interpretation,
    ...(record.review.published && publishedSpell && !publishedSpell.private && publishedSpell.active
      ? { discovery: validateRegisteredSpell(publishedSpell, "published discovery") } : {}) };
}

export function parseReviewResponse(packet: unknown): ReviewResponse {
  const value = object(packet);
  if (value.format !== "euclidia-research-review" || value.schemaVersion !== 1) throw new Error("Choose a Euclidia review response file.");
  const id = text(value.id, true, 100);
  const next = status(value.status);
  const discovery = value.discovery === undefined ? undefined : validateRegisteredSpell(value.discovery, "discovery");
  if (discovery && (next !== "Approved" || discovery.private || !discovery.active || discovery.discovery?.proposalId !== id))
    throw new Error("This file does not contain a published discovery for the proposal.");
  return { format: "euclidia-research-review", schemaVersion: 1, id,
    proposalRevision: version(value.proposalRevision), version: version(value.version), status: next,
    feedback: text(value.feedback), interpretation: text(value.interpretation), ...(discovery && { discovery }) };
}
