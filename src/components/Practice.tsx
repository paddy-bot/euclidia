import { writeSavedLibraries } from "../engine/runeRegistryClient";
import Theory from "./AlchemyReference";
import { NotationNavigation } from "./NotationNavigation";
import type { GameSettings } from "../settings/game";
import { spaceCalculations, type TheoryTrace } from "../engine/calculationBreakdown";
import { apertureModeLabel, type ApertureConservation } from "../engine/aperture";
import { apertureManifestation } from "../engine/spellGeometry";
import { DEFAULT_INK_BALANCE, fmtInk, minimumSigilInk } from "../engine/ink";
import type { TemporalMode } from "../engine/temporal";
import type { ElementConstants } from "../engine/elementalLaws";
import { saturationLabel } from "../engine/saturation";
import { runeCalculations } from "../engine/calculationBreakdown";
import SigilFootprintPreview from "./SigilFootprintPreview";
import CastingCircleHelp from "./CastingCircleHelp";
import type { Inscription } from "../engine/inscription";
import { saveOnEnter } from "./saveOnEnter";
import { suggestEquilibriumMove } from "../engine/equilibriumHelp";
import { airAmountLabel, fmt, matterMassLabel } from "../engine/elementalLaws";
import PracticeSigilLibrary from "./PracticeSigilLibrary";
import LaboratoryLayout from "./LaboratoryLayout";
import SpellWorkshop from "./SpellWorkshop";
import ManifestationPreview from "./ManifestationPreview";
import CastingPlayback, { type CastingScene } from "./CastingPlayback";
import { resolveManifestationStates } from "../engine/manifestationState";
import ConfirmDialog from "./ConfirmDialog";
import PlayerBook, { type RecordedSpell, type RecordedRune, readLocal } from "./PlayerBook";
import { Fragment, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

import { evaluate } from "../engine/evaluation";

import { hasGreatElement } from "../engine/recognition";
import CastingMatrix from "./CastingMatrix";
import WardBoundaryReadout from "./WardBoundaryReadout";
import SpaceReadout from "./SpaceReadout";
import MatrixDrawing, { HistoryArrow } from "./MatrixDrawing";

import type { DrawingMode } from "./MatrixDrawing";

import { DISPLACEMENT_DESCRIPTION, isDisplacementRune, loadRunes } from "../engine/runes";

import type {
  Rune,
  RunePoint,
  Stroke,
} from "../engine/runes";

import {
  recognizeRunes,
  
  
} from "../engine/recognition";

import type {
  RecognizedRune,
} from "../engine/recognition";

interface Props {
  theorySettings?: GameSettings;
  affinityElement?:string;
  affinityMultiplier?:number;
  diameter: number;
  feetPerUnit?: number;
  connectionStageLimit?: number;
  unrestricted?: boolean;
  player?: boolean;
  dm?: boolean;
  scope?: "practice"|"player"|"dm";
  allowPreparation?: boolean;
  allowSpellDuplication?: boolean;
  onPreparedRegisteredSpell?: () => void;
  preparedDrawing?: Inscription;
  onPreparedDrawingOpened?: () => void;
  allowGrimoire?: boolean;
  allowReference?: boolean;
  elementConstants?: ElementConstants;
}

/* Drawing history */

interface DrawingState {
  strokes: Stroke[];
  temporalIndex: number;
  temporalMode?: TemporalMode;
  aperture?: number;
  apertureConservation?: ApertureConservation;
}

interface History {
  past: DrawingState[];
  present: DrawingState;
  future: DrawingState[];
}

function restoredMode(value: unknown): DrawingMode {
  return value === "erase" || value === "lift" ? value : "draw";
}

function emptyHistory(): History {
  return {
    past: [],
    present: {
      strokes: [],
      temporalIndex: 0, aperture:0,
    },
    future: [],
  };
}

function checkpoint(history: History): History {
  return {
    ...history,
    past: [
      ...history.past,
      history.present,
    ],
    future: [],
  };
}

function undoHistory(history: History): History {
  if (!history.past.length) {
    return history;
  }

  return {
    past: history.past.slice(0, -1),

    present:
      history.past[history.past.length - 1],

    future: [
      history.present,
      ...history.future,
    ],
  };
}

function redoHistory(history: History): History {
  if (!history.future.length) {
    return history;
  }

  return {
    past: [
      ...history.past,
      history.present,
    ],

    present: history.future[0],

    future: history.future.slice(1),
  };
}

/* Recognized rune preview */

function RecognitionPreview({
  rune, color,
}: {
  rune: Rune;
  color: string;
}) {
  const points = rune.strokes.flat();

  if (!points.length) {
    return null;
  }

  const minX = Math.min(
    ...points.map(point => point.x)
  );

  const maxX = Math.max(
    ...points.map(point => point.x)
  );

  const minY = Math.min(
    ...points.map(point => point.y)
  );

  const maxY = Math.max(
    ...points.map(point => point.y)
  );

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
      {rune.strokes.map(
        (stroke, index) => (
          <polyline
            key={index}
            points={stroke.map(point =>
              `${32 + (point.x - centerX) * scale},` +
              `${32 - (point.y - centerY) * scale}`
            ).join(" ")}
            fill="none"
            stroke={color}
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )
      )}
    </svg>
  );
}

