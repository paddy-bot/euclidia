import { loadLocalResearch } from "../engine/localResearch";
import { isInkInventoryItem } from "../settings/inkMigration";
import { elementDisplayName } from "../engine/elementalLaws";
import { lazy, Suspense, useEffect, useState, type FormEvent } from "react";
import { addActiveSpell, endActiveSpell, loadActiveSpells, loadActiveMagic, loadCastHistory, refillInk, remainingInk, remainingMaterial, setRemainingMaterial, withPreparedSpellLock } from "../engine/preparedSpells";
import { COMMON_INK, isArchivedInscriptionMaterial, loadInscriptionMaterials } from "../engine/inscriptionMaterials";
import { loadRunes } from "../engine/runes";
import type { GameSettings } from "../settings/game";
import CastingCircleHelp from "./CastingCircleHelp";

import { characterKey, loadCharacter, type Character } from "../settings/character";

const ActiveMagic = lazy(() => import("./ActiveMagic"));
const number = (value: number) => value.toLocaleString(undefined, { maximumFractionDigits: 2 });

export default function CharacterSheet({ settings, affinityElement }: { settings: GameSettings; affinityElement: string }) {
  const { maxInk } = settings;
  const research = loadLocalResearch();
  const discoveries = research.filter(entry => entry.response?.discovery).length;
  const [character, setCharacter] = useState(loadCharacter);
  const [itemName, setItemName] = useState("");
  const [healthAdjustment, setHealthAdjustment] = useState("");
  const [spellName, setSpellName] = useState("");
  const [spellDuration, setSpellDuration] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [, refresh] = useState(0);

  useEffect(() => {
    function onStorage(event: StorageEvent) {
      if (event.key === characterKey || event.key === null) setCharacter(loadCharacter());
      refresh(version => version + 1);
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  function save(next: Character) {
    try {
      localStorage.setItem(characterKey, JSON.stringify(next));
      setCharacter(next);
      setError("");
      return true;
    } catch {
      setError("Could not save the character sheet.");
      return false;
    }
  }

  async function updateResources(write: () => void) {
    setBusy(true);
    setError("");
    try {
      await withPreparedSpellLock(write);
      refresh(version => version + 1);
      return true;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update the character sheet.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  function addItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!itemName.trim()) return;
    if (save({ ...character, inventory: [...character.inventory, { id: crypto.randomUUID(), name: itemName.trim(), quantity: 1 }] })) setItemName("");
  }

  const adjustment = Number(healthAdjustment);
  const canAdjustHealth = Number.isSafeInteger(adjustment) && adjustment > 0;

  function adjustHealth(direction: -1 | 1) {
    if (!canAdjustHealth) return;
    const health = Math.max(0, Math.min(character.maxHealth, character.health + direction * adjustment));
    if (save({ ...character, health })) setHealthAdjustment("");
  }

  async function addSpell(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !spellName.trim()) return;
    if (await updateResources(() => addActiveSpell(localStorage, spellName, spellDuration))) {
      setSpellName("");
      setSpellDuration("");
    }
  }

  let resources: { ink: number; active: ReturnType<typeof loadActiveSpells>; history: ReturnType<typeof loadCastHistory>; campaign: ReturnType<typeof loadActiveMagic> } | undefined;
  try {
    resources = { ink: remainingInk(localStorage, maxInk), active: loadActiveSpells(localStorage), history: loadCastHistory(localStorage), campaign: loadActiveMagic(localStorage) };
  } catch {
    // Preserve unreadable Grimoire data and show the error alongside the sheet.
  }

  return <section className="character-sheet" aria-label="Character sheet">
    <div className="dm-section-header"><h2>Witch's Dossier</h2><CastingCircleHelp topic="character" /></div>
    <div className="character-identity">
      {character.portrait && <img src={character.portrait} alt={character.name ? `Portrait of ${character.name}` : "Witch portrait"} />}
      <div>
        <label className="character-field character-name">Name
          <input value={character.name} onChange={event => save({ ...character, name: event.target.value })} />
        </label>
        <details><summary>Portrait</summary>
          <label className="file-control">Upload portrait
            <input type="file" accept="image/png,image/jpeg,image/webp" onChange={event => {
              const file = event.target.files?.[0];
              if (!file) return;
              if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 500_000) {
                setError("Choose a PNG, JPEG, or WebP portrait under 500 KB.");
                return;
              }
              const reader = new FileReader();
              reader.onload = () => {
                if (typeof reader.result === "string") save({ ...loadCharacter(), portrait: reader.result });
              };
              reader.onerror = () => setError("The portrait could not be read.");
              reader.readAsDataURL(file);
            }} />
          </label>
          {character.portrait && <button type="button" onClick={() => save({ ...character, portrait: undefined })}>Remove portrait</button>}
        </details>
      </div>
    </div>
    {(!resources || error) && <p role="alert">{error || "Could not read the Grimoire’s Ink and active spells."}</p>}

    <div className="character-grid">
      <section className="dm-panel character-vitals">
        <h3>Health</h3>
        <progress className="character-health" aria-label="Current health" max={character.maxHealth} value={character.health} />
        <div className="character-controls">
          <label className="character-field">Current Health
            <input type="number" min={0} max={character.maxHealth} value={character.health} onChange={event => {
              const health = event.target.valueAsNumber;
              if (Number.isSafeInteger(health)) save({ ...character, health: Math.max(0, Math.min(health, character.maxHealth)) });
            }} />
          </label>
          <label className="character-field">Max Health
            <input type="number" min={1} value={character.maxHealth} onChange={event => {
              const maxHealth = event.target.valueAsNumber;
              if (Number.isSafeInteger(maxHealth) && maxHealth >= 1) save({ ...character, maxHealth, health: Math.min(character.health, maxHealth) });
            }} />
          </label>
        </div>
        <form className="character-controls" onSubmit={event => event.preventDefault()}>
          <input type="number" min={1} step={1} aria-label="Health adjustment" placeholder="Amount"
            value={healthAdjustment} onChange={event => setHealthAdjustment(event.target.value)} />
          <button className="reset-button" type="button" disabled={!canAdjustHealth || character.health === 0}
            onClick={() => adjustHealth(-1)}>Take Damage</button>
          <button className="reset-button" type="button" disabled={!canAdjustHealth || character.health === character.maxHealth}
            onClick={() => adjustHealth(1)}>Heal</button>
        </form>
      </section>
      <section className="dm-panel">
        <h3>Magical proficiency</h3>
        <p>{settings.instantSigilCapacity} instant sigils · {settings.playerConnectionStageLimit} connection stages · {loadRunes().filter(rune => rune.active).length} available runes{affinityElement && ` · ${elementDisplayName(affinityElement)} affinity`}</p>
        <h3>Research</h3>
        <p>{research.length} proposals submitted / {discoveries} published discoveries</p>
        <h3>Inscription reserves</h3>
        {resources && <ul className="inscription-reserves">{loadInscriptionMaterials().filter(material => !isArchivedInscriptionMaterial(material) && material.active && !material.gmOnly).map(material => {
          const available = remainingMaterial(localStorage, material.id, maxInk);
          return <li key={material.id}>
            <span className="material-swatch" style={{ background: material.color }} />{material.name}
            {material.id === COMMON_INK ? ` · ${number(available ?? 0)} / ${number(maxInk)} ${material.unit}` :
              <label> Quantity ({material.unit}) <input key={available} type="number" min={0} step="any" defaultValue={available ?? ""}
                aria-label={`Quantity of ${material.name}`} onBlur={async event => {
                  const quantity = event.currentTarget.valueAsNumber;
                  if (!Number.isFinite(quantity) || quantity < 0 || quantity === available) return;
                  try {
                    await withPreparedSpellLock(() => setRemainingMaterial(localStorage, material.id, quantity));
                    refresh(version => version + 1);
                  } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not save material quantity."); }
                }} /></label>}
          </li>;
        })}</ul>}
        <div className="character-controls">
          <button className="reset-button" type="button" disabled={busy || !resources || resources.ink >= maxInk}
            onClick={() => void updateResources(() => refillInk(localStorage))}>Refill Common Ink (local testing)</button>
        </div>
      </section>

      <section className="dm-panel">
        <h3>Inventory</h3>
        <form className="character-controls" onSubmit={addItem}>
          <input aria-label="New item name" placeholder="Item name" value={itemName} onChange={event => setItemName(event.target.value)} />
          <button className="reset-button" disabled={!itemName.trim()}>Add Item</button>
        </form>
        {character.inventory.length === 0 && <p className="dm-panel-note">No items recorded.</p>}
        <ul className="character-list">
          {character.inventory.map(item => <li key={item.id}>
            <span>{item.name}</span>
            <input type="number" aria-label={`Quantity of ${item.name}`} min={0} step={isInkInventoryItem(item) ? "any" : 1} value={item.quantity} onChange={event => {
              const quantity = event.target.valueAsNumber;
              if ((isInkInventoryItem(item) ? Number.isFinite(quantity) : Number.isSafeInteger(quantity)) && quantity >= 0) save({ ...character, inventory: character.inventory.map(entry => entry.id === item.id ? { ...entry, quantity } : entry) });
            }} />
            <button className="reset-button" type="button" aria-label={`Remove ${item.name}`} onClick={() => save({ ...character, inventory: character.inventory.filter(entry => entry.id !== item.id) })}>Remove</button>
          </li>)}
        </ul>
      </section>

      <section className="dm-panel character-active-magic">
        <h3>Active Magic</h3>
        {resources && <Suspense fallback={<p>Loading Active Magic…</p>}>
          <ActiveMagic campaign={resources.campaign} busy={busy} update={updateResources} />
        </Suspense>}
      </section>
      <section className="dm-panel">
        <h3>Manual spell notes</h3>
        <form className="character-controls" onSubmit={addSpell}>
          <input aria-label="Active spell name" placeholder="Spell name" value={spellName} onChange={event => setSpellName(event.target.value)} />
          <input aria-label="Active spell duration" placeholder="Duration (optional)" value={spellDuration} onChange={event => setSpellDuration(event.target.value)} />
          <button className="reset-button" disabled={busy || !resources || !spellName.trim()}>Add note</button>
        </form>
        {resources?.active.length === 0 && <p className="dm-panel-note">No manual spell notes.</p>}
        <ul className="character-list">
          {resources?.active.map(spell => <li key={spell.id}>
            <span>{spell.name}{spell.duration && <small>{spell.duration}</small>}</span>
            <button className="reset-button" type="button" disabled={busy} aria-label={`Remove note for ${spell.name}`} onClick={() => void updateResources(() => endActiveSpell(localStorage, spell.id))}>Remove note</button>
          </li>)}
        </ul>
      </section>
      <section className="dm-panel">
        <h3>Character Notes</h3>
        <label className="character-field">
          <textarea aria-label="Character notes" rows={5} value={character.notes ?? ""}
            onChange={event => save({ ...character, notes: event.target.value })} />
        </label>
      </section>
      <section className="dm-panel">
        <h3>Recent Casts</h3>
        {resources?.history.length === 0 && <p className="dm-panel-note">No spells cast yet.</p>}
        <ul className="character-list">
          {resources?.history.map(cast => <li key={`${cast.id}:${cast.timestamp}`}>
            <span>{cast.name}<small>{cast.duration} · {number(cast.inkCost)} {cast.material?.unit || (cast.material ? cast.material.name : "ink")}</small></span>
            <time dateTime={new Date(cast.timestamp).toISOString()}>{new Date(cast.timestamp).toLocaleString()}</time>
          </li>)}
        </ul>
      </section>
    </div>
  </section>;
}
