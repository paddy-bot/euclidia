import { useEffect, useState } from "react";
import CalculationPresentation from "./CalculationPresentation";
import SpellPreview from "./SpellPreview";
import { fmtInk } from "../engine/ink";
import { importLocalProposal, importLocalReview, loadLocalResearch, saveLocalProposal } from "../engine/localResearch";
import {
  createProposal, proposalPacket, researchStatuses, reviewResponse,
  type ResearchEdit, type ResearchEvidence, type ResearchProposal, type ResearchRecord, type ResearchText,
} from "../engine/research";
import { browserLibraryStorage, readPublishedDiscovery, readResearch, updateResearch } from "../engine/runeRegistryClient";
import { applyLibraryImport, parseLibrary, planLibraryImport } from "../engine/libraryTransfer";
import { bindSpell } from "../engine/runeDependencies";
import { loadRunes } from "../engine/runes";
import type { RegisteredSpell } from "../engine/spellRecognition";

function download(name: string, data: unknown) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function ResearchFile({ label, onRead, disabled }: { label: string; onRead: (packet: unknown) => void | Promise<void>; disabled?: boolean }) {
  const [error, setError] = useState("");
  return <div>
    <label className="file-control">{label} <input type="file" accept=".json,application/json" disabled={disabled} onChange={async event => {
      const file = event.currentTarget.files?.[0];
      event.currentTarget.value = "";
      if (!file) return;
      try {
        setError("");
        if (file.size > 8 * 1024 * 1024) throw new Error("The research file is too large.");
        await onRead(JSON.parse(await file.text()));
      } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not import research."); }
    }} /></label>
    {error && <p role="alert">{error}</p>}
  </div>;
}

