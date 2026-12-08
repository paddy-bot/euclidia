import { useState, type FormEvent } from "react";
import { loadSpellbooks, saveSpellbook, type Spellbook } from "../engine/libraryTransfer";
import { loadRegistry } from "../engine/spellRecognition";
import LibraryTransfer from "./LibraryTransfer";

export default function SpellbookEditor() {
  const [shelf, setShelf] = useState(readShelf);
  const [draft, setDraft] = useState<Spellbook>();
  const [selectedSpell, setSelectedSpell] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const registry = loadRegistry();
  const spells = new Map(registry.map(spell => [spell.id, spell]));
  const choices = registry.filter(spell => spell.active && spell.inscription &&
    !draft?.entries.some(entry => entry.spellId === spell.id)).sort((a, b) => a.name.localeCompare(b.name));
  const saved = shelf.books.find(book => book.id === draft?.id);

  function open(book: Spellbook) {
    setDraft(book);
    setSelectedSpell("");
    setMessage("");
    setError("");
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft) return;
    setError("");
    setMessage("");
    try {
      const saved = saveSpellbook(localStorage, draft);
      setDraft(saved);
      setShelf(readShelf());
      setMessage(saved.published ? "Book published to the local player Library." : "Draft saved.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The book could not be saved.");
    }
  }

  return <section className="rune-library spellbooks">
    <LibraryTransfer heading="Spellbooks" kind="books" bookId={saved?.published ? saved.id : undefined}
      canExport={saved ? saved.published : shelf.books.some(book => book.published)}
      onImport={() => {
        setShelf(readShelf());
        setMessage("");
      }}
      headingAction={<button type="button" className="reset-button"
        onClick={() => open({ id: crypto.randomUUID(), name: "", lore: "", entries: [], published: false, revision: 0 })}>
        New Book
      </button>} />
    {shelf.error && <p role="alert">{shelf.error}</p>}
    <div className="spellbook-layout">
      <div className="spellbook-shelf" aria-label="Spellbooks">
        {shelf.books.map(book => <button className="book-page" type="button" key={book.id}
          aria-pressed={book.id === draft?.id} onClick={() => open(book)}>
          <span><strong>{book.name}</strong><small>{book.published ? "Published" : "Draft"}</small></span>
        </button>)}
      </div>
      {draft && <form onSubmit={save} className="library-group registry-editor spellbook-editor">
        <label>Book title<input required value={draft.name}
          onChange={event => setDraft({ ...draft, name: event.target.value })} /></label>
        <label>Introduction or lore<textarea rows={4} value={draft.lore}
          onChange={event => setDraft({ ...draft, lore: event.target.value })} /></label>
        <label>Registered spell<select value={selectedSpell} onChange={event => setSelectedSpell(event.target.value)}>
          <option value="">Choose a spell</option>
          {choices.map(spell => <option value={spell.id} key={spell.id}>{spell.name}</option>)}
        </select></label>
        <button type="button" className="reset-button" disabled={!choices.some(spell => spell.id === selectedSpell)}
          onClick={() => {
            setDraft({ ...draft, entries: [...draft.entries, { spellId: selectedSpell, lore: "" }] });
            setSelectedSpell("");
          }}>Add Spell</button>
        {draft.entries.map(entry => {
          const spell = spells.get(entry.spellId);
          const name = spell?.name ?? "Missing registered spell";
          return <section className="library-group" key={entry.spellId}>
            <div className="section-heading">
              <h3>{name}</h3>
              <button type="button" className="reset-button" aria-label={`Remove ${name} from the book`}
                onClick={() => setDraft({ ...draft, entries: draft.entries.filter(item => item.spellId !== entry.spellId) })}>Remove</button>
            </div>
            {(!spell?.active || !spell.inscription) && <p>This spell is unavailable for publishing.</p>}
            <label>Notes on {name}<textarea rows={3} value={entry.lore} onChange={event => {
              const lore = event.target.value;
              setDraft({ ...draft, entries: draft.entries.map(item => item.spellId === entry.spellId ? { ...item, lore } : item) });
            }} /></label>
          </section>;
        })}
        <label className="registry-check"><input type="checkbox" checked={draft.published}
          onChange={event => setDraft({ ...draft, published: event.target.checked })} /> Show in the player Library</label>
        <div className="registry-editor-actions">
          <button type="submit" className="reset-button">{draft.published ? "Save Published Book" : "Save Draft"}</button>
        </div>
        {message && <p role="status">{message}</p>}
        {error && <p role="alert">{error}</p>}
      </form>}
    </div>
  </section>;
}

function readShelf() {
  try {
    return { books: loadSpellbooks(), error: "" };
  } catch (cause) {
    return { books: [], error: cause instanceof Error ? cause.message : "The spellbooks could not be read." };
  }
}
