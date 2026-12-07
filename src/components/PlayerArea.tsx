import { useEffect, useRef, useState } from "react";
import type { Section } from "./Navigation";
import Practice from "./Practice";
import PlayerBook, { readLocal, type RecordedSpell, type RecordedRune } from "./PlayerBook";
import SpellPreview from "./SpellPreview";
import type { GameSettings } from "../settings/game";
import { durations } from "../engine/evaluation";
import { consumePreparedSpell, loadPreparedSpells, withPreparedSpellLock, type PreparedSpell } from "../engine/preparedSpells";

function CastScene({ spell, onClose }: { spell: PreparedSpell; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => { element?.close(); };
  }, []);

  return <dialog ref={dialog} className="witch-confirm prepared-cast-dialog" aria-labelledby="prepared-cast-title"
    onCancel={event => { event.preventDefault(); onClose(); }}>
    <h2 id="prepared-cast-title">{spell.name}</h2>
    <SpellPreview drawing={spell.inscription} colors={spell.strokeColors} prepared animated />
    <div role="status">
      <p>{durations[spell.inscription.time]}</p>
      {spell.manifestations.map((effect, index) => <p key={index}>{effect.replace(/\bDefensive Power\b/g, "Power")}</p>)}
      <p>Prepared copy consumed.</p>
    </div>
    <div className="witch-confirm-actions"><button type="button" autoFocus onClick={onClose}>Done</button></div>
  </dialog>;
}

export default function PlayerArea({ settings, affinityElement, section, onSectionChange }: {
  settings: GameSettings; affinityElement: string; section: Section; onSectionChange: (section: Section) => void;
}) {
  const [book, setBook] = useState(() => readLocal<RecordedSpell[]>("witchcraft.grimoire.v1", []));
  const [runes, setRunes] = useState(() => readLocal<RecordedRune[]>("witchcraft.personalSigils.v1", []));
  const [selected, setSelected] = useState<RecordedSpell | null>(null);
  const [inspectedId, setInspectedId] = useState<string | null>(null);
  const [casting, setCasting] = useState<PreparedSpell | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const consuming = useRef(false);
  const [, refreshStorage] = useState(0);

  useEffect(() => {
    const refresh = () => refreshStorage(value => value + 1);
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, []);

  const showLab = section === "lab" || !settings.allowGrimoire;
  let prepared: PreparedSpell[] = [];
  let readError = "";
  if (settings.allowGrimoire) {
    try { prepared = loadPreparedSpells(localStorage); }
    catch { readError = "The prepared spell library could not be read."; }
  }
  const inspected = prepared.find(spell => spell.id === inspectedId);

  function inspect(id: string) {
    setError("");
    setInspectedId(id);
    onSectionChange("lab");
  }

  async function cast(id: string) {
    if (!settings.allowGrimoire || consuming.current || casting) return;
    consuming.current = true;
    setBusy(true);
    setError("");
    try {
      const spell = await withPreparedSpellLock(() => consumePreparedSpell(localStorage, id));
      setCasting(spell);
      setInspectedId(null);
      onSectionChange("book");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to cast this prepared spell.");
    } finally {
      consuming.current = false;
      setBusy(false);
    }
  }

  return <div className="role-dashboard" data-section={section}>
    {error && <p role="alert">{error}</p>}
    {showLab && inspected ? <div className="role-section">
      <section className="library-group prepared-inspection">
        <div className="section-heading">
          <h2>{inspected.name}</h2>
          <button type="button" onClick={() => setInspectedId(null)}>Return to Drawing</button>
        </div>
        <SpellPreview drawing={inspected.inscription} colors={inspected.strokeColors} prepared />
        <p>{inspected.inscription.angle}° · {durations[inspected.inscription.time]}</p>
        {inspected.manifestations.map((effect, index) => <p key={index}>{effect.replace(/\bDefensive Power\b/g, "Power")}</p>)}
        <div className="registry-editor-actions">
          <button type="button" disabled={busy} onClick={() => void cast(inspected.id)}>Cast</button>
          <button type="button" onClick={() => { setInspectedId(null); onSectionChange("book"); }}>Back to Grimoire</button>
        </div>
      </section>
    </div> : showLab ? <Practice scope="player" allowPreparation={settings.allowGrimoire}
      diameter={settings.matrixDiameter} geometryMode={settings.geometryMode} feetPerUnit={settings.feetPerUnit}
      detailed={settings.showDetailedSpellData} affinityElement={affinityElement} affinityMultiplier={settings.affinityMultiplier} />
    : <div className="role-section">
      <PlayerBook sigilKey="witchcraft.playerWorkshopSigils.v1" page="Grimoire" book={book}
        onChange={next => { setBook(next); localStorage.setItem("witchcraft.grimoire.v1", JSON.stringify(next)); }}
        onOpen={setSelected} allowGrimoire={settings.allowGrimoire} allowReference={settings.allowReference}
        personalRunes={runes} onRunesChange={next => {
          setRunes(next);
          localStorage.setItem("witchcraft.personalSigils.v1", JSON.stringify(next));
        }}
        preparedSpells={<section className="library-group collection-grid prepared-spells">
          <h2>Prepared Spells</h2>
          {readError ? <p role="alert">{readError}</p> : !prepared.length && <p>Save a casting circle from the Lab to prepare a spell.</p>}
          {prepared.map(spell => <div className="book-row" key={spell.id}>
            <button type="button" className="book-page" aria-label={`Inspect ${spell.name} in the Lab`} onClick={() => inspect(spell.id)}>
              <SpellPreview drawing={spell.inscription} colors={spell.strokeColors} thumbnail prepared />
              <span><strong>{spell.name}</strong><small>{spell.inscription.angle}° · {durations[spell.inscription.time]}</small></span>
            </button>
            <button type="button" aria-label={`Cast ${spell.name}`} disabled={busy} onClick={() => void cast(spell.id)}>Cast</button>
          </div>)}
        </section>} />
      {selected && <section className="library-group"><h3>{selected.name}</h3><p>{selected.notes}</p>
        <button type="button" onClick={() => setSelected(null)}>Close</button></section>}
    </div>}
    {casting && <CastScene spell={casting} onClose={() => setCasting(null)} />}
  </div>;
}
