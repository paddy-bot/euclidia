import type {Page} from "./Navigation";
import { useState, type CSSProperties } from "react";
import { CAST_PRESENTATION_KEY, PRESENTATION_MODES, loadCastPresentation, type CastPresentationMode } from "../engine/castingTimeline";

import CastingMatrix from "./CastingMatrix";

import { THEME_LIST } from "../settings/themes";

import {
  DEFAULT_APPEARANCE,
  MATRIX_THEMES,
} from "../settings/appearance";

import type {
  AppearanceSettings,
} from "../settings/appearance";

interface Props {
  page: Page;
  onViewChange?: (page:Page)=>void;
  onSignOut?: () => void;
  settings: AppearanceSettings;
  onChange: (settings: AppearanceSettings) => void;
  onClose: () => void;
}

export default function SettingsPanel({
  settings, page, onViewChange, onSignOut,
  onChange,
  onClose,
}: Props) {
  const [castMode, setCastMode] = useState(loadCastPresentation);
  return (
    <aside className="settings-panel">

      {/* Settings header */}

      <div className="settings-header">
        <h2>Settings</h2>

        <button
          className="icon-button close-button"
          aria-label="Close settings"
          title="Close settings"
          onClick={onClose}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          >
            <path d="M6 6L18 18M18 6L6 18" />
          </svg>
        </button>
      </div>

      {onViewChange && <section className="settings-section">
        <h3>Interface view</h3>
        <div className="view-switch" role="group" aria-label="Interface view">
          <button type="button" aria-pressed={page==="player"} onClick={()=>onViewChange("player")}>Player</button>
          <button type="button" aria-pressed={page==="dm"} onClick={()=>onViewChange("dm")}>Game Master</button>
        </div>
      </section>}
      <section className="settings-section">
        <h3>Casting circle</h3>
        <div className="theme-grid casting-circle-options" role="group" aria-label="Casting circle style">
          {MATRIX_THEMES.map(matrixTheme => {
            const selected = settings.matrixTheme === matrixTheme;
            return <button key={matrixTheme} type="button" className={`theme-option${selected ? " selected" : ""}`}
              aria-pressed={selected} onClick={() => onChange({ ...settings, matrixTheme })}>
              <span className="theme-preview" data-matrix-theme={matrixTheme} aria-hidden="true">
                <CastingMatrix diameter={5} showOrnaments />
              </span>
              <span className="theme-name">{matrixTheme}</span>
              {selected && <span className="theme-check" aria-hidden="true">✓</span>}
            </button>;
          })}
        </div>
      </section>

      <section className="settings-section">
        <label>Casting presentation <select value={castMode} onChange={event => {
          const mode = event.target.value as CastPresentationMode;
          localStorage.setItem(CAST_PRESENTATION_KEY, mode);
          setCastMode(mode);
        }}>
          {PRESENTATION_MODES.map(mode => <option key={mode}>{mode}</option>)}
        </select></label>
      </section>

      {/* Appearance themes */}

      <section className="settings-section">
        <h3>Appearance</h3>

        <div className="theme-grid">
          {THEME_LIST.map(theme => {
            const selected =
              settings.theme === theme.id;

            const previewStyle = {
              background: theme.pageBackground,

              "--page-background":
                theme.pageBackground,

              "--matrix-background":
                theme.matrixBackground,

              "--matrix-accent":
                theme.accent,

              "--panel-background":
                theme.panelBackground,

              "--text-primary":
                theme.textPrimary,

              "--text-secondary":
                theme.textSecondary,

              "--border-color":
                theme.border,

              colorScheme: theme.colorScheme,
            } as CSSProperties;

            return (
              <button
                key={theme.id}
                className={
                  "theme-option" +
                  (selected ? " selected" : "")
                }
                aria-pressed={selected}
                onClick={() =>
                  onChange({
                    ...settings,
                    theme: theme.id,
                  })
                }
              >
                <div
                  className="theme-preview"
                  style={previewStyle}
                >
                  <CastingMatrix diameter={5} />
                </div>

                <span className="theme-name">
                  {theme.name}
                </span>

                {selected && (
                  <span className="theme-check">
                    ✓
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Reset personal settings */}

      <section className="settings-section">
        <button
          className="reset-button"
          onClick={() =>
            onChange({
              ...DEFAULT_APPEARANCE,
            })
          }
        >
          Restore Default Appearance
        </button>

        {onSignOut && (
          <button className="reset-button settings-sign-out" type="button" onClick={onSignOut}>Sign out</button>
        )}
      </section>

    </aside>
  );
}
