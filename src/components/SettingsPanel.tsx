import type {Page} from "./Navigation";
import type { CSSProperties } from "react";

import CastingMatrix from "./CastingMatrix";

import { THEME_LIST } from "../settings/themes";

import {
  DEFAULT_APPEARANCE,
} from "../settings/appearance";

import type {
  AppearanceSettings,
} from "../settings/appearance";

interface Props {
  page: Page;
  onViewChange: (page:Page)=>void;
  settings: AppearanceSettings;
  onChange: (settings: AppearanceSettings) => void;
  onClose: () => void;
}

export default function SettingsPanel({
  settings, page, onViewChange,
  onChange,
  onClose,
}: Props) {
  return (
    <aside className="settings-panel">

      {/* Settings header */}

      <div className="settings-header">
        <div>
          <h2>Settings</h2>

          <p>
            Customize your personal experience.
          </p>
        </div>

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

      <section className="settings-section">
        <h3>Interface view</h3>
        <div className="view-switch" role="group" aria-label="Interface view">
          <button type="button" aria-pressed={page==="player"} onClick={()=>onViewChange("player")}>Player</button>
          <button type="button" aria-pressed={page==="dm"} onClick={()=>onViewChange("dm")}>Game Master</button>
        </div>
      </section>
      {/* Appearance themes */}

      <section className="settings-section">
        <h3>Appearance</h3>

        <p className="settings-description">
          Choose the visual theme of your casting
          environment.
        </p>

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

        <p className="save-notice">
          Personal settings are saved automatically.
        </p>
      </section>

    </aside>
  );
}