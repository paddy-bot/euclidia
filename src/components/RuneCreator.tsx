import { spellDependents } from "../engine/runeRegistryClient";
import { canonicalElement, defaultIntrinsicEnergy, elementalFamily, MAGICAL_FAMILIES, runeMagicalFamily, type ElementId, type MagicalFamily } from "../engine/elementalLaws";
import { saveOnEnter } from "./saveOnEnter";
import LibraryTransfer from "./LibraryTransfer";
import InlineColorPicker from "./InlineColorPicker";
import { memo, useEffect, useRef, useState } from "react";

import { countRuneSegments, findRuneGeometryConflict } from "../engine/recognition";
import ConfirmDialog from "./ConfirmDialog";

import CastingMatrix from "./CastingMatrix";
import MatrixDrawing, { HistoryArrow } from "./MatrixDrawing";

import type { DrawingMode } from "./MatrixDrawing";

import {
  loadRunes,
  getGlowColor,
  saveRune,
  setAllRunesActive,
  deleteRune,
  inferRuneCategory,
  RUNE_TIERS,
  isPrimordialIdentity,
} from "../engine/runes";

import type {
  Rune,
  RunePoint,
  Stroke,
} from "../engine/runes";

interface Props {
  diameter: number;
}

interface DrawingState {
  strokes: Stroke[];
  temporalIndex: number;
}

interface History {
  past: DrawingState[];
  present: DrawingState;
  future: DrawingState[];
}

function emptyHistory(): History {
  return {
    past: [],
    present: {
      strokes: [],
      temporalIndex: 0,
    },
    future: [],
  };
}

function checkpoint(history: History): History {
  return {
    ...history,
    past: [...history.past, history.present],
    future: [],
  };
}

function undoHistory(history: History): History {
  if (!history.past.length) return history;

  return {
    past: history.past.slice(0, -1),
    present: history.past[history.past.length - 1],
    future: [history.present, ...history.future],
  };
}

function redoHistory(history: History): History {
  if (!history.future.length) return history;

  return {
    past: [...history.past, history.present],
    present: history.future[0],
    future: history.future.slice(1),
  };
}

