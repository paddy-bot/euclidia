import { loadRuneRegistry } from "./engine/runeRegistryClient";
import { FigureBalance, FigureInkBalance } from "./components/FigureBalance";
import { NotationNavigation } from "./components/NotationNavigation";
import { MaterialDescriptions } from "./settings/materialDescriptions";
import {THEME_AFFINITY} from "./settings/themes";
import { lazy, Suspense, useEffect, useState, type CSSProperties } from "react";

import Navigation from "./components/Navigation";
import SettingsPanel from "./components/SettingsPanel";
import PlayerArea from "./components/PlayerArea";
import Wordmark from "./components/Wordmark";

import type { Page, Section } from "./components/Navigation";

import { applyTheme } from "./settings/themes";

import {
  loadAppearance,
  saveAppearance,
} from "./settings/appearance";

import {
  loadGameSettings,
  saveGameSettings,
} from "./settings/game";

import "./App.css";

const DungeonMaster = import.meta.env.MODE === "player" ? null : lazy(() => import("./components/DungeonMaster"));

// Preserve the retired Practice workspace in the DM lab if no DM copy exists.
function migratePractice(){for(const suffix of ['Sigils','Drawing','Mode','Workshop','Name','Edit','SpellDraft']){const old=`euclidia.practice${suffix}.v1`,next=`euclidia.dmWorkshop${suffix}.v1`;try{const value=localStorage.getItem(old);if(value!==null&&localStorage.getItem(next)===null)localStorage.setItem(next,value)}catch{}}}
migratePractice();
export default function App({ accessPage, onSignOut }: { accessPage?: Page; onSignOut?: () => void }) {
  const [appearance, setAppearance] =
    useState(loadAppearance);

  const [gameSettings, setGameSettings] =
    useState(loadGameSettings);

  const [settingsOpen, setSettingsOpen] =
    useState(false);

  const [localPage, setPage] =
    useState<Page>(() => {try{return localStorage.getItem("euclidia.interfaceView.v1")==="player"?"player":"dm"}catch{return "dm"}});
  const page = accessPage ?? localPage;
  const [section,setSection]=useState<Section>(() => page === "player" ? "character" : "lab");
  const [notationRequested, setNotationRequested] = useState(false);
  function openNotation() {
    setNotationRequested(true);
    setSection("lab");
  }
  function navigate(next: Section) {
    setNotationRequested(false);
    setSection(next);
  }
  async function switchView(next: Page) {
    if (next === page || accessPage) return;
    try { await loadRuneRegistry(next) }
    catch (error) { window.alert(error instanceof Error ? error.message : "Could not switch views."); return; }
    setNotationRequested(false);
    setPage(next);
    try { localStorage.setItem("euclidia.interfaceView.v1", next); } catch { /* View is still available for this session. */ }
    setSection(next === "player" ? "character" : "lab");
    setSettingsOpen(false);
  }

  /* Apply and save appearance settings */

  useEffect(() => {
    applyTheme(appearance.theme);
    saveAppearance(appearance);
  }, [appearance]);

  /* Save game settings */

  useEffect(() => {
    saveGameSettings(gameSettings);
  }, [gameSettings]);

  useEffect(() => {
    if (!settingsOpen) return;
    function outside(event: PointerEvent) {
      if (event.target instanceof Element && !event.target.closest('.settings-panel, .settings-toggle')) setSettingsOpen(false);
    }
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [settingsOpen]);

  /* Close settings with Escape */

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setSettingsOpen(false);
      }
    }

    window.addEventListener(
      "keydown",
      handleKey
    );

    return () => {
      window.removeEventListener(
        "keydown",
        handleKey
      );
    };
  }, []);

  return (
    <div className="app" data-page={page} style={{"--matrix-gold":"#C9B47D", "--circle-weight":appearance.circleWeight, "--inner-radius":`${194-appearance.annulus}px`, "--drawing-weight":appearance.lineWeight, "--glow-near":`${3*appearance.glow}px`, "--glow-far":`${7*appearance.glow}px`, "--glow-animation":appearance.animate?"rune-awaken 550ms ease-out":"none"} as CSSProperties} data-matrix-theme={appearance.matrixTheme} data-grid="vertices" data-ticks={appearance.ticks} data-axes={appearance.axes} data-diamonds={appearance.diamonds}>

      {/* Settings toggle */}

      <button
        className={
          "icon-button settings-toggle" +
          (settingsOpen ? " active" : "")
        }
        aria-label="Settings"
        aria-expanded={settingsOpen}
        title="Settings"
        onClick={() =>
          setSettingsOpen(previous => !previous)
        }
      >
        <svg
          width="25"
          height="25"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="
            M12 8
            A4 4 0 1 0 12 16
            A4 4 0 1 0 12 8
          " />

          <path d="
            M19.4 15
            A1.65 1.65 0 0 0 19.73 16.82
            L19.79 16.88
            A2 2 0 0 1 16.96 19.71
            L16.9 19.65
            A1.65 1.65 0 0 0 15.08 19.32
            A1.65 1.65 0 0 0 14.08 20.83
            V21
            A2 2 0 0 1 10.08 21
            V20.92
            A1.65 1.65 0 0 0 9 19.4
            A1.65 1.65 0 0 0 7.18 19.73
            L7.12 19.79
            A2 2 0 0 1 4.29 16.96
            L4.35 16.9
            A1.65 1.65 0 0 0 4.68 15.08
            A1.65 1.65 0 0 0 3.17 14.08
            H3
            A2 2 0 0 1 3 10.08
            H3.08
            A1.65 1.65 0 0 0 4.6 9
            A1.65 1.65 0 0 0 4.27 7.18
            L4.21 7.12
            A2 2 0 0 1 7.04 4.29
            L7.1 4.35
            A1.65 1.65 0 0 0 8.92 4.68
            A1.65 1.65 0 0 0 9.92 3.17
            V3
            A2 2 0 0 1 13.92 3
            V3.08
            A1.65 1.65 0 0 0 15 4.6
            A1.65 1.65 0 0 0 16.82 4.27
            L16.88 4.21
            A2 2 0 0 1 19.71 7.04
            L19.65 7.1
            A1.65 1.65 0 0 0 19.32 8.92
            A1.65 1.65 0 0 0 20.83 9.92
            H21
            A2 2 0 0 1 21 13.92
            H20.92
            A1.65 1.65 0 0 0 19.4 15
            Z
          " />
        </svg>
      </button>

      <main className="main-content">

        {/* Application header */}

        <header className="app-header">
          <Wordmark />

          <Navigation
            page={page}
            section={section}
            allowGrimoire={gameSettings.allowGrimoire}
            onChange={navigate}
          />


          <p className="app-subtitle">
            {page === "player" ? "Player" : "Game Master"}
          </p>
        </header>

        <NotationNavigation.Provider value={page === "dm" || gameSettings.allowReference ? { open: openNotation, requested: notationRequested } : null}>
        <FigureBalance.Provider value={gameSettings.elementConstants}><FigureInkBalance.Provider value={gameSettings}>
        <MaterialDescriptions.Provider value={gameSettings.materialDescriptions}>
        {page === "player" && <PlayerArea section={section} onSectionChange={navigate} settings={gameSettings} affinityElement={THEME_AFFINITY[appearance.theme]}/>}
        {/* Game Master dashboard */}

        {DungeonMaster && page === "dm" && (
          <Suspense fallback={null}>
          <DungeonMaster
            section={section}
            settings={gameSettings}
            affinityElement={THEME_AFFINITY[appearance.theme]}
            onChange={setGameSettings}
          />
          </Suspense>
        )}

        </MaterialDescriptions.Provider>
        </FigureInkBalance.Provider></FigureBalance.Provider>
        </NotationNavigation.Provider>
      </main>

      {/* Personal settings panel */}

      {settingsOpen && (
        <SettingsPanel
          settings={appearance}
          page={page}
          onViewChange={accessPage ? undefined : switchView}
          onSignOut={onSignOut}
          onChange={setAppearance}
          onClose={() => setSettingsOpen(false)}
        />
      )}

    </div>
  );
}