export function ProposalEditor({ evidence, character, previous, onSaved, onCancel }: {
  evidence: ResearchEvidence; character: string; previous?: ResearchProposal;
  onSaved: (proposal: ResearchProposal) => void; onCancel: () => void;
}) {
  const [fields, setFields] = useState<ResearchText>(previous ?? { name: "", manifestation: "", justification: "", notes: "", character });
  const [error, setError] = useState("");
  return <form className="registry-editor research-form" onSubmit={event => {
    event.preventDefault();
    try {
      const proposal = createProposal(fields, evidence, previous);
      saveLocalProposal(proposal);
      onSaved(proposal);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not save proposal."); }
  }}>
    <h3>{previous ? "Revise research" : "Propose Research"}</h3>
    <p>The inscription and calculations are attached. Submitting a proposal spends no ink.</p>
    <label>Proposed spell name<input required maxLength={160} value={fields.name} onChange={event => setFields({ ...fields, name: event.target.value })} /></label>
    <label>Proposed manifestation<textarea required value={fields.manifestation} onChange={event => setFields({ ...fields, manifestation: event.target.value })} /></label>
    <label>Theoretical justification<textarea required value={fields.justification} onChange={event => setFields({ ...fields, justification: event.target.value })} /></label>
    <label>Additional research notes<textarea value={fields.notes} onChange={event => setFields({ ...fields, notes: event.target.value })} /></label>
    <label>Discovering character<input required maxLength={200} value={fields.character} onChange={event => setFields({ ...fields, character: event.target.value })} /></label>
    <div className="registry-editor-actions"><button type="submit">Save Proposal</button><button type="button" onClick={onCancel}>Cancel</button></div>
    {error && <p role="alert">{error}</p>}
  </form>;
}

function Evidence({ proposal }: { proposal: ResearchProposal }) {
  const { evidence } = proposal;
  return <>
    <SpellPreview drawing={evidence.inscription} />
    <p>{evidence.material?.name ?? "No material selected"} · {fmtInk(evidence.ink)} ink · Submitted {new Date(proposal.submittedAt).toLocaleDateString()}</p>
    <dl className="manifestation-summary">
      <dt>Discovering character</dt><dd>{proposal.character}</dd>
      <dt>Proposed manifestation</dt><dd>{proposal.manifestation}</dd>
      <dt>Theoretical justification</dt><dd>{proposal.justification}</dd>
      {proposal.notes && <><dt>Research notes</dt><dd>{proposal.notes}</dd></>}
    </dl>
    <details><summary>Established manifestations</summary>
      {evidence.established.map((result, index) => <section key={index}>
        <p>{result.description}</p>
        <dl className="manifestation-summary">{Object.entries(result.properties)
          .filter(([, value]) => typeof value === "number" || typeof value === "string")
          .map(([key, value]) => <div className="research-fact" key={key}>
            <dt>{key.replace(/([A-Z])/g, " $1")}</dt><dd>{String(value)}</dd>
          </div>)}</dl>
      </section>)}
    </details>
    <details><summary>Rune placements and settings snapshot</summary>
      <pre>{JSON.stringify({ placements: evidence.placements, material: evidence.material, settings: evidence.settings }, null, 2)}</pre>
    </details>
    {!!evidence.unresolved.length && <details open><summary>Unresolved interactions</summary>
      <ul>{evidence.unresolved.map((item, index) => <li key={index}>
        Stage {item.stage} · {item.kind} · {item.sources.join(", ")} → {item.targets.join(", ")} · {item.reason}
      </li>)}</ul>
    </details>}
    <details><summary>Submitted mathematical analysis</summary>
      {evidence.analysis.sections.map((section, index) => <section key={index}>
        <h4>{section.title}</h4><CalculationPresentation entries={section.entries} />
      </section>)}
      <p>Interpreter {evidence.interpreterVersion} · Settings {evidence.settingsVersion}</p>
    </details>
  </>;
}

function GMReview({ record, busy, onReview, onRegister, onExport }: {
  record: ResearchRecord; busy: boolean; onReview: (edit: ResearchEdit) => void;
  onRegister: () => void; onExport: () => void;
}) {
  const [edit, setEdit] = useState(record.review);
  const [discoverers, setDiscoverers] = useState(record.review.discoverers.join(", "));
  return <article className="research-review">
    <section className="library-group research-evidence"><h3>{record.proposal.name} · {record.review.status}</h3>
    <Evidence proposal={record.proposal} /></section>
    <section className="library-group"><form className="registry-editor research-form" onSubmit={event => {
      event.preventDefault();
      onReview({ ...edit, discoverers: discoverers.split(",").map(name => name.trim()).filter(Boolean) });
    }}>
      <label>Status<select value={edit.status} disabled={!!record.spellId}
        onChange={event => setEdit({ ...edit, status: researchStatuses.find(item => item === event.target.value) ?? "Pending" })}>
        {researchStatuses.map(item => <option key={item}>{item}</option>)}
      </select></label>
      <label>Feedback to the player<textarea value={edit.feedback} onChange={event => setEdit({ ...edit, feedback: event.target.value })} /></label>
      <label>Approved interpretation<textarea value={edit.interpretation} onChange={event => setEdit({ ...edit, interpretation: event.target.value })} /></label>
      <label>Private GM notes<textarea value={edit.gmNotes} onChange={event => setEdit({ ...edit, gmNotes: event.target.value })} /></label>
      {edit.status === "Approved" && <>
        <label>Discovering characters (comma-separated)<input value={discoverers} onChange={event => setDiscoverers(event.target.value)} /></label>
        <label>Discovery date<input type="date" value={edit.discoveryDate.slice(0, 10)} onChange={event => setEdit({ ...edit, discoveryDate: event.target.value })} /></label>
        <label className="registry-check"><input type="checkbox" checked={edit.published} onChange={event => setEdit({ ...edit, published: event.target.checked })} /> Publish the registered discovery</label>
      </>}
      <p>Approval applies to this inscription’s interpretation. General laws remain separate.</p>
      <button type="submit" disabled={busy}>Save Review</button>
    </form>
    <div className="registry-editor-actions">
      <button type="button" disabled={busy} onClick={onExport}>Export Saved Review</button>
      {record.review.status === "Approved" && !record.spellId && <button type="button" disabled={busy} onClick={onRegister}>Register Approved Spell</button>}
      {record.spellId && <small>Registered discovery</small>}
    </div>
    {!!record.history.length && <details><summary>Research history</summary>
      {record.history.map((item, index) => <section key={index}>
        <h4>Revision {item.proposal.revision} · {item.review.status}</h4>
        <p>{item.proposal.manifestation}</p><p>{item.proposal.justification}</p>
        {item.proposal.notes && <p>{item.proposal.notes}</p>}
        {item.review.feedback && <p>{item.review.feedback}</p>}
        {item.review.gmNotes && <p>Private GM notes · {item.review.gmNotes}</p>}
      </section>)}
    </details>}
    </section>
  </article>;
}

export function GMResearchProposals() {
  const [records, setRecords] = useState<ResearchRecord[]>([]);
  const [selected, setSelected] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const filtered = records.filter(item =>
    (!status || item.review.status === status) &&
    `${item.proposal.name} ${item.proposal.character}`.toLowerCase().includes(query.trim().toLowerCase()));

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const record = filtered.find(item => item.proposal.id === selected);
  const report = (cause: unknown) => setError(cause instanceof Error ? cause.message : "Research could not be updated.");
  useEffect(() => { void readResearch().then(setRecords, report); }, []);
  async function run(operation: () => Promise<void>) {
    setBusy(true);
    setError("");
    try { await operation(); } catch (cause) { report(cause); } finally { setBusy(false); }
  }
  return <section className="research-page">
    <h2>Research Proposals</h2>
    <ResearchFile label="Import proposal" disabled={busy} onRead={packet => run(async () => setRecords(await updateResearch({ action: "import", packet })))} />
    {error && <p role="alert">{error}</p>}
    <div className="research-columns">
      <div className="library-group">
        <label>Search proposals<input type="search" value={query} onChange={event => setQuery(event.target.value)} /></label>
        <label>Status<select value={status} onChange={event => setStatus(event.target.value)}>
          <option value="">All statuses</option>{researchStatuses.map(item => <option key={item}>{item}</option>)}
        </select></label>
        {!filtered.length && <p>{records.length ? "No matching proposals." : "No research proposals yet."}</p>}
        {filtered.map(({ proposal, review }) => <button className="research-list-entry" key={proposal.id}
          type="button" aria-pressed={proposal.id === selected} onClick={() => setSelected(proposal.id)}>
          <strong>{proposal.name}</strong><small>{proposal.character} / {review.status}</small>
          <time dateTime={proposal.submittedAt}>{new Date(proposal.submittedAt).toLocaleDateString()}</time>
        </button>)}
      </div>
      {record && <GMReview key={`${record.proposal.id}:${record.version}`} record={record} busy={busy}
        onReview={edit => void run(async () => setRecords(await updateResearch({ action: "review", id: selected, version: record.version, edit })))}
        onRegister={() => void run(async () => setRecords(await updateResearch({ action: "register", id: selected, version: record.version })))}
        onExport={() => void run(async () => {
          const spell = record.spellId && record.review.published ? await readPublishedDiscovery(record.spellId) : undefined;
          download(`${record.proposal.id}-review.json`, reviewResponse(record, spell));
        })} />}
    </div>
  </section>;
}

export function PlayerResearchJournal() {
  const [entries, setEntries] = useState(loadLocalResearch);
  const [revision, setRevision] = useState("");
  const [notice, setNotice] = useState("");
  function importDiscovery(spell: RegisteredSpell) {
    try {
      if (!bindSpell(spell, loadRunes().filter(rune => rune.active)).complete)
        throw new Error("Discover the required runes before importing this spell.");
      const incoming = parseLibrary(JSON.stringify({
        format: "euclidia-magical-library", coordinateSystem: "polar", schemaVersion: 1, kind: "spells", spells: [spell], runes: [],
      }));
      applyLibraryImport(browserLibraryStorage, planLibraryImport(browserLibraryStorage, incoming, "player"));
      setNotice("Discovery imported as a spell reference.");
    } catch (cause) { setNotice(cause instanceof Error ? cause.message : "Discovery could not be imported."); }
  }
  return <section className="research-page">
    <h2>Research Journal</h2>
    <div className="registry-editor-actions"><ResearchFile label="Import proposal copy" onRead={packet => { setEntries(importLocalProposal(packet)); setNotice("Proposal copy imported."); }} />
    <ResearchFile label="Import GM review" onRead={packet => { setEntries(importLocalReview(packet)); setNotice("Review imported."); }} /></div>
    {notice && <p role="status">{notice}</p>}
    {!entries.length && <p>Propose research from the Lab’s Manifestation panel.</p>}
    {entries.map(({ proposal, response }) => <article className="library-group" key={proposal.id}>
      <div className="research-journal-entry"><SpellPreview drawing={proposal.evidence.inscription} thumbnail />
        <div><h3>{proposal.name} / {response?.status ?? "Pending"}</h3>
          <p>{proposal.character} / Revision {proposal.revision} / <time dateTime={proposal.submittedAt}>{new Date(proposal.submittedAt).toLocaleDateString()}</time></p>
          <p>{proposal.manifestation}</p></div>
      </div>
      <details><summary>Submitted inscription and analysis</summary><Evidence proposal={proposal} /></details>
      {response?.feedback && <p>GM feedback · {response.feedback}</p>}
      {response?.interpretation && <p>Reviewed interpretation · {response.interpretation}</p>}
      <div className="registry-editor-actions">
        <button type="button" onClick={() => download(`${proposal.id}-proposal.json`, proposalPacket(proposal))}>Export Proposal</button>
        {response?.status === "Revision Requested" && <button type="button" onClick={() => setRevision(proposal.id)}>Revise Proposal</button>}
        {response?.discovery && <button type="button" onClick={() => importDiscovery(response.discovery!)}>Import Published Discovery</button>}
      </div>
      {revision === proposal.id && <ProposalEditor evidence={proposal.evidence} character={proposal.character} previous={proposal}
        onSaved={() => { setEntries(loadLocalResearch()); setRevision(""); }} onCancel={() => setRevision("")} />}
    </article>)}
  </section>;
}
