import { useState, type ReactNode } from "react";
import { classifySavedSigil, type SigilTier } from "../engine/savedSigilCategory";
import { recognizeRunes } from "../engine/recognition";
import type { Rune, Stroke } from "../engine/runes";
import type { RecognitionResult } from "../engine/recognition";
import type { SigilScope } from "../engine/libraryTransfer";
import LibraryTransfer from "./LibraryTransfer";

type Group = { key: string; label: string; cards: ReactNode[] };

function loadCollapsed(key: string): Set<string> {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
    return new Set(Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === "string") : []);
  } catch { return new Set(); }
}

export default function SigilLibraryGroups<T extends { id: string; name: string; dependencyReview?: string; strokes: Stroke[]; temporalIndex?: number }>({
  sigils, runes, recognize, renderCard, scope, onImport, children,
}: {
  sigils: readonly T[];
  runes: readonly Rune[];
  scope: SigilScope;
  onImport: () => void;
  children?: ReactNode;
  recognize: (sigil: T) => RecognitionResult;
  renderCard: (sigil: T, recognition: RecognitionResult) => ReactNode;
}) {
  const key = `euclidia.sigilFolders.${scope}.expanded.v2`;
  const [collapsed, setCollapsed] = useState(() => loadCollapsed(key));
  const [storageError, setStorageError] = useState(false);
  const tiers: SigilTier[] = ["Fundamental", "Great"];
  const groups = { Fundamental: new Map<string, Group>(), Great: new Map<string, Group>() };
  const review: Group = { key: "review", label: "Needs review", cards: [] };
  const records = sigils.map(sigil => ({ sigil, result: recognize(sigil) })).sort((a, b) =>
    a.result.matches.length - b.result.matches.length || a.sigil.name.localeCompare(b.sigil.name));
  const registry = scope === "player" ? undefined : runes.map(rune => ({ ...rune, active: true }));
  for (const { sigil, result } of records) {
    const category = classifySavedSigil(registry ? recognizeRunes(sigil.strokes, registry, sigil.temporalIndex) : result, !!sigil.dependencyReview);
    const card = <div key={sigil.id}>{renderCard(sigil, result)}</div>;
    if (!category) { review.cards.push(card); continue; }
    const subfolders = groups[category.tier];
    const folder = subfolders.get(category.element) ??
      { key: `${category.tier}/${category.element}`, label: category.label, cards: [] };
    if (!subfolders.has(category.element)) subfolders.set(category.element, folder);
    folder.cards.push(card);
  }
  const sections = [...tiers, ...tiers.flatMap(tier => [...groups[tier].values()].map(folder => folder.key)),
    ...(review.cards.length ? [review.key] : [])];
  const allExpanded = sections.every(section => !collapsed.has(section));

  function save(next: Set<string>) {
    setCollapsed(next);
    try { localStorage.setItem(key, JSON.stringify([...next])); setStorageError(false); }
    catch { setStorageError(true); }
  }

  function folder(id: string, label: string, count: number, content: ReactNode) {
    return <details key={id} className="sigil-library-group" open={!collapsed.has(id)}>
      <summary onClick={event => {
        event.preventDefault();
        const next = new Set(collapsed);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        save(next);
      }}>
        {label}<span className="sigil-folder-count">{count}</span>
      </summary>
      {content}
    </details>;
  }

  return <>
    <LibraryTransfer heading="Sigils" kind="sigils" scope={scope} onImport={onImport}
      headingAction={<button type="button" className="sigil-library-toggle"
        onClick={() => save(allExpanded ? new Set(sections) : new Set())}>
        {allExpanded ? "Collapse All" : "Expand All"}
      </button>} />
    {storageError && <p role="status">Could not save the folder expansion state.</p>}
    {children}
    {tiers.map(tier => {
      const subfolders = [...groups[tier].values()].sort((a, b) => a.label.localeCompare(b.label));
      return folder(tier, tier, subfolders.reduce((total, group) => total + group.cards.length, 0),
        <div className="sigil-folder-contents">
          {subfolders.map(group => folder(group.key, group.label, group.cards.length, group.cards))}
        </div>);
    })}
    {review.cards.length > 0 && folder(review.key, review.label, review.cards.length, review.cards)}
  </>;
}
