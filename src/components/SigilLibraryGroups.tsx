import { useState, type DragEvent, type ReactNode } from "react";
import type { Rune } from "../engine/runes";
import type { RecognitionResult } from "../engine/recognition";
import type { SigilScope } from "../engine/libraryTransfer";
import LibraryTransfer from "./LibraryTransfer";

type Location = { kind: "root" | "element" | "folder"; id: string };
type Folder = { id: string; name: string; parent: Location };
type Organization = { folders: Folder[]; locations: Record<string, Location> };
type DragItem = { kind: "folder" | "sigil"; id: string };
const root: Location = { kind: "root", id: "" };
const sameLocation = (a: Location, b: Location) => a.kind === b.kind && a.id === b.id;
const locationKey = (location: Location) => JSON.stringify([location.kind, location.id]);

function loadOrganization(key: string): Organization {
  try {
    const saved = localStorage.getItem(key);
    if (saved) return JSON.parse(saved) as Organization;
  } catch {
    // An unreadable layout can fall back to automatic grouping.
  }
  return { folders: [], locations: {} };
}

export default function SigilLibraryGroups<T extends { id: string; name: string }>({ sigils, runes, recognize, renderCard, scope, onImport, onDeleteSigils, children }: {
  sigils: readonly T[];
  runes: readonly Rune[];
  scope: SigilScope;
  onImport: () => void;
  onDeleteSigils: (ids: ReadonlySet<string>) => void;
  children?: ReactNode;
  recognize: (sigil: T) => RecognitionResult;
  renderCard: (sigil: T, recognition: RecognitionResult) => ReactNode;
}) {
  const storageKey = `euclidia.sigilFolders.${scope}.v1`;
  const [organization, setOrganization] = useState(() => loadOrganization(storageKey));
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set());
  const [editing, setEditing] = useState<string>();
  const [dragging, setDragging] = useState<DragItem>();
  const [dropTarget, setDropTarget] = useState<string>();
  const [feedback, setFeedback] = useState("");
  const elements = new Map(runes.filter(rune => rune.category === "Element").map(rune => [rune.id, rune.name]));
  const entries = sigils.map(sigil => {
    const result = recognize(sigil);
    const matches = result.matches.filter(match => match.rune.category === "Element");
    const rune = matches.length === 1 ? matches[0].rune : undefined;
    const automatic: Location = { kind: "element", id: rune?.id ?? "" };
    const location = organization.locations[sigil.id] ?? automatic;
    if (!elements.has(automatic.id)) elements.set(automatic.id, rune?.name ?? "Other sigils");
    return { sigil, result, automatic, location, modifiers: result.matches.filter(match => match.rune.category === "Modifier").length };
  }).sort((a, b) => a.modifiers - b.modifiers || a.sigil.name.localeCompare(b.sigil.name));

  const folders = organization.folders;
  const valid = (location: Location) => location.kind === "root" ||
    (location.kind === "element" ? elements.has(location.id) : folders.some(folder => folder.id === location.id));
  const foldersAt = (location: Location) => folders.filter(folder => sameLocation(valid(folder.parent) ? folder.parent : root, location));
  const entriesAt = (location: Location) => entries.filter(entry =>
    sameLocation(valid(entry.location) ? entry.location : entry.automatic, location));
  const sections = [
    ...[...elements.keys()].map(id => locationKey({ kind: "element", id })),
    ...folders.map(({ id }) => locationKey({ kind: "folder", id })),
  ];
  const allExpanded = sections.every(key => !collapsed.has(key));

  function save(next: Organization) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setOrganization(next);
      setFeedback("");
    } catch {
      setFeedback("Could not save sigil folders.");
    }
  }

  function addFolder() {
    const folder = { id: crypto.randomUUID(), name: "New folder", parent: root };
    save({ ...organization, folders: [folder, ...folders] });
    setEditing(folder.id);
  }

  function deleteFolder(location: Location) {
    const folderIds = new Set<string>();
    const sigilIds = new Set<string>();
    function collect(place: Location) {
      folderIds.add(place.id);
      for (const { sigil } of entriesAt(place)) sigilIds.add(sigil.id);
      for (const folder of foldersAt(place)) collect({ kind: "folder", id: folder.id });
    }
    collect(location);
    try {
      if (sigilIds.size) onDeleteSigils(sigilIds);
    } catch {
      setFeedback("Could not delete the sigils in this folder.");
      return;
    }
    save({
      folders: folders.filter(folder => !folderIds.has(folder.id)),
      locations: Object.fromEntries(Object.entries(organization.locations).filter(([id, place]) =>
        !sigilIds.has(id) && (place.kind !== "folder" || !folderIds.has(place.id)))),
    });
  }

  function startDrag(event: DragEvent, item: DragItem) {
    event.stopPropagation();
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", item.id);
    setDragging(item);
  }

  function canDrop(destination: Location) {
    if (!dragging) return false;
    if (dragging.kind === "sigil") return true;
    let parent = destination;
    while (parent.kind === "folder") {
      if (parent.id === dragging.id) return false;
      parent = folders.find(folder => folder.id === parent.id)?.parent ?? root;
    }
    return true;
  }

  function targetProps(destination: Location) {
    const key = locationKey(destination);
    return {
      "data-drop-target": dropTarget === key || undefined,
      onDragOver: (event: DragEvent) => {
        if (!canDrop(destination)) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
        setDropTarget(key);
      },
      onDragLeave: () => setDropTarget(undefined),
      onDrop: (event: DragEvent) => {
        if (!dragging || !canDrop(destination)) return;
        event.preventDefault();
        event.stopPropagation();
        if (dragging.kind === "folder") {
          save({ ...organization, folders: folders.map(folder =>
            folder.id === dragging.id ? { ...folder, parent: destination } : folder) });
        } else {
          save({ ...organization, locations: { ...organization.locations, [dragging.id]: destination } });
        }
        setCollapsed(previous => new Set([...previous].filter(value => value !== key)));
        endDrag();
      },
    };
  }

  function endDrag() {
    setDragging(undefined);
    setDropTarget(undefined);
  }

  function renderContents(location: Location): ReactNode {
    return <>
      {foldersAt(location).map(folder => renderGroup({ kind: "folder", id: folder.id }, folder.name))}
      {entriesAt(location).map(({ sigil, result }) => <div key={sigil.id} draggable
        onDragStart={event => startDrag(event, { kind: "sigil", id: sigil.id })} onDragEnd={endDrag}>
        {renderCard(sigil, result)}
      </div>)}
    </>;
  }

  function renderGroup(location: Location, label: string) {
    const key = locationKey(location);
    const isFolder = location.kind === "folder";
    const count = (place: Location): number => entriesAt(place).length + foldersAt(place)
      .reduce((total, folder) => total + count({ kind: "folder", id: folder.id }), 0);
    return <details key={key} className="sigil-library-group" open={!collapsed.has(key)}>
      <summary {...targetProps(location)} className={isFolder ? "sigil-folder-summary" : undefined}
        draggable={isFolder && editing !== location.id}
        onDragStart={isFolder ? event => startDrag(event, { kind: "folder", id: location.id }) : undefined}
        onDragEnd={endDrag}
        onClick={event => {
          event.preventDefault();
          if (editing === location.id && isFolder) return;
          const next = new Set(collapsed);
          if (next.has(key)) next.delete(key);
          else next.add(key);
          setCollapsed(next);
        }}>
        {isFolder && editing === location.id ? <input aria-label="Folder name" defaultValue={label}
          ref={input => { input?.focus(); input?.select(); }}
          onClick={event => event.stopPropagation()}
          onBlur={event => {
            const name = event.currentTarget.value.trim();
            if (name && name !== label) save({ ...organization, folders: folders.map(folder =>
              folder.id === location.id ? { ...folder, name } : folder) });
            setEditing(undefined);
          }}
          onKeyDown={event => {
            if (event.key === "Enter") event.currentTarget.blur();
            if (event.key === "Escape") {
              event.currentTarget.value = label;
              event.currentTarget.blur();
            }
          }} /> : label}
        <span className="sigil-folder-count">{count(location)}</span>
        {isFolder && editing !== location.id && <span className="sigil-folder-actions"><button type="button"
          aria-label={`Rename ${label}`} onClick={event => {
            event.stopPropagation();
            setEditing(location.id);
          }}>✎</button>
          <button type="button" aria-label={`Delete ${label} and its contents`} onClick={event => {
            event.stopPropagation();
            deleteFolder(location);
          }}>
            <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
              <path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7" />
            </svg>
          </button></span>}
      </summary>
      <div className={isFolder ? "sigil-folder-contents" : undefined}>{renderContents(location)}</div>
    </details>;
  }

  return <>
    <LibraryTransfer heading="Sigils" kind="sigils" scope={scope} onImport={onImport}
      headingAction={<>
        <button type="button" className="sigil-library-toggle"
          onClick={() => setCollapsed(allExpanded ? new Set(sections) : new Set())}>
          {allExpanded ? "Collapse All" : "Expand All"}
        </button>
        <button type="button" className="sigil-folder-add" aria-label="New folder" onClick={addFolder}>
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M3 5h6l2 2h10v12H3zM9 13h6m-3-3v6" />
          </svg>
        </button>
      </>} />
    {feedback && <p role="status">{feedback}</p>}
    {children}
    {dragging && <div className="sigil-folder-root" {...targetProps(root)}>Drop here to move to the top level</div>}
    {renderContents(root)}
    {[...elements].sort(([a, first], [b, second]) => Number(!a) - Number(!b) || first.localeCompare(second))
      .map(([id, label]) => renderGroup({ kind: "element", id }, label))}
  </>;
}
