import { browserLibraryStorage } from "../engine/runeRegistryClient";
import { useState, type FormEvent } from "react";
import { saveSpellbook } from "../engine/libraryTransfer";
import { bookBlockTypes, bookIllustrations, bookIllustrationTitles, bookChapters, bookEmblems, defaultBookCover, moveBookItem,
  type BookBlock, type BookBlockType, type BookChapter, type Spellbook } from "../engine/spellbookContent";
import type { Rune } from "../engine/runes";
import type { RegisteredSpell } from "../engine/spellRecognition";
import MathEquation from "./MathEquation";

const blockLabels: Record<BookBlockType, string> = {
  heading: "Heading", paragraph: "Paragraph", equation: "Mathematical equation", rune: "Registered rune",
  spell: "Registered spell", quotation: "Quotation", divider: "Divider", research: "Research note", illustration: "Educational figure",
};

function newBlock(type: BookBlockType): BookBlock {
  const id = crypto.randomUUID();
  if (type === "illustration") return { id, type, illustration: "aperture", text: "" };
  if (type === "divider") return { id, type };
  if (type === "rune" || type === "spell") return { id, type, referenceId: "", text: "" };
  return { id, type, text: "" };
}

function OrderControls({ label, index, count, onMove, onRemove }: {
  label: string; index: number; count: number; onMove: (offset: -1 | 1) => void; onRemove: () => void;
}) {
  return <div className="book-order-controls">
    <button type="button" disabled={index === 0} aria-label={`Move ${label} up`} onClick={() => onMove(-1)}>↑</button>
    <button type="button" disabled={index === count - 1} aria-label={`Move ${label} down`} onClick={() => onMove(1)}>↓</button>
    <button type="button" aria-label={`Remove ${label}`} onClick={onRemove}>Remove</button>
  </div>;
}

