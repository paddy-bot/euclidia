import { useEffect, useRef, useState, type ChangeEvent } from "react";
import type { Section } from "./Navigation";
import Practice from "./Practice";
import PlayerBook, { readLocal, type RecordedSpell, type RecordedRune } from "./PlayerBook";
import SpellWorkshop from "./SpellWorkshop";
import SpellPreview from "./SpellPreview";
import SpellbookLibrary from "./SpellbookLibrary";
import { TransferIcon } from "./LibraryTransfer";
import { exportGrimoireSpells, parsePreparedGrant } from "../engine/grimoireTransfer";
import type { GameSettings } from "../settings/game";
import { durations } from "../engine/evaluation";
import CharacterSheet from "./CharacterSheet";
import { complexityIssue, playerCastingLimits } from "../engine/castingPolicy";
import { changePreparedQuantity, consumePreparedSpell, groupPreparedSpells, loadPreparedSpells, redeemPreparedGrant, remainingInk, withPreparedSpellLock, type PreparedSpell } from "../engine/preparedSpells";

const formatInk = (value: number) => value.toLocaleString(undefined, { maximumFractionDigits: 2 });

export default function PlayerArea({ settings, affinityElement, section, onSectionChange }: {
  settings: GameSettings; affinityElement: string; section: Section; onSectionChange: (section: Section) => void;
}) {
  const [book, setBook] = useState(() => readLocal<RecordedSpell[]>("euclidia.grimoire.v1", []));
  const runes = readLocal<RecordedRune[]>("euclidia.personalSigils.v1", []);
  const [selected, setSelected] = useState<RecordedSpell | null>(null);
  const [selection, setSelection] = useState<string | null>(null);
  const spellFile = useRef<HTMLInputElement>(null);
  const [transferMessage, setTransferMessage] = useState("");
  const [transferError, setTransferError] = useState("");
  const [readingFile, setReadingFile] = useState(false);
  const [casting, setCasting] = useState<(PreparedSpell & { burnDirection: number; burnPace: number; instant?: boolean }) | null>(null);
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
  const inspected = stacks.find(stack => stack.id === selection)?.spell;
  async function importSpells(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    setReadingFile(true);
    setTransferMessage("");
    setTransferError("");
    try {
      const grant = parsePreparedGrant(await file.text());
      const added = await withPreparedSpellLock(() => redeemPreparedGrant(localStorage, grant, settings.playerConnectionStageLimit));
      setTransferMessage(added ? `Added ${added} prepared ${added === 1 ? "copy" : "copies"} of ${grant.spell.name}.` : "These prepared copies were already imported.");
    } catch (cause) {
      setTransferError(cause instanceof Error ? cause.message : "Could not import spells.");
    } finally {
      setReadingFile(false);
    }
  }

  function downloadSpells() {
    const file = exportGrimoireSpells(prepared, []);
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
      if (stacks.find(stack => stack.id === selection)?.quantity === 1) setSelection(null);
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

  if (section === "library") return <div className="role-dashboard" data-section={section}>
    <div className="role-section"><SpellbookLibrary /></div>
  </div>;

  return <div className="role-dashboard" data-section={section}>
    {showLab ? <Practice scope="player" onPreparedRegisteredSpell={() => onSectionChange("book")} allowPreparation={settings.allowGrimoire} allowSpellDuplication={settings.allowSpellDuplication} allowReference={settings.allowReference}
      diameter={settings.matrixDiameter} feetPerUnit={settings.feetPerUnit} connectionStageLimit={settings.playerConnectionStageLimit}
      affinityElement={affinityElement} affinityMultiplier={settings.affinityMultiplier} elementConstants={settings.elementConstants} />
    : <div className="role-section">
      <PlayerBook page="Grimoire" book={book}
        onChange={next => { setBook(next); localStorage.setItem("euclidia.grimoire.v1", JSON.stringify(next)); }}
        onOpen={setSelected} allowGrimoire={settings.allowGrimoire} allowReference={settings.allowReference}
        personalRunes={runes} onRunesChange={next => {
          localStorage.setItem("euclidia.personalSigils.v1", JSON.stringify(next));
          refreshStorage(value => value + 1);
        }}
        preparedSpells={<div className="grimoire-spread grimoire-casting-spread">
          {casting ? <section className="grimoire-page grimoire-detail grimoire-prepared-preview" aria-label={casting.name}>
              <div className="section-heading"><h2>{casting.name}</h2></div>
              <div className="grimoire-prepared-canvas">
                <SpellPreview drawing={casting.inscription} colors={casting.strokeColors} prepared animated
                  burnDirection={casting.burnDirection} burnPace={casting.burnPace} onAnimationComplete={() => setCasting(null)} />
              </div>
              <div className="prepared-cast-announcement" role="status">{casting.name} cast. {casting.instant ? "Ink spent." : "Prepared copy consumed."}</div>
            </section>
            : <section className="grimoire-page grimoire-detail grimoire-editor" aria-label="Spell editor">
              <SpellWorkshop key={inspected?.id ?? "instant"} scope="player"
                draftKey="euclidia.playerInstantSpellDraft.v1"
                instantSigilCapacity={inspected ? undefined : settings.instantSigilCapacity}
                instantMaxInk={settings.maxInk} onInstantCast={spell => setCasting({
                  ...spell, instant: true, burnDirection: Math.random() * 360, burnPace: Math.floor(Math.random() * 4),
                })} diameter={settings.matrixDiameter}
                preparedCast={inspected && {
                  spell: inspected,
                  busy,
                  error: castError?.id === inspected.id ? castError.message : undefined,
                  onClose: () => { setSelection(null); setCastError(undefined); },
                  onCast: () => void cast(inspected.id),
                }}
                connectionStageLimit={settings.playerConnectionStageLimit} feet={settings.feetPerUnit}
                affinityElement={affinityElement} affinityMultiplier={settings.affinityMultiplier} elementConstants={settings.elementConstants} />
            </section>}
          <section className="grimoire-page grimoire-index" aria-label="Spell index">
            <div className="section-heading library-transfer-heading">
              <h2>Prepared Spells</h2>
              <div className="library-transfer-actions">
                <input ref={spellFile} type="file" accept=".json,application/json" hidden onChange={importSpells} />
                <button type="button" aria-label="Import prepared copies" disabled={readingFile} onClick={() => spellFile.current?.click()}><TransferIcon direction="import" /></button>
                <button type="button" aria-label="Export spell designs" disabled={!prepared.length} onClick={downloadSpells}><TransferIcon direction="export" /></button>
              </div>
            </div>
            {transferMessage && <p role="status">{transferMessage}</p>}
            {transferError && <p role="alert">{transferError}</p>}
            {error && <p role="alert">{error}</p>}
            {!readError && <p>Ink: {formatInk(ink)} / {formatInk(settings.maxInk)}</p>}
            {readError ? <p role="alert">{readError}</p> : !prepared.length && <p>Save a casting circle to add a prepared spell.</p>}
            <div className="grimoire-prepared-list">
            {stacks.map(({ id, spell, quantity }) => <div className="grimoire-index-row" key={id}>
              <button type="button" className="book-page" aria-pressed={selection === id}
                onClick={() => { setCastError(undefined); setSelection(current => current === id ? null : id); }}>
                <SpellPreview drawing={spell.inscription} colors={spell.strokeColors} thumbnail prepared />
                <span><strong>{spell.name}</strong><small>{durations[spell.inscription.time]}</small></span>
              </button>
              {(settings.allowSpellDuplication || quantity > 1) && <div className="prepared-quantity">
                {settings.allowSpellDuplication && <button className="library-action" type="button" disabled={busy || quantity <= 1}
                  aria-label={`Remove a copy of ${spell.name}`} onClick={() => void adjustQuantity(id, -1)}>&minus;</button>}
                <span aria-live="polite" aria-label={`Quantity: ${quantity}`}>{quantity}</span>
                {settings.allowSpellDuplication && !spell.grantId && <button className="library-action" type="button" disabled={busy || !!complexityIssue(spell.inscription, playerCastingLimits(settings.playerConnectionStageLimit))}
                  aria-label={`Add a copy of ${spell.name}`} onClick={() => void adjustQuantity(id, 1)}>+</button>}
              </div>}
            </div>)}
            </div>
          </section>
        </div>} />
      {selected && <section className="library-group"><h3>{selected.name}</h3>{selected.notes && <p className="lab-entry-notes">{selected.notes}</p>}
        <button type="button" onClick={() => setSelected(null)}>Close</button></section>}
    </div>}
  </div>;
}
