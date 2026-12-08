import { useEffect, useState } from "react";
import { loadSpellbooks, SPELLBOOK_STORAGE_KEY } from "../engine/libraryTransfer";
import { loadRegistry, SPELL_REGISTRY_KEY } from "../engine/spellRecognition";
import LibraryTransfer from "./LibraryTransfer";
import SpellPreview from "./SpellPreview";

function readLibrary() {
  try {
    return { books: loadSpellbooks().filter(book => book.published), spells: loadRegistry(), error: "" };
  } catch (cause) {
    return { books: [], spells: [], error: cause instanceof Error ? cause.message : "The spellbooks could not be read." };
  }
}

export default function SpellbookLibrary() {
  const [library, setLibrary] = useState(readLibrary);
  const [selected, setSelected] = useState<string>();
  const book = library.books.find(book => book.id === selected);
  const spells = new Map(library.spells.map(spell => [spell.id, spell]));

  useEffect(() => {
    function refresh(event: StorageEvent) {
      if (event.key === null || event.key === SPELLBOOK_STORAGE_KEY || event.key === SPELL_REGISTRY_KEY) {
        setLibrary(readLibrary());
      }
    }
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, []);

  return <section className="rune-library spellbooks">
    <LibraryTransfer heading="Library" kind="books" scope="player" combined importOnly onImport={() => setLibrary(readLibrary())} />
    {library.error && <p role="alert">{library.error}</p>}
    {!library.error && !library.books.length && <p>No published spellbooks yet. Import a spellbook from your GM to start reading.</p>}
    <div className="spellbook-layout">
      <div className="spellbook-shelf" aria-label="Published books">
        {library.books.map(book => <button className="book-page" key={book.id} type="button"
          aria-pressed={book.id === selected} onClick={() => setSelected(book.id)}>
          <span><strong>{book.name}</strong><small>{book.entries.length} {book.entries.length === 1 ? "spell" : "spells"}</small></span>
        </button>)}
      </div>
      {book && <article className="library-group spellbook-reader" aria-label={book.name}>
        <h2>{book.name}</h2>
        {book.lore && <p className="spellbook-lore">{book.lore}</p>}
        {book.entries.map(entry => {
          const spell = spells.get(entry.spellId);
          return spell?.active && spell.inscription ? <details className="library-group" key={entry.spellId}>
            <summary>{spell.name}</summary>
            {entry.lore && <p className="spellbook-lore">{entry.lore}</p>}
            {spell.description && spell.description !== entry.lore && <p className="spellbook-lore">{spell.description}</p>}
            <SpellPreview drawing={spell.inscription} />
          </details> : <p key={entry.spellId}>{spell?.name ?? "This spell"} is unavailable.</p>;
        })}
      </article>}
    </div>
  </section>;
}