const RunePreview = memo(function RunePreview({ rune }: { rune: Rune }) {
  const points = rune.strokes.flat();

  if (!points.length) {
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <circle
          cx="32"
          cy="32"
          r="3"
          fill="var(--matrix-accent)"
        />
      </svg>
    );
  }

  const minX = Math.min(...points.map(p => p.x));
  const maxX = Math.max(...points.map(p => p.x));
  const minY = Math.min(...points.map(p => p.y));
  const maxY = Math.max(...points.map(p => p.y));

  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;

  const extent = Math.max(
    maxX - minX,
    maxY - minY,
    1
  );

  const scale = 44 / extent;

  return (
    <svg
      viewBox="0 0 64 64"
      width="100%"
      height="100%"
      aria-hidden="true"
    >
      {rune.strokes.map((stroke, index) => (
        <polyline
          key={index}
          points={stroke.map(point =>
            `${32 + (point.x - centerX) * scale},` +
            `${32 - (point.y - centerY) * scale}`
          ).join(" ")}
          fill="none"
          stroke={getGlowColor(rune)}
          style={{ filter: `drop-shadow(0 0 3px ${getGlowColor(rune)})` }}
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </svg>
  );
});

export default function RuneCreator({
  diameter,
}: Props) {

  const rootRef = useRef<HTMLDivElement>(null);

  const [history, setHistory] = useState(emptyHistory);

  const [mode, setMode] =
    useState<DrawingMode>("draw");

  const [start, setStart] =
    useState<RunePoint | null>(null);

  const [name, setName] = useState("");
  const [glowColor, setGlowColor] = useState<string | undefined>(undefined);
  const [magicalFamily, setMagicalFamily] = useState<MagicalFamily>();
  const [selectedTier, setTier] = useState<NonNullable<Rune["tier"]>>("Fundamental");
  const [runeQuery, setRuneQuery] = useState("");
  const [runeFamily, setRuneFamily] = useState("");
  const [runeSort, setRuneSort] = useState("existing");
  const [intrinsicEnergy, setIntrinsicEnergy] = useState<number>();
  const [tierFilter, setTierFilter] = useState("");
  const [description, setDescription] = useState("");


  const [arrayControls, setArrayControls] = useState<HTMLDivElement | null>(null);
  const [runes, setRunes] = useState(loadRunes);

  const [editingId, setEditingId] =
    useState<string | null>(null);

  const [expandedId, setExpandedId] =
    useState<string | null>(null);

  const [draggingId, setDraggingId] =
    useState<string | null>(null);

  const [dropTarget, setDropTarget] =
    useState<"active" | "inactive" | null>(null);

  const [editorDiameter, setEditorDiameter] =
    useState(diameter);

  const [message, setMessage] = useState("");

  const { strokes, temporalIndex } = history.present;
  const existingRune = runes.find(rune => rune.id === editingId);
  const unchangedGeometry = existingRune && JSON.stringify(strokes) === JSON.stringify(existingRune.strokes);
  const category = inferRuneCategory(strokes) ?? (unchangedGeometry ? existingRune.category : undefined);
  const savedIdentity = existingRune?.category === "Element" ? canonicalElement(existingRune) : undefined;
  const elementId = existingRune?.elementId ?? (savedIdentity && elementalFamily(savedIdentity) ? savedIdentity as ElementId : undefined);
  const identity = canonicalElement({ name, elementId });
  const identityFamily = elementalFamily(identity);
  const primordial = category === "Element" && isPrimordialIdentity(identity);
  const tier = primordial ? "Great" : selectedTier;
  const classification = primordial ? "Primordial" : "Enhanced";
  const selectedFamily = identityFamily ?? magicalFamily;

  const visibleRunes = runes.filter(rune => {
    const family = rune.category === "Element" ? runeMagicalFamily(rune) : "Modifier";
    return (!runeFamily || family === runeFamily) &&
      (!tierFilter || (rune.tier ?? "Fundamental") === tierFilter) &&
      [rune.name, rune.description, family, rune.tier ?? "Fundamental"].some(value => value?.toLowerCase().includes(runeQuery.trim().toLowerCase()));
  });
  if (runeSort === "name") visibleRunes.sort((a, b) => a.name.localeCompare(b.name));
  const activeRunes = visibleRunes.filter(rune => rune.active);
  const inactiveRunes = visibleRunes.filter(rune => !rune.active);

  const [confirmation, setConfirmation] = useState<{title:string; action:()=>void; rune?:Rune} | null>(null);
  const canSave =
    !!category && name.trim().length > 0 &&
    countRuneSegments(strokes) >= 2;

  const hasChanges = existingRune
    ? (
        editorDiameter !== existingRune.diameter ||
        name !== existingRune.name ||
        glowColor !== existingRune.glowColor ||
        description !== existingRune.description ||
        category !== existingRune.category ||
        (category === "Element" && selectedFamily !== runeMagicalFamily(existingRune)) ||
        tier !== (existingRune.tier ?? "Fundamental") ||
        intrinsicEnergy !== existingRune.intrinsicEnergy ||
        temporalIndex !== existingRune.temporalIndex ||
        JSON.stringify(strokes) !==
          JSON.stringify(existingRune.strokes)
      )
    : (
        name !== "" ||
        glowColor !== undefined ||
        description !== "" || tier !== "Fundamental" ||
        magicalFamily !== undefined ||
        strokes.length > 0 ||
        temporalIndex !== 0
      );

  function recordHistory() {
    setHistory(previous => checkpoint(previous));
    setMessage("");
  }

  function changeStrokes(next: Stroke[]) {
    setMessage("");
    setHistory(previous => ({
      ...previous,
      present: {
        ...previous.present,
        strokes: next,
      },
    }));
  }

  function changeMode(next: DrawingMode) {
    setMode(next);
    setStart(null);
  }

  function undo() {
    setHistory(undoHistory);
    setStart(null);
  }

  function redo() {
    setHistory(redoHistory);
    setStart(null);
  }

  function clear() {
    setMessage("");
    if (strokes.length || temporalIndex) {
      setHistory(previous => ({
        ...checkpoint(previous),
        present: {
          strokes: [],
          temporalIndex: 0,
        },
      }));
    }

    setStart(null);
  }

  function resetEditor() {
    setEditingId(null);
    setEditorDiameter(diameter);

    setName("");
    setGlowColor(undefined);
    setDescription("");
    setMagicalFamily(undefined);
    setIntrinsicEnergy(undefined);
    setTier("Fundamental");

    setHistory(emptyHistory());
    setStart(null);
    setMode("draw");
  }

  function closeEditor() {
    if (hasChanges) { setConfirmation({title:"Discard unsaved changes?",action:()=>{resetEditor();setMessage("");}}); return; }
    resetEditor();
    setMessage("");
    
  }

  function editRune(rune: Rune) {
    if (hasChanges) { setConfirmation({title:"Discard unsaved changes?",action:()=>loadEditor(rune)}); return; }
    loadEditor(rune);
  }
  function loadEditor(rune: Rune) {
    

    setEditingId(rune.id);
    setEditorDiameter(rune.diameter);

    setName(rune.name);
    setGlowColor(rune.glowColor);
    setDescription(rune.description);
    setMagicalFamily(rune.category === "Element" ? rune.magicalFamily : undefined);
    setIntrinsicEnergy(rune.intrinsicEnergy);
    setTier(rune.tier ?? "Fundamental");

    setHistory({
      past: [],
      present: {
        strokes: rune.strokes,
        temporalIndex: rune.temporalIndex,
      },
      future: [],
    });

    setStart(null);
    setMode("draw");
    setMessage("");
    setExpandedId(null);
  }

  async function save() {

    if (!name.trim()) {
      setMessage("Enter a name for the rune.");
      return;
    }

    if (countRuneSegments(strokes) < 2) {
      setMessage("A rune requires at least two nonredundant segments.");
      return;
    }

    if (!category) {
      setMessage("Draw the rune entirely on the inner or outer grid.");
      return;
    }

    const rune: Rune = {
      ...existingRune,
      id: editingId ?? crypto.randomUUID(),
      name: name.trim(),
      description: description.trim(),
      category,
      glowColor,
      tier,
      magicalFamily: category === "Element" ? selectedFamily : undefined,
      elementId: category === "Element" ? elementId ?? (identityFamily ? identity as ElementId : undefined) : undefined,
      greatClass: tier === "Great" ? classification : undefined,
      intrinsicEnergy,
      orientation: existingRune?.orientation ?? "Independent",
      diameter: editorDiameter,
      strokes,
      temporalIndex,
      active: existingRune?.active ?? false,
    };

    if (!unchangedGeometry) {
      const duplicate = findRuneGeometryConflict(rune, loadRunes());
      if (duplicate) {
        setMessage(`This geometry already recognizes as “${duplicate.name}”.`);
        return;
      }
    }

    try {
      await saveRune(rune);
      setRunes(loadRunes());

      setMessage(
        editingId
          ? `Updated "${rune.name}".`
          : `Saved "${rune.name}".`
      );

      
      resetEditor();
      setExpandedId(null);
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : "Unable to save rune.");
    }
  }

  function remove(rune: Rune) {
    const spells = spellDependents(rune.id);
    const warning = spells.length ? ` Dependent spells will need review (${spells.join(", ")}).` : "";
    setConfirmation({title:`Delete "${rune.name}"?${warning}`,rune,action:()=>deleteConfirmed(rune)});
  }
  async function deleteConfirmed(rune: Rune) {

    try {
      await deleteRune(rune.id);
      setRunes(loadRunes());

      if (editingId === rune.id) {
        resetEditor();
          }

      setExpandedId(null);
      setMessage(`Deleted "${rune.name}".`);
    } catch {
      setMessage("Unable to delete rune.");
    }
  }

  async function changeActivation(
    id: string,
    active: boolean
  ) {
    const rune = runes.find(
      item => item.id === id
    );

    if (!rune || rune.active === active) return;

    try {
      await saveRune({
        ...rune,
        active,
      });

      setRunes(loadRunes());
      setExpandedId(null);

      setMessage(
        active
          ? `Activated "${rune.name}".`
          : `Deactivated "${rune.name}".`
      );
    } catch {
      setMessage("Unable to update rune.");
    }
  }

  async function changeAllActivation(active: boolean) {
    try {
      await setAllRunesActive(active);
      setRunes(loadRunes());
      setExpandedId(null);
      setMessage(active ? "Activated all runes." : "Deactivated all runes.");
    } catch {
      setMessage("Unable to update runes.");
    }
  }

  // Keyboard shortcuts

  useEffect(() => {

    function handleKey(event: KeyboardEvent) {
      if (rootRef.current?.closest("[hidden]")) return;
      const key = event.key.toLowerCase();

      const command =
        event.ctrlKey || event.metaKey;

      const typing =
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement ||
        event.target instanceof HTMLSelectElement ||
        (
          event.target instanceof HTMLElement &&
          event.target.isContentEditable
        );

      // Save works even while typing in the form.

      if (command && key === "s") {
        event.preventDefault();

        if (!event.repeat) {
          save();
        }

        return;
      }

      // Escape lifts the pen.

      if (key === "escape") {
        if (typing && event.target instanceof HTMLElement && event.target.closest(".rune-controls")) {
          event.target.blur();
        }
        setStart(null);
        return;
      }

      // Preserve normal text editing shortcuts.

      if (typing) return;

      if (command && key === "z") {
        event.preventDefault();

        setHistory(
          event.shiftKey
            ? redoHistory
            : undoHistory
        );

        setStart(null);
        return;
      }

      if (command && key === "y") {
        event.preventDefault();
        setHistory(redoHistory);
        setStart(null);
        return;
      }

      if (
        command ||
        event.altKey ||
        event.repeat
      ) return;

      if (event.target instanceof Element && event.target.closest("dialog")) return;

      const nextMode = key === "d" ? "draw"
        : key === "e" ? "erase"
        : event.code === "KeyD" ? "draw"
        : event.code === "KeyE" ? "erase"
        : null;
      if (nextMode) {
        event.preventDefault();
        changeMode(nextMode);
      }
    }

    window.addEventListener("keydown", handleKey, true);

    return () => {
      window.removeEventListener("keydown", handleKey, true);
    };
  });

  const status =
    mode === "erase"
      ? "Click or drag across lines to erase."
      : start
        ? `Pen down at (${start.x}, ${start.y}) — select the next vertex.`
        : "Pen lifted — select a starting vertex.";

  function renderRune(rune: Rune) {
    return (
      <div
        key={rune.id}
        className={[
          "library-entry",
          editingId === rune.id ? "selected" : "",
          expandedId === rune.id ? "expanded" : "",
          draggingId === rune.id ? "dragging" : "",
        ].filter(Boolean).join(" ")}
        draggable
        onDragStart={event => {
          event.dataTransfer.setData(
            "text/plain",
            rune.id
          );

          event.dataTransfer.effectAllowed = "move";

          setDraggingId(rune.id);
          setExpandedId(null);
        }}
        onDragEnd={() => {
          setDraggingId(null);
          setDropTarget(null);
        }}
      >
        <div className="library-entry-main">
          <span
            className="drag-handle"
            title="Drag to activate or deactivate"
          >
            <svg
              width="12"
              height="20"
              viewBox="0 0 12 20"
              fill="currentColor"
            >
              {[4, 10, 16].map(y => (
                <g key={y}>
                  <circle cx="3" cy={y} r="1.3" />
                  <circle cx="9" cy={y} r="1.3" />
                </g>
              ))}
            </svg>
          </span>

          <button
            className="library-select"
            data-rune-tier={rune.tier ?? "Fundamental"}
            aria-expanded={expandedId === rune.id}
            title={rune.description || rune.name}
            onClick={() =>
              setExpandedId(
                expandedId === rune.id
                  ? null
                  : rune.id
              )
            }
          >
            <div className="library-preview">
              <RunePreview rune={rune} />
            </div>

            <div className="library-entry-details">
              <strong>{rune.name}</strong>
              <small>{rune.tier ?? "Fundamental"} · {rune.category === "Element" ? runeMagicalFamily(rune) ?? "Unclassified" : "Modifier"}</small>
              <span>{rune.category}</span>
            </div>
          </button>
        </div>

        <div className="library-actions">
          <button
            className="library-action"
            title="Edit rune"
            aria-label={`Edit ${rune.name}`}
            onClick={() => editRune(rune)}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 20H21" />
              <path d="M16 4L20 8" />
              <path d="M4 16L16 4A2.8 2.8 0 0 1 20 8L8 20L3 21Z" />
            </svg>
          </button>

          <button
            className="library-action delete-action"
            title="Delete rune"
            aria-label={`Delete ${rune.name}`}
            onClick={() => remove(rune)}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M3 6H21" />
              <path d="M9 6V3H15V6" />
              <path d="M5 6L6 21H18L19 6" />
              <path d="M10 10V17M14 10V17" />
            </svg>
          </button>

          <button
            className="library-action"
            title={rune.active ? "Deactivate" : "Activate"}
            aria-label={
              `${rune.active ? "Deactivate" : "Activate"} ${rune.name}`
            }
            onClick={() =>
              changeActivation(rune.id, !rune.active)
            }
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {rune.active ? (
                <path d="M12 4V20M5 13L12 20L19 13" />
              ) : (
                <path d="M12 20V4M5 11L12 4L19 11" />
              )}
            </svg>
          </button>
        </div>
      </div>
    );
  }

  function renderLibraryGroup(active: boolean) {
    const group = active ? "active" : "inactive";
    const items = active ? activeRunes : inactiveRunes;

    return (
      <section
        className={[
          "library-group",
          dropTarget === group ? "drop-target" : "",
        ].filter(Boolean).join(" ")}
        onDragOver={event => {
          event.preventDefault();
          event.dataTransfer.dropEffect = "move";
          setDropTarget(group);
        }}
        onDragLeave={event => {
          if (
            event.relatedTarget instanceof Node &&
            event.currentTarget.contains(event.relatedTarget)
          ) return;

          setDropTarget(null);
        }}
        onDrop={event => {
          event.preventDefault();

          const id = event.dataTransfer.getData(
            "text/plain"
          );

          changeActivation(id, active);

          setDraggingId(null);
          setDropTarget(null);
        }}
      >
        <div className="library-group-heading">
          <h3>
            {active ? "Active Runes" : "Inactive Runes"}
          </h3>

          <div className="library-group-tools">
            <span>{items.length}</span>
            <button type="button" className="library-action bulk-library-action"
              title={active ? "Deactivate all runes" : "Activate all runes"}
              aria-label={active ? "Deactivate all runes" : "Activate all runes"}
              disabled={!items.length} onClick={() => changeAllActivation(!active)}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d={active ? "M12 4V20M5 13L12 20L19 13" : "M12 20V4M5 11L12 4L19 11"} />
              </svg>
            </button>
          </div>
        </div>

        {!items.length && (
          <p className="empty-library">
            {active
              ? "Drag runes here to activate them."
              : "Drag runes here to deactivate them."}
          </p>
        )}

        {items.map(renderRune)}
      </section>
    );
  }

  return (
    <div
      ref={rootRef}
      onKeyDown={event => saveOnEnter(event, () => { if (canSave && !confirmation) save(); })}
      className="rune-creator editor-open permanent-editor"
    >

      {confirmation && <ConfirmDialog title={confirmation.title} confirmLabel={confirmation.rune ? "Delete" : "Discard"} onCancel={()=>setConfirmation(null)} onConfirm={()=>{const action=confirmation.action;setConfirmation(null);action();}}>{confirmation.rune && <RunePreview rune={confirmation.rune}/>}</ConfirmDialog>}
      {/* Casting workspace */}

        <div className="rune-workspace">
        <div className="rune-toolbar">
          <button
            className={
              mode === "draw" ? "selected" : ""
            }
            aria-pressed={mode === "draw"}
            onClick={() => changeMode("draw")}
          >
            Draw
          </button>

          <button
            className={
              mode === "erase" ? "selected" : ""
            }
            aria-pressed={mode === "erase"}
            onClick={() => changeMode("erase")}
          >
            Erase
          </button>

          <button
            aria-label="Undo"
            className="drawing-history-button"
            onClick={undo}
            disabled={!history.past.length}
          >
            <HistoryArrow />
          </button>

          <button
            aria-label="Redo"
            className="drawing-history-button"
            onClick={redo}
            disabled={!history.future.length}
          >
            <HistoryArrow redo />
          </button>

          <button
            onClick={clear}
            disabled={
              !strokes.length &&
              !temporalIndex &&
              !start
            }
          >
            Clear
          </button>
        </div>

        <p className="drawing-status">
          {status}
        </p>
          <section className="matrix-container">
            <CastingMatrix
              diameter={editorDiameter}
            >
              <MatrixDrawing arrayControls={arrayControls}
                diameter={editorDiameter}
                strokes={strokes}
                mode={mode}
                start={start}
                onStartChange={setStart}
                onChange={changeStrokes}
                onStart={recordHistory}
              />
            </CastingMatrix>
          </section>
          <div className="sigil-array-actions" ref={setArrayControls} />

          <div className="matrix-information">


            <span>Lines: {strokes.length}</span>
          </div>
        </div>

      {/* Creator panel */}

        <aside className="rune-controls">
          <div className="section-heading">
            <h2>
              {editingId ? "Edit Rune" : "Create Rune"}
            </h2>

          <button
            className="save-rune"
            title="Save rune (Ctrl + S)"
            onClick={save}
            disabled={!canSave}
          >
            {editingId ? "Save Changes" : "Save Rune"}
          </button>

            {editingId && <button
              className="panel-close"
              title="Exit editing"
              aria-label="Exit editing"
              onClick={closeEditor}
            >
              ×
            </button>}
          </div>

          <div className="rune-details">
            <fieldset className="rune-editor-fields"><legend>Identity</legend>
            <label htmlFor="rune-name">
              Rune name
            </label>

            <input
              id="rune-name"
              value={name}
              placeholder="Untitled rune"
              onChange={event =>
                setName(event.target.value)
              }
            />

            <label htmlFor="rune-description">
              Description
            </label>

            <textarea
              id="rune-description"
              rows={5}
              value={description}
              placeholder="Describe the rune's function..."
              onChange={event =>
                setDescription(event.target.value)
              }
            />
            </fieldset>
            <fieldset className="rune-editor-fields"><legend>Classification</legend>
            {category && <p className="inferred-rune-type">{category === "Element" ? "Elemental rune" : "Modifier rune"}</p>}
            {category === "Element" && <fieldset className="rune-family-choices">
              <legend>Family</legend>
              <div>{MAGICAL_FAMILIES.map(family => <label key={family}>
                <input type="radio" name="manifestation-family" value={family} checked={selectedFamily === family}
                  disabled={identityFamily !== undefined && family !== identityFamily}
                  onChange={() => setMagicalFamily(family)} />
                {family}
              </label>)}</div>
            </fieldset>}
            <label className="rune-great-choice">
              <input type="checkbox" checked={tier === "Great"} disabled={primordial}
                onChange={event => setTier(event.target.checked ? "Great" : "Fundamental")} />
              Great Rune {primordial && <small>Primordial</small>}
            </label>
            </fieldset>
            {category === "Element" && <fieldset className="rune-editor-fields"><legend>Intrinsic Energy</legend><label>
              Signed Energy
              <input type="number" step="any" placeholder={String(defaultIntrinsicEnergy(identity, tier))}
                value={intrinsicEnergy ?? ""} onChange={event => {
                const value = event.target.valueAsNumber;
                setIntrinsicEnergy(Number.isFinite(value) ? value : undefined);
              }} />
            </label></fieldset>}

            {!category && strokes.length > 0 && <p className="rune-message" role="status">Use only the inner or outer grid for this rune.</p>}

            <fieldset className="rune-editor-fields"><legend>Appearance</legend>
            <label htmlFor="rune-glow-color">Glow color</label>
            <InlineColorPicker value={getGlowColor({ name, category, glowColor, elementId })} onChange={setGlowColor} onAuto={()=>setGlowColor(undefined)} />
            </fieldset>
          </div>





          {message && (
            <p className="rune-message" role="status">
              {message}
            </p>
          )}
        </aside>

      {/* Permanent library panel */}

      <aside className="rune-library">
        <LibraryTransfer heading="Rune Library" kind="runes" onImport={() => setRunes(loadRunes())} />


        <div className="library-filter-controls">
          <input type="search" aria-label="Search runes" placeholder="Search runes" value={runeQuery} onChange={event => setRuneQuery(event.target.value)} />
          <select aria-label="Filter runes by family" value={runeFamily} onChange={event => setRuneFamily(event.target.value)}>
            <option value="">All families</option>{[...MAGICAL_FAMILIES, "Modifier"].map(family => <option key={family}>{family}</option>)}
          </select>
          <select aria-label="Filter runes by tier" value={tierFilter} onChange={event => setTierFilter(event.target.value)}>
            <option value="">All tiers</option>
            {RUNE_TIERS.map(value => <option key={value} value={value}>{value} Rune</option>)}
          </select>
          <select aria-label="Sort runes" value={runeSort} onChange={event => setRuneSort(event.target.value)}>
            <option value="existing">Registry order</option><option value="name">Name</option>
          </select>
        </div>
        <div className="rune-library-groups">
          {renderLibraryGroup(true)}
          {renderLibraryGroup(false)}
        </div>


      </aside>
    </div>
  );
}
