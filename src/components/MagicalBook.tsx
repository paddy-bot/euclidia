import { useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import BookIllustration from "./BookIllustration";
import { bookChapters, defaultBookCover, type BookBlock, type BookChapter, type Spellbook } from "../engine/spellbookContent";
import { getGridSpacing, MATRIX_CENTER } from "../engine/geometry";
import { getGlowColor, type Rune } from "../engine/runes";
import type { RegisteredSpell } from "../engine/spellRecognition";
import CastingMatrix from "./CastingMatrix";
import MathEquation from "./MathEquation";
import SpellPreview from "./SpellPreview";

export function BookCover({ book, onOpen }: { book: Spellbook; onOpen: () => void }) {
  const cover = book.cover ?? defaultBookCover;
  return <button type="button" className="magical-book-cover" style={{ "--book-cover": cover.color } as CSSProperties} onClick={onOpen}>
    <span className="book-cover-frame">
      {book.volume && <small>Volume {book.volume === 1 ? "I" : book.volume}</small>}
      <strong>{book.name}</strong>
      {book.subtitle && <span>{book.subtitle}</span>}
      <span className="book-emblem" data-emblem={cover.emblem} aria-hidden="true"><i /></span>
      {book.author && <span className="book-cover-author">{book.author}</span>}
      {!book.published && <small>Draft</small>}
    </span>
  </button>;
}

type References = { runes: ReadonlyMap<string, Rune>; spells: ReadonlyMap<string, RegisteredSpell> };

function BookContent({ block, runes, spells }: { block: BookBlock } & References) {
  switch (block.type) {
    case "heading": return <h4>{block.text}</h4>;
    case "paragraph": return <p className="book-prose">{block.text}</p>;
    case "equation": return <MathEquation latex={block.text} />;
    case "quotation": return <blockquote className="book-prose">{block.text}</blockquote>;
    case "research": return <aside className="book-research"><h4>Research note</h4><p className="book-prose">{block.text}</p></aside>;
    case "illustration": return <BookIllustration illustration={block.illustration} caption={block.text} runes={runes} />;
    case "divider": return <hr />;
    case "rune": {
      const rune = runes.get(block.referenceId);
      if (!rune) return <p>Registered rune unavailable.</p>;
      const spacing = getGridSpacing(rune.diameter);
      return <figure className="book-inscription">
        <figcaption>{rune.name}</figcaption>
        <CastingMatrix diameter={rune.diameter}>
          <g stroke={getGlowColor(rune)} strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round">
            {rune.strokes.map((stroke, index) => <polyline key={index}
              points={stroke.map(({ x, y }) => `${MATRIX_CENTER + x * spacing},${MATRIX_CENTER - y * spacing}`).join(" ")} />)}
          </g>
        </CastingMatrix>
        {(block.text || rune.description) && <p className="book-prose">{block.text || rune.description}</p>}
      </figure>;
    }
    case "spell": {
      const spell = spells.get(block.referenceId);
      if (!spell?.active || !spell.inscription) return <p>{spell?.name ?? "Registered spell"} unavailable.</p>;
      return <figure className="book-inscription">
        <figcaption>{spell.name}</figcaption>
        {spell.discovery && <p className="book-prose">Discovered by {spell.discovery.discoverers.join(", ")}.</p>}
        <SpellPreview drawing={spell.inscription} />
        {block.text && <p className="book-prose">{block.text}</p>}
        {spell.description && spell.description !== block.text && <p className="book-prose">{spell.description}</p>}
      </figure>;
    }
  }
}

const spreadQuery = "(min-width: 1040px)";
function subscribeToSpread(onChange: () => void) {
  const media = window.matchMedia(spreadQuery);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

type ReadingPage = { chapter: number; blocks: BookBlock[] };

function readingBlocks(chapters: BookChapter[]) {
  return chapters.map(chapter => ({ ...chapter, blocks: chapter.blocks.flatMap(block => {
    if ((block.type !== "paragraph" && block.type !== "quotation") || block.text.length <= 440) return [block];
    const passages: string[] = [];
    let text = block.text;
    while (text.length > 440) {
      const end = text.lastIndexOf(" ", 440);
      const cut = end > 0 ? end : 440;
      passages.push(text.slice(0, cut));
      text = text.slice(cut).trimStart();
    }
    if (text) passages.push(text);
    return passages.map((text, index) => ({ ...block, id: `${block.id}-page-${index}`, text }));
  }) }));
}

export function BookReader({ book, runes, spells }: { book: Spellbook } & References) {
  const [page, setPage] = useState(0);
  const spread = useSyncExternalStore(subscribeToSpread, () => window.matchMedia(spreadQuery).matches, () => false);
  const chapters = useMemo(() => {
    const chapters = bookChapters(book);
    return readingBlocks(chapters.length ? chapters : [{ id: "cover", title: book.name, blocks: [] }]);
  }, [book]);
  const probe = useRef<HTMLDivElement>(null);
  const metrics = useRef<HTMLDivElement>(null);
  const [pages, setPages] = useState<ReadingPage[]>(() => chapters.map(({ blocks }, chapter) => ({ chapter, blocks })));

  useLayoutEffect(() => {
    const root = probe.current;
    const box = metrics.current;
    if (!root || !box) return;
    function paginate() {
      if (!box || !root) return;
      const available = box.clientHeight;
      if (!available) return;
      const measured = [...root.querySelectorAll<HTMLElement>("[data-measured-block]")];
      let index = 0;
      const next: ReadingPage[] = [];
      chapters.forEach(({ blocks }, chapter) => {
        let current: BookBlock[] = [];
        let height = 0;
        for (const [position, block] of blocks.entries()) {
          const blockHeight = measured[index++].getBoundingClientRect().height;
          const nextHeight = block.type === "heading" && position + 1 < blocks.length
            ? measured[index].getBoundingClientRect().height : 0;
          const required = blockHeight + (blockHeight + nextHeight <= available - 2 ? nextHeight : 0);
          if (current.length && height + required > available - 2) {
            next.push({ chapter, blocks: current });
            current = [];
            height = 0;
          }
          current.push(block);
          height += blockHeight;
        }
        next.push({ chapter, blocks: current });
      });
      setPages(previous => previous.length === next.length && previous.every((item, i) =>
        item.chapter === next[i].chapter && item.blocks.length === next[i].blocks.length &&
        item.blocks.every((block, j) => block === next[i].blocks[j])) ? previous : next);
    }
    paginate();
    const observer = new ResizeObserver(paginate);
    observer.observe(box);
    for (const block of root.querySelectorAll("[data-measured-block]")) observer.observe(block);
    return () => observer.disconnect();
  }, [chapters]);

  const step = spread ? 2 : 1;
  const start = Math.floor(Math.min(page, pages.length - 1) / step) * step;
  const active = pages.slice(start, start + step);
  return <article className="magical-book-reader" aria-label={book.name}>
    <header className="book-reader-heading">
      <h2>{book.name}</h2>
      {book.subtitle && <p className="book-subtitle">{book.subtitle}</p>}
      {book.author && <p>{book.author}</p>}
      {book.lore && <p className="book-introduction book-prose">{book.lore}</p>}
    </header>
    {bookChapters(book).length > 0 && <details className="book-contents">
      <summary>Table of contents</summary>
      <ol>{chapters.map((chapter, index) => <li key={chapter.id}>
        <button type="button" aria-current={active.some(item => item.chapter === index) ? "page" : undefined}
          onClick={() => setPage(pages.findIndex(item => item.chapter === index))}>{chapter.title}</button>
      </li>)}</ol>
    </details>}
    <nav className="book-page-controls" aria-label="Book pages">
      <button type="button" disabled={start === 0} onClick={() => setPage(start - step)}>Previous {spread ? "spread" : "page"}</button>
      <span role="status">{start + 1}{active.length === 2 ? `–${start + 2}` : ""} of {pages.length}</span>
      <button type="button" disabled={start + step >= pages.length} onClick={() => setPage(start + step)}>Next {spread ? "spread" : "page"}</button>
    </nav>
    <div className="magical-book-spread">
      {active.map((entry, offset) => <section className="magical-book-page" key={`${entry.chapter}:${entry.blocks[0]?.id ?? start}`}>
        <h3>{chapters[entry.chapter].title}{pages[start + offset - 1]?.chapter === entry.chapter && <small> · continued</small>}</h3>
        <div className="book-page-content">{entry.blocks.length === 0 && <p className="book-prose">This chapter has no body content yet.</p>}
          {entry.blocks.map(block => <div className="book-page-block" key={block.id}>
            <BookContent block={block} runes={runes} spells={spells} />
          </div>)}
        </div>
        <footer aria-label={`Page ${start + offset + 1}`}>{start + offset + 1}</footer>
      </section>)}
    </div>
    <div ref={probe} className="book-pagination-probe" inert aria-hidden="true">
      <section className="magical-book-page"><h3>Chapter heading</h3><div ref={metrics} className="book-page-content" /><footer>1</footer></section>
      <div className="magical-book-page book-pagination-blocks">
        {chapters.flatMap(chapter => chapter.blocks.map(block => <div key={`${chapter.id}:${block.id}`}
          className="book-page-block" data-measured-block><BookContent block={block} runes={runes} spells={spells} /></div>))}
      </div>
    </div>
  </article>;
}
