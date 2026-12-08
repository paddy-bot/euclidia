import { useEffect, useState } from "react";
import { isOrdinaryLibraryBook, loadSpellbooks, seedIntroductoryBook, seedSpaceTextbook, seedTimeTextbook, seedVitalityTextbook, SPELLBOOK_STORAGE_KEY, type Spellbook } from "../engine/libraryTransfer";
import { loadRegistry, SPELL_REGISTRY_KEY } from "../engine/spellRecognition";
import { loadRunes, RUNE_STORAGE_KEY } from "../engine/runes";
import LibraryTransfer from "./LibraryTransfer";
import { BookCover, BookReader } from "./MagicalBook";
import SpellbookEditor from "./SpellbookEditor";

function readLibrary(gm: boolean) {
  try {
    seedIntroductoryBook();
    if (gm) {
      seedVitalityTextbook();
      seedSpaceTextbook();
      seedTimeTextbook();
    }
    return { books: loadSpellbooks(), spells: loadRegistry(), runes: loadRunes(), error: "" };
  } catch (cause) {
    return { books: [], spells: [], runes: [], error: cause instanceof Error ? cause.message : "The Library could not be read." };
  }
}

export default function SpellbookLibrary({ gm = false }: { gm?: boolean }) {
  const [library, setLibrary] = useState(() => readLibrary(gm));
  const [selected, setSelected] = useState<string>();
  const [draft, setDraft] = useState<Spellbook>();
  const [message, setMessage] = useState("");
  const books = library.books.filter(book => isOrdinaryLibraryBook(book) && (gm || book.published));
  const book = books.find(item => item.id === selected);
  const spells = new Map(library.spells.filter(spell => gm || !spell.private).map(spell => [spell.id, spell]));
  const runes = new Map(library.runes.map(rune => [rune.id, rune]));

  useEffect(() => {
    function refresh(event: StorageEvent) {
      if (event.key === null || [SPELLBOOK_STORAGE_KEY, SPELL_REGISTRY_KEY, RUNE_STORAGE_KEY].includes(event.key)) {
        setLibrary(readLibrary(gm));
      }
    }
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, [gm]);

  return <section className="rune-library magical-library">
    {!draft && <LibraryTransfer heading="Library" kind="books" scope={gm ? "dm" : "player"}
      combined={!gm} importOnly={!gm} bookId={book?.published ? book.id : undefined}
      canExport={book ? book.published : books.some(item => item.published)}
      onImport={() => setLibrary(readLibrary(gm))}
      headingAction={gm && !book && <button type="button" className="reset-button" onClick={() => {
        setMessage("");
        setDraft({ id: crypto.randomUUID(), name: "", lore: "", published: false, revision: 0, entries: [], chapters: [] });
      }}>New Book</button>} />}
    {library.error && <p role="alert">{library.error}</p>}
    {message && <p role="status">{message}</p>}
    {draft ? <SpellbookEditor key={draft.id} book={draft} runes={library.runes} spells={library.spells}
      onCancel={() => setDraft(undefined)} onSave={saved => {
        setLibrary(readLibrary(gm));
        setDraft(undefined);
        setSelected(saved.id);
        setMessage(saved.published ? "Book published to the local player Library." : "Draft saved.");
      }} /> : book ? <>
      <div className="book-editor-actions">
        <button type="button" onClick={() => { setSelected(undefined); setMessage(""); }}>Back to Library</button>
        {gm && <button type="button" onClick={() => { setMessage(""); setDraft(book); }}>Edit Book</button>}
      </div>
      <BookReader key={book.id} book={book} runes={runes} spells={spells} />
    </> : <div className="magical-library-shelf" aria-label="Books">
      {books.map(item => <BookCover key={item.id} book={item} onOpen={() => setSelected(item.id)} />)}
    </div>}
  </section>;
}
