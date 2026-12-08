import { approvePlayerRuneImports, browserLibraryStorage, isPermanentLibrary, writeSavedLibraries, RUNE_STORAGE_KEY } from "../engine/runeRegistryClient";
﻿import { useRef, useState, type ReactNode, type ChangeEvent } from "react";
import ConfirmDialog from "./ConfirmDialog";
import {
  applyLibraryImport, exportLibrary, parseLibrary, planLibraryImport, planSpellDescriptionUpdate,
  type LibraryKind, type SigilScope,
} from "../engine/libraryTransfer";

type Props = {
  heading: string;
  headingAction?: ReactNode;
  kind: Exclude<LibraryKind, "all">;
  scope?: SigilScope;
  combined?: boolean;
  importOnly?: boolean;
  bookId?: string;
  canExport?: boolean;
  onImport: () => void;
};

const labels = { runes: "Runes", sigils: "Sigils", spells: "Spells", books: "Books" };

export default function LibraryTransfer({ heading, headingAction, kind, scope, combined = false, importOnly = false, bookId, canExport = true, onImport }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<ReturnType<typeof planLibraryImport> | null>(null);
  const [descriptionUpdate, setDescriptionUpdate] = useState<ReturnType<typeof planSpellDescriptionUpdate>>();
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [reading, setReading] = useState(false);
  const playerLibrary = kind === "sigils" && scope === "player";

  function reportError(cause: unknown) {
    setError(cause instanceof Error ? cause.message : "The library transfer could not be completed.");
  }

  function download(selection: LibraryKind) {
    setMessage("");
    setError("");
    try {
      const library = exportLibrary(browserLibraryStorage, selection, scope, bookId);
      const blob = new Blob([JSON.stringify(library, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      const bookName = bookId && library.books?.[0]?.name.trim().replace(/[^\p{L}\p{N}]+/gu, "-").toLowerCase();
      link.download = `euclidia-${bookName || (selection === "all" ? "magical-libraries" : selection)}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (cause) { reportError(cause); }
  }

  async function read(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!selected) return;
    setReading(true);
    setError("");
    setMessage("");
    try {
      const library = parseLibrary(await selected.text());
      if (library.kind !== kind && !playerLibrary && !(combined && library.kind === "all")) {
        throw new Error(`Choose a ${labels[kind].toLowerCase()} library file${combined ? " or a combined library file" : ""}.`);
      }
      let plan;
      try {
        plan = planLibraryImport(browserLibraryStorage, scope === "player" && library.runes.length ? { ...library, runes: await approvePlayerRuneImports(library.runes) } : library, scope);
      } catch (cause) {
        const update = kind === "spells" && scope !== "player" ? planSpellDescriptionUpdate(browserLibraryStorage, library) : undefined;
        if (!update) throw cause;
        setDescriptionUpdate(update);
        return;
      }
      if (!plan.changes.length) {
        setMessage(plan.summary.length ? "Every record in this file is already present." : "This file contains no records.");
        return;
      }
      setPending(plan);
    } catch (cause) { reportError(cause); }
    finally { setReading(false); }
  }

  async function merge() {
    if (!pending) return;
    setPending(null);
    try {
      const runeChange = pending.changes.find(change => change.key === RUNE_STORAGE_KEY);
      const permanentChanges = pending.changes.filter(change => isPermanentLibrary(change.key));
      const localChanges = pending.changes.filter(change => change.key !== RUNE_STORAGE_KEY && !isPermanentLibrary(change.key));
      if ([...pending.snapshots].some(([key, value]) => browserLibraryStorage.getItem(key) !== value)) {
        throw new Error("A library changed after the preview. Select the file again to review the merge.");
      }
      applyLibraryImport(browserLibraryStorage, { ...pending, changes: localChanges });
      try {
        await writeSavedLibraries(permanentChanges, runeChange ? JSON.parse(runeChange.after) : undefined);
      } catch (cause) {
        for (const change of localChanges.reverse()) {
          if (browserLibraryStorage.getItem(change.key) !== change.after) continue;
          if (change.before === null) browserLibraryStorage.removeItem(change.key);
          else browserLibraryStorage.setItem(change.key, change.before);
        }
        throw cause;
      }
      onImport();
      setMessage(pending.summary.map(row => `${row.label}: ${row.added} added, ${row.identical} already present.${row.updated ? ` ${row.updated} updated.` : ""}`).join(" "));
    } catch (cause) { reportError(cause); }
  }

  async function updateDescriptions() {
    if (!descriptionUpdate) return;
    setDescriptionUpdate(undefined);
    try {
      if ([...descriptionUpdate.snapshots].some(([key, value]) => browserLibraryStorage.getItem(key) !== value)) {
        throw new Error("The spell library changed. Select the file again to review the update.");
      }
      await writeSavedLibraries(descriptionUpdate.changes);
      onImport();
      setMessage(`${descriptionUpdate.descriptions.length} spell descriptions updated.`);
    } catch (cause) { reportError(cause); }
  }

  const importLabel = playerLibrary ? "Import Magical Library" : `Import ${labels[kind]}${combined ? " or All Libraries" : ""}`;
  const exportLabel = bookId ? "Export selected spellbook" : `Export ${labels[kind]}`;

  return <div className="library-transfer">
    <div className="section-heading library-transfer-heading">
      <h2>{heading}</h2>
      <div className="library-transfer-actions">
        {headingAction}
        <input ref={input} type="file" accept=".json,application/json" hidden onChange={read} />
        <button type="button" title={importLabel} aria-label={importLabel} disabled={reading} onClick={() => input.current?.click()}>
          <TransferIcon direction="import" />
        </button>
        {!importOnly && <button type="button" title={exportLabel} aria-label={exportLabel} disabled={!canExport} onClick={() => download(kind)}>
          <TransferIcon direction="export" />
        </button>}
        {combined && !importOnly && <button type="button" title="Export All Libraries" aria-label="Export All Libraries" onClick={() => download("all")}>
          <TransferIcon direction="export" combined />
        </button>}
      </div>
    </div>
    {message && <p role="status">{message}</p>}
    {error && <p role="alert">{error}</p>}
    {descriptionUpdate && <ConfirmDialog title="Update spell descriptions?" confirmLabel="Update Descriptions"
      onCancel={() => setDescriptionUpdate(undefined)} onConfirm={updateDescriptions}>
      <p>Review the updated descriptions for these matching spells.</p>
      {descriptionUpdate.descriptions.map(({ name, description }) =>
        <details key={name}><summary>{name}</summary><p style={{ whiteSpace: "pre-wrap" }}>{description}</p></details>)}
    </ConfirmDialog>}
    {pending && <ConfirmDialog title="Merge magical library?" confirmLabel="Merge" onCancel={() => setPending(null)} onConfirm={merge}>
      <table className="library-merge-summary">
        <thead><tr><th scope="col">Library</th><th scope="col">New</th><th scope="col">Already present</th>
          {pending.summary.some(row => row.updated) && <th scope="col">Updated</th>}</tr></thead>
        <tbody>{pending.summary.map(row => (
          <tr key={row.label}>
            <th scope="row">{row.label}</th>
            <td>{row.added}</td>
            <td>{row.identical}</td>
            {pending.summary.some(row => row.updated) && <td>{row.updated ?? 0}</td>}
          </tr>
        ))}</tbody>
      </table>
    </ConfirmDialog>}
  </div>;
}

export function TransferIcon({ direction, combined }: { direction: "import" | "export"; combined?: boolean }) {
  return <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 14v5h16v-5" />
    <path d={direction === "import" ? "M12 3v12m-4-4 4 4 4-4" : "M12 15V3m-4 4 4-4 4 4"} />
    {combined && <path d="M6 22h12" />}
  </svg>;
}
