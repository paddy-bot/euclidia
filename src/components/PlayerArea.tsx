import { useEffect, useRef, useState, type ChangeEvent } from "react";
import type { Section } from "./Navigation";
import Practice from "./Practice";
import PlayerBook, { readLocal, type RecordedSpell, type RecordedRune } from "./PlayerBook";
import SpellPreview from "./SpellPreview";
import { TransferIcon } from "./LibraryTransfer";
import { exportGrimoireSpells, GRIMOIRE_REFERENCE_KEY, mergeGrimoireReferences, parseGrimoireSpells, type GrimoireReference } from "../engine/grimoireTransfer";
import type { GameSettings } from "../settings/game";
import { durations } from "../engine/evaluation";
import { loadRegistry } from "../engine/spellRecognition";
import CharacterSheet from "./CharacterSheet";
import { changePreparedQuantity, consumePreparedSpell, groupPreparedSpells, loadPreparedSpells, preparedSpellInk, remainingInk, withPreparedSpellLock, type PreparedSpell } from "../engine/preparedSpells";

function SpellPage({ spell, prepared, inkCost, castError, busy, casting, burnDirection, burnPace, onCastComplete, onClose, onEdit, onCast }: {
  spell: GrimoireReference & { strokeColors?: PreparedSpell["strokeColors"] };
  prepared: boolean;
  inkCost?: number;
  castError?: string;
  busy: boolean;
  casting: boolean;
  burnDirection?: number;
  burnPace?: number;
  onCastComplete: () => void;
  onClose: () => void;
  onEdit: () => void;
  onCast: () => void;
}) {
  return <section className="grimoire-page grimoire-detail" aria-label={spell.name}>
    <div className="section-heading">
      <h2>{spell.name}</h2>
      <button className="library-action prepared-inspection-close" type="button" aria-label="Back to spell index"
        disabled={casting} onClick={onClose}>&times;</button>
    </div>
    <SpellPreview drawing={spell.inscription} colors={spell.strokeColors} prepared animated={casting} burnDirection={burnDirection} burnPace={burnPace}
      onAnimationComplete={onCastComplete} />
    {casting && <div className="prepared-cast-announcement" role="status">{spell.name} cast. Prepared copy consumed.</div>}
    <div className="grimoire-spell-text">
      <p className="grimoire-meta">{spell.inscription.angle}&deg; &middot; {durations[spell.inscription.time]}{inkCost !== undefined && <> &middot; {formatInk(inkCost)} ink to cast</>}</p>
      {spell.description && <p className="lab-entry-notes">{spell.description.replace(/\bDefensive Power\b/g, "Power")}</p>}
      {spell.notes && <p className="lab-entry-notes grimoire-annotation">{spell.notes}</p>}
      <div className="player-actions prepared-inspection-actions">
        {prepared && <button type="button" className="cast-action" disabled={busy || casting} onClick={onCast}>Cast</button>}
        <button type="button" disabled={casting} onClick={onEdit}>{prepared ? "Edit" : "Open in Lab"}</button>
      </div>
      {castError && <p className="prepared-cast-error" role="alert">{castError}</p>}
    </div>
  </section>;
}

const formatInk = (value: number) => value.toLocaleString(undefined, { maximumFractionDigits: 2 });