function ChapterEditor({ chapter, runes, spells, onChange }: {
  chapter: BookChapter; runes: readonly Rune[]; spells: readonly RegisteredSpell[]; onChange: (chapter: BookChapter) => void;
}) {
  const [type, setType] = useState<BookBlockType>("paragraph");
  const setBlocks = (blocks: BookBlock[]) => onChange({ ...chapter, blocks });
  return <>
    <label>Chapter title <input required value={chapter.title}
      onChange={event => onChange({ ...chapter, title: event.target.value })} /></label>
    {chapter.blocks.map((block, index) => {
      const label = blockLabels[block.type];
      const setBlock = (next: BookBlock) => setBlocks(chapter.blocks.map(item => item.id === next.id ? next : item));
      const choices = block.type === "rune" ? runes : spells.filter(spell => spell.active && spell.inscription);
      return <section key={block.id} className="book-edit-block">
        <div className="section-heading">
          <strong>{label}</strong>
          <OrderControls label={`${label.toLowerCase()} ${index + 1}`} index={index} count={chapter.blocks.length}
            onMove={offset => setBlocks(moveBookItem(chapter.blocks, index, offset))}
            onRemove={() => setBlocks(chapter.blocks.filter(item => item.id !== block.id))} />
        </div>
        {(block.type === "rune" || block.type === "spell") && <label>{label}
          <select required value={block.referenceId} onChange={event => setBlock({ ...block, referenceId: event.target.value })}>
            <option value="">Choose {block.type === "rune" ? "a rune" : "a spell"}</option>
            {block.referenceId && !choices.some(item => item.id === block.referenceId) &&
              <option value={block.referenceId}>Unavailable reference</option>}
            {choices.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label>}
        {block.type === "illustration" && <label>Figure
          <select value={block.illustration} onChange={event => {
            const illustration = bookIllustrations.find(id => id === event.target.value);
            if (illustration) setBlock({ ...block, illustration });
          }}>
            {bookIllustrations.map(id => <option key={id} value={id}>{bookIllustrationTitles[id]}</option>)}
          </select>
        </label>}
        {block.type !== "divider" && <label>
          {block.type === "equation" ? "LaTeX" : block.type === "rune" || block.type === "spell" ? "Caption or notes" : label}
          <textarea rows={block.type === "heading" ? 1 : 3} value={block.text}
            onChange={event => setBlock({ ...block, text: event.target.value })} />
        </label>}
        {block.type === "equation" && <MathEquation latex={block.text} />}
      </section>;
    })}
    <div className="book-editor-actions">
      <label>Content type <select value={type} onChange={event => setType(event.target.value as BookBlockType)}>
        {bookBlockTypes.map(kind => <option key={kind} value={kind}>{blockLabels[kind]}</option>)}
      </select></label>
      <button type="button" onClick={() => setBlocks([...chapter.blocks, newBlock(type)])}>Add block</button>
    </div>
  </>;
}

export default function SpellbookEditor({ book, runes, spells, onSave, onCancel }: {
  book: Spellbook; runes: readonly Rune[]; spells: readonly RegisteredSpell[];
  onSave: (book: Spellbook) => void; onCancel: () => void;
}) {
  const [draft, setDraft] = useState<Spellbook & { chapters: BookChapter[] }>(() => ({ ...book, entries: [], chapters: bookChapters(book) }));
  const [error, setError] = useState("");
  const cover = draft.cover ?? defaultBookCover;
  const patch = (changes: Partial<Spellbook>) => setDraft(current => ({ ...current, ...changes, chapters: changes.chapters ?? current.chapters }));
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      onSave(saveSpellbook(browserLibraryStorage, draft));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The book could not be saved.");
    }
  }
  return <form onSubmit={save} className="magical-book-editor registry-editor">
    <h2>{book.name ? "Edit Book" : "New Book"}</h2>
    <div className="book-metadata">
      <label>Title <input required value={draft.name} onChange={event => patch({ name: event.target.value })} /></label>
      <label>Subtitle <input value={draft.subtitle ?? ""} onChange={event => patch({ subtitle: event.target.value })} /></label>
      <label>Author <input value={draft.author ?? ""} onChange={event => patch({ author: event.target.value })} /></label>
      <label>Volume <input type="number" min={1} step={1} value={draft.volume ?? ""}
        onChange={event => patch({ volume: event.target.value ? event.target.valueAsNumber : undefined })} /></label>
      <label>Cover color <input type="color" value={cover.color}
        onChange={event => patch({ cover: { ...cover, color: event.target.value } })} /></label>
      <label>Geometric emblem <select value={cover.emblem} onChange={event =>
        patch({ cover: { ...cover, emblem: event.target.value as typeof cover.emblem } })}>
        {bookEmblems.map(emblem => <option key={emblem} value={emblem}>{emblem}</option>)}
      </select></label>
    </div>
    <label>Description <textarea rows={3} value={draft.lore} onChange={event => patch({ lore: event.target.value })} /></label>
    {draft.chapters.map((chapter, index) => <section className="book-edit-chapter" key={chapter.id}>
      <div className="section-heading">
        <h3>{index + 1}. {chapter.title || "Untitled chapter"}</h3>
        <OrderControls label={`chapter ${index + 1}`} index={index} count={draft.chapters.length}
          onMove={offset => patch({ chapters: moveBookItem(draft.chapters, index, offset) })}
          onRemove={() => patch({ chapters: draft.chapters.filter(item => item.id !== chapter.id) })} />
      </div>
      <ChapterEditor chapter={chapter} runes={runes} spells={spells} onChange={next =>
        patch({ chapters: draft.chapters.map(item => item.id === next.id ? next : item) })} />
    </section>)}
    <div className="book-editor-actions">
      <button type="button" onClick={() => patch({
        chapters: [...draft.chapters, { id: crypto.randomUUID(), title: "", blocks: [] }],
      })}>Add chapter</button>
    </div>
    <label className="registry-check"><input type="checkbox" checked={draft.published}
      onChange={event => patch({ published: event.target.checked })} /> Show in the player Library</label>
    <div className="book-editor-actions">
      <button type="submit">{draft.published ? "Save Published Book" : "Save Draft"}</button>
      <button type="button" onClick={onCancel}>Cancel</button>
    </div>
    {error && <p role="alert">{error}</p>}
  </form>;
}