/* Recognized rune information */

function RecognitionCard({
  match, count = 1, variants,
}: {
  match: RecognizedRune;
  count?: number;
  variants?: Rune[];
}) {
  const description = variants ? DISPLACEMENT_DESCRIPTION : match.rune.description;
  return (
    <article
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "14px",
        padding: "14px",
        background: "var(--panel-background)",
        border: "1px solid var(--border-color)",
        borderLeft: `3px solid ${match.color}`,
        borderRadius: "7px",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "12px",
        }}
      >
        {(variants ?? [match.rune]).map((rune, index) => (
          <Fragment key={rune.id}>
            {index > 0 && <span style={{ color: match.color }}>or</span>}
            <div className="library-preview">
              <RecognitionPreview rune={rune} color={match.color} />
            </div>
          </Fragment>
        ))}

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "5px",
            minWidth: 0,
          }}
        >
          <strong
            style={{
              color: match.color,
              fontSize: "1.15rem",
              fontWeight: 400,
              overflowWrap: "anywhere",
            }}
          >
            {match.rune.name}{count > 1 ? ` ×${count}` : ""}
          </strong>

          <span
            style={{
              color: "var(--text-secondary)",
              fontSize: "0.85rem",
            }}
          >
            {match.rune.category}
          </span>
        </div>
      </div>

      {description && (
        <p
          style={{
            margin: 0,
            color: "var(--text-primary)",
            fontSize: "0.95rem",
            lineHeight: 1.6,
            whiteSpace: "pre-wrap",
            overflowWrap: "anywhere",
          }}
        >
          {description}
        </p>
      )}

    </article>
  );
}

/* Practice casting page */