export default function PlayerArea({ settings, affinityElement, section, onSectionChange }: {
  settings: GameSettings; affinityElement: string; section: Section; onSectionChange: (section: Section) => void;
}) {
  const [book, setBook] = useState(() => readLocal<RecordedSpell[]>("euclidia.grimoire.v1", []));
  const runes = readLocal<RecordedRune[]>("euclidia.personalSigils.v1", []);
  const [selected, setSelected] = useState<RecordedSpell | null>(null);
  const [preparedDrawing, setPreparedDrawing] = useState<PreparedSpell["inscription"]>();
  const [selection, setSelection] = useState<{ kind: "prepared" | "reference"; id: string } | null>(null);
  const spellFile = useRef<HTMLInputElement>(null);
  const [transferMessage, setTransferMessage] = useState("");
  const [transferError, setTransferError] = useState("");
  const [readingFile, setReadingFile] = useState(false);
  const [casting, setCasting] = useState<(PreparedSpell & { burnDirection: number; burnPace: number }) | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [castError, setCastError] = useState<{ id: string; message: string }>();
  const consuming = useRef(false);
  const [, refreshStorage] = useState(0);

  useEffect(() => {
    const refresh = () => refreshStorage(value => value + 1);
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, []);

  const showLab = section === "lab" || !settings.allowGrimoire;
  useEffect(() => {
    if (!casting) return;
    const timeout = window.setTimeout(() => setCasting(null), 8000);
    return () => window.clearTimeout(timeout);
  }, [casting]);
  let prepared: PreparedSpell[] = [];
  let ink = settings.maxInk;
  let readError = "";
  if (settings.allowGrimoire) {
    try { prepared = loadPreparedSpells(localStorage); ink = remainingInk(localStorage, settings.maxInk); }
    catch { readError = "The prepared spell library could not be read."; }
  }
  const stacks = groupPreparedSpells(prepared);
  const references = readLocal<GrimoireReference[]>(GRIMOIRE_REFERENCE_KEY, []);
  const registeredReferences = loadRegistry().flatMap(({ id, name, description, active, inscription }) => (
    active && inscription ? [{ id, name, description, inscription }] : []
  ));
  const spellReferences = [...new Map([...references, ...registeredReferences].map(spell => [spell.id, spell])).values()];
  const inspected = selection?.kind === "prepared" ? stacks.find(stack => stack.id === selection.id)?.spell : undefined;
  const reference = selection?.kind === "reference" ? spellReferences.find(spell => spell.id === selection.id) : undefined;
  const preparedPage = casting ?? inspected;
  const page = preparedPage ? { ...preparedPage, description: preparedPage.manifestations.join("\n") } : reference;

  function openDrawing(spell: GrimoireReference) {
    setCastError(undefined);
    setPreparedDrawing(spell.inscription);
    setSelection(null);
    onSectionChange("lab");
  }

  async function importSpells(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    setReadingFile(true);
    setTransferMessage("");
    setTransferError("");
    try {
      const added = mergeGrimoireReferences(localStorage, parseGrimoireSpells(await file.text()));
      setTransferMessage(added ? `Added ${added} spell ${added === 1 ? "reference" : "references"}.` : "These spell references are already present.");
    } catch (cause) {
      setTransferError(cause instanceof Error ? cause.message : "Could not import spells.");
    } finally {
      setReadingFile(false);
    }
  }

  function downloadSpells() {
    const file = exportGrimoireSpells(prepared, spellReferences);
    const url = URL.createObjectURL(new Blob([JSON.stringify(file, null, 2)], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "euclidia-grimoire-spells.json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function adjustQuantity(id: string, change: 1 | -1) {
    if (!settings.allowGrimoire || !settings.allowSpellDuplication || consuming.current || casting) return;
    consuming.current = true;
    setBusy(true);
    setError("");
    try {
      await withPreparedSpellLock(() => changePreparedQuantity(localStorage, id, change, settings.allowSpellDuplication));
      refreshStorage(value => value + 1);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to change the number of copies.");
    } finally {
      consuming.current = false;
      setBusy(false);
    }
  }

  async function cast(id: string) {
    if (!settings.allowGrimoire || consuming.current || casting) return;
    consuming.current = true;
    setBusy(true);
    setCastError(undefined);
    try {
      const spell = await withPreparedSpellLock(() => consumePreparedSpell(localStorage, id, settings.maxInk));
      setCasting({ ...spell, burnDirection: Math.random() * 360, burnPace: Math.floor(Math.random() * 4) });
      if (selection?.kind === "prepared" && stacks.find(stack => stack.id === selection.id)?.quantity === 1) setSelection(null);
      onSectionChange("book");
    } catch (cause) {
      setCastError({ id, message: cause instanceof Error ? cause.message : "Unable to cast this prepared spell." });
    } finally {
      consuming.current = false;
      setBusy(false);
    }
  }

  if (section === "character") return <div className="role-dashboard" data-section={section}>
    <div className="role-section"><CharacterSheet maxInk={settings.maxInk} /></div>
  </div>;

  return <div className="role-dashboard" data-section={section}>
    {showLab ? <Practice scope="player" preparedDrawing={preparedDrawing} onPreparedDrawingOpened={() => setPreparedDrawing(undefined)} onPreparedRegisteredSpell={() => onSectionChange("book")} allowPreparation={settings.allowGrimoire} allowSpellDuplication={settings.allowSpellDuplication} allowReference={settings.allowReference}
      diameter={settings.matrixDiameter} feetPerUnit={settings.feetPerUnit} connectionStageLimit={settings.connectionStageLimit}
      detailed={settings.showDetailedSpellData} affinityElement={affinityElement} affinityMultiplier={settings.affinityMultiplier} />
    : <div className="role-section">
      <PlayerBook sigilKey="euclidia.playerWorkshopSigils.v1" page="Grimoire" book={book}
        onChange={next => { setBook(next); localStorage.setItem("euclidia.grimoire.v1", JSON.stringify(next)); }}
        onOpen={setSelected} allowGrimoire={settings.allowGrimoire} allowReference={settings.allowReference}
        personalRunes={runes} onRunesChange={next => {
          localStorage.setItem("euclidia.personalSigils.v1", JSON.stringify(next));
          refreshStorage(value => value + 1);
        }}
        preparedSpells={<div className="grimoire-spread" data-open={Boolean(page)}>
          <section className="grimoire-page grimoire-index" aria-label="Spell index">
            <div className="section-heading library-transfer-heading">
              <h2>Prepared Spells</h2>
              <div className="library-transfer-actions">
                <input ref={spellFile} type="file" accept=".json,application/json" hidden onChange={importSpells} />
                <button type="button" aria-label="Import spells" disabled={readingFile} onClick={() => spellFile.current?.click()}><TransferIcon direction="import" /></button>
                <button type="button" aria-label="Export spells" disabled={!prepared.length && !spellReferences.length} onClick={downloadSpells}><TransferIcon direction="export" /></button>
              </div>
            </div>
            {transferMessage && <p role="status">{transferMessage}</p>}
            {transferError && <p role="alert">{transferError}</p>}
            {error && <p role="alert">{error}</p>}
            {!readError && <p>Ink: {formatInk(ink)} / {formatInk(settings.maxInk)}</p>}
            {readError ? <p role="alert">{readError}</p> : !prepared.length && <p>Save a casting circle from the Lab to prepare a spell.</p>}
            {stacks.map(({ id, spell, quantity }) => <div className="grimoire-index-row" key={id}>
              <button type="button" className="book-page" aria-pressed={selection?.kind === "prepared" && selection.id === id}
                onClick={() => setSelection({ kind: "prepared", id })}>
                <SpellPreview drawing={spell.inscription} colors={spell.strokeColors} thumbnail prepared />
                <span><strong>{spell.name}</strong><small>{durations[spell.inscription.time]}</small></span>
              </button>
              {(settings.allowSpellDuplication || quantity > 1) && <div className="prepared-quantity">
                {settings.allowSpellDuplication && <button className="library-action" type="button" disabled={busy || quantity <= 1}
                  aria-label={`Remove a copy of ${spell.name}`} onClick={() => void adjustQuantity(id, -1)}>&minus;</button>}
                <span aria-live="polite" aria-label={`Quantity: ${quantity}`}>{quantity}</span>
                {settings.allowSpellDuplication && <button className="library-action" type="button" disabled={busy}
                  aria-label={`Add a copy of ${spell.name}`} onClick={() => void adjustQuantity(id, 1)}>+</button>}
              </div>}
            </div>)}
            {spellReferences.length > 0 && <h3>Spell References</h3>}
            {spellReferences.map(spell => <div className="grimoire-index-row" key={spell.id}>
              <button type="button" className="book-page" aria-pressed={selection?.kind === "reference" && selection.id === spell.id}
                onClick={() => setSelection({ kind: "reference", id: spell.id })}>
                <SpellPreview drawing={spell.inscription} thumbnail prepared />
                <span><strong>{spell.name}</strong></span>
              </button>
            </div>)}
          </section>
          {page ? <SpellPage spell={page} prepared={!!preparedPage} inkCost={preparedPage && preparedSpellInk(localStorage, preparedPage)} castError={castError?.id === preparedPage?.id ? castError?.message : undefined} busy={busy} casting={!!casting} burnDirection={casting?.burnDirection} burnPace={casting?.burnPace} onCastComplete={() => setCasting(null)} onClose={() => { setSelection(null); setCastError(undefined); }}
            onEdit={() => openDrawing(page)} onCast={() => { if (inspected) void cast(inspected.id); }} />
            : <section className="grimoire-page grimoire-detail grimoire-blank"><p>Select a spell to open its page.</p></section>}
        </div>} />
      {selected && <section className="library-group"><h3>{selected.name}</h3>{selected.notes && <p className="lab-entry-notes">{selected.notes}</p>}
        <button type="button" onClick={() => setSelected(null)}>Close</button></section>}
    </div>}
  </div>;
}