export default function Practice({
  
  theorySettings, feetPerUnit = 5, connectionStageLimit, player = false, dm = false, scope = "practice", allowPreparation = false, allowSpellDuplication, onPreparedRegisteredSpell, preparedDrawing, onPreparedDrawingOpened, allowGrimoire = true, allowReference = false, elementConstants, affinityElement="", affinityMultiplier=1,
}: Props) {
  const prefix = `euclidia.${scope === "practice" ? "practice" : scope+"Workshop"}`;
  const [arrayControls, setArrayControls] = useState<HTMLDivElement | null>(null);
  const [page,setPage] = useState("Sigil");
  const [workshop,setWorkshop]=useState(()=>preparedDrawing?"Spell Creation":player?"Sigil Creation":readLocal(`${prefix}Workshop.v1`,"Sigil Creation"));
  const notationRequested = useContext(NotationNavigation)?.requested;
  const captureSpellTheory = useRef<(() => TheoryTrace) | null>(null);
  const [trace, setTrace] = useState<TheoryTrace>();
  const sigilStorageKey = player ? "euclidia.savedSigils.v1" : `${prefix}Sigils.v1`;
  const [practiceSaved,setPracticeSaved]=useState<RecordedSpell[]>(()=>readLocal(sigilStorageKey,[]));
  const currentPage = (!allowGrimoire && page === "Grimoire") || (!allowReference && page === "Runes") ? "Sigil" : page;
  const [book,setBook] = useState<RecordedSpell[]>(()=>readLocal("euclidia.grimoire.v1", []));
  const [personalRunes,setPersonalRunes]=useState<RecordedRune[]>(()=>readLocal("euclidia.personalSigils.v1",[]));
  function updatePersonalRunes(next:RecordedRune[]){localStorage.setItem("euclidia.personalSigils.v1",JSON.stringify(next));setPersonalRunes(next);}
  const [release,setRelease]=useState<CastingScene | null>(null);
  const [latest,setLatest] = useState<string>("");
  const diameter = 5;
  const [confirmation,setConfirmation] = useState<{title:string;action?:()=>void}|null>(null);
  const [casts,setCasts] = useState<{id:number; text:string}[]>(()=>{try{return JSON.parse(localStorage.getItem("euclidia.casts.v1")??"[]")}catch{return []}});
  const [history, setHistory] =
    useState(()=>player?emptyHistory():readLocal(`${prefix}Drawing.v1`,emptyHistory()));

  const [mode, setMode] =
    useState<DrawingMode>(() => player ? "draw" : restoredMode(readLocal(`${prefix}Mode.v1`, "draw")));

  const [start, setStart] =
    useState<RunePoint | null>(null);

  const [runes, setRunes] =
    useState(loadRunes);

  const {
    strokes,
    temporalIndex, temporalMode = "persistence", aperture=0, apertureConservation="area",
  } = history.present;

  /* Refresh the rune library */

  useEffect(() => {
    function refreshLibrary() {
      setRunes(loadRunes());
    }

    window.addEventListener(
      "storage",
      refreshLibrary
    );

    window.addEventListener(
      "focus",
      refreshLibrary
    );

    return () => {
      window.removeEventListener(
        "storage",
        refreshLibrary
      );

      window.removeEventListener(
        "focus",
        refreshLibrary
      );
    };
  }, []);

  /* Reset drawing when diameter changes */

  useEffect(() => {
    if(player){setHistory(emptyHistory());setStart(null);setMode("draw");}
  }, [diameter,player]);

  /* Live recognition */

  const recognition = useMemo(() => {
    return recognizeRunes(
      strokes,
      dm ? runes.map(s=>({...s,active:true})) : runes,
      temporalIndex
    );
  }, [
    strokes,
    runes,
    temporalIndex, dm,
  ]);
  const evaluation = useMemo(()=>evaluate(recognition,strokes,temporalIndex,diameter,feetPerUnit,aperture,affinityElement,affinityMultiplier,elementConstants),[recognition,strokes,temporalIndex,diameter,feetPerUnit,aperture,affinityElement,affinityMultiplier,elementConstants]);
  const projected = apertureManifestation(evaluation, aperture, apertureConservation);
  const [symmetryHelp, setSymmetryHelp] = useState<{
    source: typeof recognition;
    move: ReturnType<typeof suggestEquilibriumMove>;
  } | null>(null);
  const suggestedMove = symmetryHelp?.source === recognition ? symmetryHelp.move : null;
  function toggleSymmetryHelp() {
    setSymmetryHelp(symmetryHelp ? null : {
      source: recognition,
      move: evaluation.warnings.length ? null : suggestEquilibriumMove(strokes, recognition, runes, diameter, temporalIndex),
    });
  }

const [lastManifestation,setLastManifestation]=useState<{ value: ReturnType<typeof evaluate>; mode: ApertureConservation; time: number; temporalMode: TemporalMode } | null>(null);
  function cast(){if(release)return;const next=[{id:Date.now(),text:evaluation.warnings.length ? "Spell geometry warning: "+evaluation.warnings.join(" ") : `${recognition.matches.map(m=>m.rune.name).join(" + ")} — ${projected.nature} · ${evaluation.projection?`Displacement ×${evaluation.projection}`:"Self"} · ${aperture}° aperture · ${evaluation.duration}`},...casts];setLatest(next[0].text);setLastManifestation({ value: evaluation, mode: apertureConservation, time: temporalIndex, temporalMode });setCasts(next);localStorage.setItem("euclidia.casts.v1",JSON.stringify(next));if(evaluation.warnings.length){clear();return;}const id = "cast-sigil";
    setRelease({
      drawing: { parts: [{ id,
        sigil: { diameter, strokes } }],
        links: [], time: temporalIndex, temporalMode, angle: aperture, apertureConservation, family: "radial" },
      colors: { [id]: recognition.strokeColors },
      great: recognition.matches.some(match => match.rune.tier === "Great") ? [id] : [],
      modifiers: recognition.matches.filter(match => match.rune.category === "Modifier").map(match => ({
        id, runeId: match.rune.id, name: match.rune.name, ...match.center, color: recognition.strokeColors[match.strokeIndices[0]],
      })),
      resolution: resolveManifestationStates({ ids: [id], effects: [evaluation], links: [], angle: aperture,
        apertureConservation, family: "radial", projection: evaluation.range, duration: temporalIndex, temporalMode }),
      finalPanel: <ManifestationPreview value={evaluation} mode={apertureConservation} time={temporalIndex} temporalMode={temporalMode} />,
    });
    setStart(null);}

  function updateBook(next: RecordedSpell[]) {localStorage.setItem("euclidia.grimoire.v1",JSON.stringify(next));setBook(next);}
  const [editing,setEditing]=useState<{id:string;history:History;name:string;notes?:string;mode:DrawingMode}|null>(()=>player?null:readLocal(`${prefix}Edit.v1`,null));
  const [recordName,setRecordName]=useState(() => {
    if (player) return "";
    const name = readLocal(`${prefix}Name.v1`, "");
    return editing && name === practiceSaved.find(sigil => sigil.id === editing.id)?.name ? "" : name;
  });
  useEffect(()=>{if(!player){try{if(workshop!=="Theory")localStorage.setItem(`${prefix}Workshop.v1`,JSON.stringify(workshop));localStorage.setItem(`${prefix}Drawing.v1`,JSON.stringify(history));localStorage.setItem(`${prefix}Mode.v1`,JSON.stringify(mode));}catch{}}},[player,workshop,history,mode]);
  useEffect(()=>{if(!player)localStorage.setItem(`${prefix}Name.v1`,JSON.stringify(recordName));},[player,recordName]);
  useEffect(()=>{if(!player)localStorage.setItem(`${prefix}Edit.v1`,JSON.stringify(editing));},[player,editing]);
  function editSigil(s:RecordedSpell){
    if(editing?.id===s.id)return;
    setEditing(editing ? {...editing,id:s.id} : {id:s.id,history,name:recordName,notes:recordNotes,mode});
    setHistory({...emptyHistory(),present:{strokes:s.strokes,temporalIndex:0,aperture:0}});
    setRecordName("");
    setClearingSigilName(false);
    setRecordNotes(s.notes);
    setStart(null);
    setMode("draw");
    setRecordFeedback("");
  }
  function finishEdit(){if(!editing)return;setHistory(editing.history);setRecordName(editing.name);setRecordNotes(editing.notes??"");setMode(restoredMode(editing.mode));setStart(null);setEditing(null);}
  const [recordNotes,setRecordNotes]=useState("");
  const [recordFeedback,setRecordFeedback]=useState("");
  const canSaveWorkshopSigil = scope !== "player" || allowPreparation;
  const canRecordWorkshopRune = scope === "player" && allowReference;
  const canRecordDrawing = strokes.length > 0 && recordName.trim().length > 0;
  const signedLevel = (level: number) => level >= 0 ? `+${level}` : String(level);
  const { netAmplification, spread } = evaluation;
  const calculations = runeCalculations(evaluation, aperture, apertureConservation, {
    score: evaluation.equilibriumScores.score, discountPercent: evaluation.inkBreakdown.discountPercent,
  });
  const waterGallons = Math.abs(evaluation.energy);
  const elementalName = recognition.matches.find(match => match.rune.category === "Element")?.rune.name.trim();
  const generatedSigilName = elementalName && !evaluation.warnings.length
    ? `${elementalName} ${signedLevel(netAmplification)} ${signedLevel(spread)}`
    : "";
  const [clearingSigilName, setClearingSigilName] = useState(false);
  const displayedSigilName = recordName || (!player && !clearingSigilName ? generatedSigilName : "");
  const sigilName = displayedSigilName.trim();
  function changeSigilName(name: string) {
    setRecordName(name);
    setClearingSigilName(!name.trim());
    setRecordFeedback("");
  }
  const validSigil = !!sigilName && strokes.length > 0 && (!dm || !evaluation.warnings.length);
  const sigilNotes = recordNotes || (scope === "player" ? "" : practiceSaved.find(sigil => sigil.id === editing?.id)?.notes ?? "");
  const strokeData = JSON.stringify(strokes);
  const matchesSavedSigil = (sigil: RecordedSpell) =>
    sigil.name === sigilName && (sigil.notes ?? "") === sigilNotes &&
    sigil.diameter === diameter && JSON.stringify(sigil.strokes) === strokeData;
  const canSaveSigil = validSigil && !practiceSaved.some(sigil =>
    (!editing || sigil.id === editing.id) && matchesSavedSigil(sigil));
  function recordRune(){if(!allowReference||!recordName.trim()||!strokes.length)return;updatePersonalRunes([...readLocal<RecordedRune[]>("euclidia.personalSigils.v1",[]),{id:crypto.randomUUID(),name:recordName.trim(),notes:recordNotes,strokes}]);setRecordFeedback("Rune recorded.");setRecordName("");setRecordNotes("");}
  async function recordSigil(asNew = false) {
    if (!(asNew ? validSigil : canSaveSigil) || (scope === "player" && !player && !allowPreparation)) return;
    const saved = readLocal<RecordedSpell[]>(sigilStorageKey, []);
    const existing = !asNew && editing ? saved.find(sigil => sigil.id === editing.id) : undefined;
    if (!asNew && editing && !existing) {
      setRecordFeedback("This sigil no longer exists.");
      return;
    }
    if (!asNew && (existing ? matchesSavedSigil(existing) : saved.some(matchesSavedSigil))) return;
    const entry = {
      ...existing, id: existing?.id ?? crypto.randomUUID(), name: sigilName, notes: sigilNotes,
      diameter, strokes, temporalIndex: 0, aperture: 0,
    };
    const next = existing ? saved.map(sigil => sigil.id === entry.id ? entry : sigil) : [...saved, entry];
    try { await writeSavedLibraries([{ key: sigilStorageKey, after: JSON.stringify(next) }]); }
    catch (error) { setRecordFeedback(error instanceof Error ? error.message : "Could not save sigils."); return; }
    setPracticeSaved(next);
    setRecordFeedback("");
    if (asNew) finishEdit();
  }
  function recordSpell(){if(!recordName.trim())return;updateBook([...book,{id:crypto.randomUUID(),name:recordName.trim(),notes:recordNotes,diameter,strokes,temporalIndex,temporalMode,aperture,apertureConservation}]);setRecordFeedback("Spell recorded.");setRecordName("");setRecordNotes("");}
  function openSpell(s:RecordedSpell){if(s.diameter!==diameter){setConfirmation({title:"This spell was recorded on a different Sigil diameter."});return;}const action=()=>{setHistory({...emptyHistory(),present:{strokes:s.strokes,temporalIndex:s.temporalIndex,temporalMode:s.temporalMode,aperture:s.aperture??0,apertureConservation:s.apertureConservation??"area"}});setStart(null);setMode("draw");setPage("Sigil");};if(strokes.length){setConfirmation({title:"Replace the current drawing?",action});return;}action();}

  const unrecognizedLineCount =
    recognition.unrecognizedStrokeIndices.length;

  /* Drawing controls */

  function recordHistory() {
    setHistory(previous =>
      checkpoint(previous)
    );
  }

  function changeStrokes(next: Stroke[]) {
    setHistory(previous => ({
      ...previous,

      present: {
        ...previous.present,
        strokes: next,
      },
    }));
  }

  function changeTemporalIndex(index: number, nextMode: TemporalMode, firstChange: boolean) {
    setHistory(previous => {
      if (
        previous.present.temporalIndex === index && (previous.present.temporalMode ?? "persistence") === nextMode
      ) {
        return previous;
      }

      return {
        ...(firstChange ? checkpoint(previous) : previous),

        present: {
          ...previous.present,
          temporalIndex: index,
          temporalMode: nextMode,
        },
      };
    });

    setStart(null);
  }

  const changeMode = useCallback((next: DrawingMode) => {
    setMode(next);
    setStart(null);
  }, []);

  function undo() {
    setHistory(undoHistory);
    setStart(null);
  }

  function redo() {
    setHistory(redoHistory);
    setStart(null);
  }

  function clear() {
    setHistory(previous => {
      if (
        !previous.present.strokes.length &&
        !previous.present.temporalIndex && (previous.present.aperture??0)===0
      ) {
        return previous;
      }

      return {
        ...checkpoint(previous),

        present: {
          strokes: [],
          temporalIndex: 0, aperture:0,
        },
      };
    });

    setStart(null);
  }

  /* Keyboard shortcuts */

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if(release)return;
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

      if (key === "escape") {
        if (typing && event.target instanceof HTMLElement && event.target.closest(".rune-workspace")) {
          event.target.blur();
        }
        setStart(null);
        return;
      }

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
      ) {
        return;
      }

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

    window.addEventListener(
      "keydown",
      handleKey,
      true
    );

    return () => {
      window.removeEventListener(
        "keydown",
        handleKey,
        true
      );
    };
  }, [changeMode, release]);

  /* Drawing status */

  const status =
    mode === "erase"
      ? "Click or drag across lines to erase."
      : start
        ? `Pen down at (${start.x}, ${start.y}) — select the next vertex.`
        : "Pen lifted — select a starting vertex.";

  const inkDivisor = theorySettings?.inkCostDivisor ?? DEFAULT_INK_BALANCE.inkCostDivisor;
  const canStudy = !!theorySettings && (scope === "dm" || allowReference);
  const sigilCalculations = runeCalculations(evaluation, aperture, apertureConservation);
  const sigilTrace: TheoryTrace = { title: "Current sigil", sections: [{ title: "Sigil", entries: [
            ...sigilCalculations.entries,
            ...(sigilCalculations.state?.spatial ? spaceCalculations(sigilCalculations.state, temporalIndex, temporalMode).slice(2) : []),
            ...(evaluation.ink > 0 ? [{
              label: "Current ink cost",
              expression: "Ink = (equilibrium multiplier × subtotal) ÷ divisor",
              substitution: `${fmt(evaluation.inkBreakdown.multiplier)} × (${evaluation.inkBreakdown.innerCircle} + ${evaluation.inkBreakdown.outerCircle} + ${evaluation.inkBreakdown.lines}) ÷ ${inkDivisor}`,
              result: evaluation.ink / inkDivisor,
              unit: "ink",
            }] : []),
          ] }] };
  const readCurrentTrace = useRef<() => TheoryTrace>(() => sigilTrace);
  useEffect(() => {
    readCurrentTrace.current = () => workshop === "Theory" ? trace ?? sigilTrace : captureSpellTheory.current?.() ?? sigilTrace;
  });
  useEffect(() => {
    if (notationRequested && canStudy) {
      setTrace(readCurrentTrace.current());
      setWorkshop("Theory");
    }
  }, [notationRequested, canStudy]);

  const separateNotes = scope === "player" && !player;
  const Layout = player ? "div" : LaboratoryLayout;
  const Footer = player ? Fragment : "div";

  return (
    <div className={player ? "player-shell manuscript" : "practice-shell"} data-player-page={player ? currentPage : undefined}>
      {confirmation && <ConfirmDialog title={confirmation.title} confirmLabel={confirmation.action ? "Replace" : "OK"} onCancel={()=>setConfirmation(null)} onConfirm={()=>{const action=confirmation.action;setConfirmation(null);action?.();}}/>}
      {!player && <nav className="player-nav laboratory-navigation" aria-label="Lab tabs">{["Sigil Creation","Spell Creation", ...(canStudy ? ["Theory"] : [])].map(t=><button key={t} className={workshop===t?"selected":""} onClick={()=>{if(t==="Theory")setTrace(readCurrentTrace.current());setWorkshop(t)}}>{t}</button>)}</nav>}
      {player && <nav className="player-nav" inert={!!release} aria-label="Player pages">{["Sigil", ...(allowGrimoire ? ["Grimoire"] : []),  "Notes"].map(tab => <button key={tab} className={currentPage === tab ? "selected" : ""} aria-current={currentPage === tab ? "page" : undefined} onClick={()=>setPage(tab)}>{tab}</button>)}</nav>}
      {!player && workshop==="Theory" && canStudy && theorySettings ? <div className="lab-theory"><Theory settings={theorySettings} trace={trace} /></div> : !player && workshop==="Spell Creation" ? <SpellWorkshop theoryCapture={captureSpellTheory} scope={scope} instantMaxInk={theorySettings?.maxInk} inkBalance={theorySettings} gmConstructionLimits={theorySettings && { sigils: theorySettings.gmSigilCapacity, stages: theorySettings.gmConnectionStageLimit }} preparedDrawing={preparedDrawing} onPreparedDrawingOpened={onPreparedDrawingOpened} connectionStageLimit={connectionStageLimit} allowPreparation={allowPreparation} allowSpellDuplication={allowSpellDuplication} onPreparedRegisteredSpell={onPreparedRegisteredSpell} feet={feetPerUnit} elementConstants={elementConstants} affinityElement={affinityElement} affinityMultiplier={affinityMultiplier}/> : player && currentPage !== "Sigil" ? <div className="player-subpage"><PlayerBook page={currentPage} book={book} onChange={updateBook} onOpen={openSpell} allowGrimoire={allowGrimoire} allowReference={allowReference} personalRunes={personalRunes} onRunesChange={updatePersonalRunes}/></div> : <Layout className={player ? "rune-creator practice-page" : "sigil-workshop"}>
      {!player && <PracticeSigilLibrary scope={scope} onImport={()=>{setPracticeSaved(readLocal(sigilStorageKey,[]));setRunes(loadRunes())}} runes={runes} saved={practiceSaved} editingId={editing?.id} onEdit={editSigil} onChange={async next=>{
        try { await writeSavedLibraries([{ key: sigilStorageKey, after: JSON.stringify(next) }]); }
    catch (error) { setRecordFeedback(error instanceof Error ? error.message : "Could not save sigils."); return; }
        setPracticeSaved(next);
        if (editing && !next.some(sigil => sigil.id === editing.id)) finishEdit();
      }}/>}

      {/* Casting workspace */}

      <div className={`rune-workspace sigil-drawing-workspace`} onKeyDown={event => {
        if (scope === "player" && !player) return;
        saveOnEnter(event, () => {
          if (!release && !confirmation && (!player || allowGrimoire)) recordSigil();
        });
      }}>

        {/* Drawing toolbar */}

        <div className="sigil-toolbar-row laboratory-toolbar" inert={!!release}>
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
              !temporalIndex && aperture===0 &&
              !start
            }
          >
            Clear
          </button>
        </div>
        {!player && <div className="rune-toolbar equilibrium-toolbar">
          <button type="button" aria-pressed={!!symmetryHelp} onClick={toggleSymmetryHelp}>
            Symmetry
          </button>
          <CastingCircleHelp topic="sigil" />
        </div>}
        </div>

        {player && <p className="drawing-status">
          {status}
        </p>}

        {/* Interactive Casting Circle */}

        <section
          className="matrix-container"
        >
          {release ? <CastingPlayback scene={release} onClose={() => { clear(); setRelease(null); }} /> : <CastingMatrix
            sigilEditor
            great={hasGreatElement(recognition)}
            diameter={diameter}
            temporalIndex={player?temporalIndex:0}
            temporalMode={temporalMode}
            aperture={player?aperture:undefined}
            apertureConservation={apertureConservation}
            onApertureChange={!player || release ? undefined : (value, mode, firstChange) => {
              setHistory(h => ({
                ...(firstChange ? checkpoint(h) : h), present: { ...h.present, aperture: value, apertureConservation: mode },
              }));
              setStart(null);
            }}
            onTemporalIndexChange={!player||release ? undefined : changeTemporalIndex}
          >
            <MatrixDrawing arrayControls={arrayControls}
              diameter={diameter}
              strokes={strokes}
              mode={mode}
              start={start}
              onStartChange={setStart}
              onChange={changeStrokes}
              onStart={recordHistory}
              runeGroups={recognition.matches.map(match => match.strokeIndices)}
              suggestedStrokes={suggestedMove?.preview}
              symmetryMidpoint={symmetryHelp ? evaluation.equilibriumScores.midpoint : undefined}
              strokeColors={
                player ? {} : recognition.strokeColors
              }
            />
          </CastingMatrix>}
        </section>
        <Footer {...(player ? {} : { className: "laboratory-footer" })}>
        {!player && <p className="drawing-status">
          {status}
        </p>}
        <div className="sigil-array-actions" ref={setArrayControls} />

        {player && <div className="player-actions" inert={!!release}>{allowReference && <button onClick={recordRune} disabled={!strokes.length || !recordName.trim()}><span aria-hidden="true">◇</span> Record Rune</button>}{allowGrimoire && <button onClick={()=>recordSigil()} disabled={!canSaveSigil}>Save Sigil</button>}{allowGrimoire && <button onClick={recordSpell} disabled={!canRecordDrawing}><span aria-hidden="true">✧</span> Record Spell</button>}<button className="cast-action" onClick={cast} disabled={!strokes.length}><span aria-hidden="true">✦</span> Cast Spell</button></div>}
        {!player && scope !== "player" && <div className="player-actions">
          <input className="practice-sigil-name" aria-label="Sigil name"
            placeholder="Sigil name" value={displayedSigilName}
            onBlur={() => setClearingSigilName(false)}
            onChange={event => changeSigilName(event.target.value)} />
          <button type="button" onClick={() => recordSigil()} disabled={!canSaveSigil}>Save Sigil</button>
          {editing && <>
            <button type="button" onClick={() => recordSigil(true)} disabled={!validSigil}>Save as New Sigil</button>
            <button type="button" onClick={() => { finishEdit(); setRecordFeedback(""); }}>Cancel</button>
          </>}
          <small role="status">{recordFeedback}</small>
        </div>}
        {player && <div className="matrix-information">
          <span>Temporal Lens: {temporalIndex * 30}&deg;</span>
        </div>}
        {separateNotes && (canRecordWorkshopRune || canSaveWorkshopSigil) && <form className="library-group inscription lab-notes"
          onSubmit={event => {
            event.preventDefault();
            if (confirmation) return;
            if (canSaveWorkshopSigil) recordSigil();
            else recordRune();
          }}>
          <h3>Lab Notes</h3>
          <div className="lab-notes-fields">
          <label>Name<input value={canSaveWorkshopSigil ? displayedSigilName : recordName}
            onBlur={() => setClearingSigilName(false)} onChange={event => changeSigilName(event.target.value)} /></label>
          <label>Notes (optional)<textarea value={recordNotes} onChange={event => setRecordNotes(event.target.value)} rows={2} /></label>
          </div>
          <div className="registry-editor-actions">
            {canSaveWorkshopSigil && <button type="submit" disabled={!canSaveSigil}>Save Sigil</button>}
            {canRecordWorkshopRune && <button type={canSaveWorkshopSigil ? "button" : "submit"}
              onClick={canSaveWorkshopSigil ? recordRune : undefined} disabled={!canRecordDrawing}>Record Rune</button>}
            {editing && <>
              {canSaveWorkshopSigil && <button type="button" onClick={() => recordSigil(true)} disabled={!validSigil}>Save as New Sigil</button>}
              <button type="button" onClick={() => { finishEdit(); setRecordFeedback(""); }}>Cancel Edit</button>
            </>}
          </div>
          {recordFeedback && <small role="status">{recordFeedback}</small>}
        </form>}
        </Footer>
      </div>

      {/* Live recognition sidebar */}

      {player ? <aside className="rune-library player-library"><section className="library-group inscription" onKeyDown={event => saveOnEnter(event, () => {
        if (release || confirmation || !strokes.length) return;
        if (allowGrimoire) recordSigil();
        else if (allowReference) recordRune();
      })}><h2>Inscription</h2><label>Name<input value={recordName} onChange={e=>{setRecordName(e.target.value);setRecordFeedback("")}} placeholder="Name your spell or rune"/></label><label>Personal notes (optional)<textarea value={recordNotes} onChange={e=>setRecordNotes(e.target.value)} rows={3}/></label><small role="status">{recordFeedback}</small></section><section className="library-group"><h2>Manifestation</h2>{aperture > 0 && (!lastManifestation || lastManifestation.value.aperture !== aperture || lastManifestation.mode !== apertureConservation) && <p className="manifestation-facts">Current aperture {aperture}&deg; · {apertureModeLabel(apertureConservation).split(" · ")[0]}</p>}<p>{latest || "Cast a spell to reveal its manifestation."}</p>{!release && lastManifestation&&<ManifestationPreview value={lastManifestation.value} mode={lastManifestation.mode} time={lastManifestation.time} temporalMode={lastManifestation.temporalMode}/>}</section><h2>Casting History</h2>{casts.length===0&&<p>No spells cast yet.</p>}{casts.map(c=><article className="library-group" key={c.id}><p>{c.text.replace(/0 ft · Self/g,"Self")}</p></article>)}</aside> : <aside className="rune-library workshop-analysis">


        <div className="section-heading">
          <h2>Sigil Analysis</h2>
        </div>

        {evaluation.saturation.status === "oversaturated" && <p role="status">{saturationLabel(evaluation.saturation)}</p>}
        <section className="library-group">
          {!evaluation.warnings.length && elementalName && <h3>
            {elementalName} Sigil
          </h3>}
          <dl className="manifestation-summary">
            {!evaluation.warnings.length && <>
              {evaluation.element === "water"
                ? <><dt>Volume</dt><dd>{evaluation.energy < 0 && "Up to "}{fmt(waterGallons)} {waterGallons === 1 ? "gallon" : "gallons"}</dd></>
                : evaluation.element === "air"
                  ? <><dt>Volume</dt><dd>{airAmountLabel(evaluation.energy)}</dd></>
                : evaluation.element === "matter"
                  ? <><dt>Mass</dt><dd>{matterMassLabel(evaluation.energy)}</dd></>
                  : calculations.power !== undefined && <><dt>{evaluation.element === "ward" ? "Defensive Power" : "Power"}</dt><dd>{fmt(calculations.power)}</dd></>}
              {!["water", "air", "matter", "ward"].includes(evaluation.element) && <><dt>Intensity</dt><dd>{fmt(projected.intensity)}</dd></>}
              <dt>Effect</dt><dd>{calculations.descriptor}</dd>
              {calculations.state?.spatial && <SpaceReadout alteration={calculations.state.spatial.alteration} time={temporalIndex} mode={temporalMode} />}
              <dt>Energy</dt><dd>{fmt(evaluation.sigilEnergy)}</dd>
              <dt>Spread</dt><dd>{fmt(evaluation.spread)}</dd>
              {evaluation.element === "ward"
                ? calculations.state?.boundary && <WardBoundaryReadout boundary={calculations.state.boundary} />
                : <><dt>Area of Effect</dt><dd>{calculations.state?.coverage.cells.length ?? 0} hexes</dd></>}
              {(evaluation.element !== "ward" || evaluation.spread >= 0) && <><dt>Range</dt><dd>{evaluation.range} ft</dd></>}
              <dt>Geometric Equilibrium (ω)</dt><dd>{evaluation.equilibriumScores.score.toFixed(2)}</dd>
              {evaluation.inkBreakdown.discountPercent > 0 && <><dt>Symmetry discount</dt><dd>{evaluation.inkBreakdown.discountPercent}%</dd></>}
            </>}
            <dt>Ink</dt><dd>{fmtInk((strokes.length ? evaluation.ink : minimumSigilInk) / inkDivisor)} units{!strokes.length && " minimum"}</dd>
          </dl>
          {!evaluation.warnings.length && <SigilFootprintPreview effect={evaluation} color={evaluation.color} range={evaluation.range} aperture={aperture} mode={apertureConservation} />}
          <div className="library-group-heading">
            <h3>Recognized Runes</h3>

            <span>
              {recognition.matches.length}
            </span>
          </div>

          {!recognition.matches.length && (
            <p className="empty-library">
              {!runes.some(s => s.active)
                ? "Activate runes in the Game Master library to begin recognition."
                : !strokes.length
                  ? "Draw runes within the sigil to begin casting."
                  : "No complete runes recognized yet."}
            </p>
          )}

          {Array.from(recognition.matches.reduce((groups, match) => {
            const key = isDisplacementRune(match.rune) ? "modifier:displacement" : match.rune.category === "Modifier"
              ? match.rune.id
              : match.rune.id + ":" + match.strokeIndices.join(",");
            const group = groups.get(key);
            if (group) {
              group.count += 1;
            } else {
              groups.set(key, { match, count: 1 });
            }
            return groups;
          }, new Map<string, { match: RecognizedRune; count: number }>())).map(([key, group]) => (
            <RecognitionCard
              key={key}
              match={group.match}
              count={group.count}
              variants={isDisplacementRune(group.match.rune) ? runes.filter(isDisplacementRune) : undefined}
            />
          ))}
        </section>

        {/* Unrecognized geometry */}

        {unrecognizedLineCount > 0 && (
          <section className="library-group">
            <div className="library-group-heading">
              <h3>Invalid Geometry</h3>

              <span>
                {unrecognizedLineCount}
              </span>
            </div>

            <p className="empty-library">
              These lines do not form valid geometry.
            </p>
          </section>
        )}

      </aside>}
    </Layout>}
    </div>
  );
}
