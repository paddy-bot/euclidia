import { useRef, type PointerEvent } from "react";
import { chevronPath, CONNECTION_CHEVRON_WIDTH } from "../engine/castingCircleLayout";
import { apertureChevronAngles, apertureModeLabel, apertureSweep, type ApertureConservation } from "../engine/aperture";

import { taperedTemporalPath } from "../engine/temporalLensGeometry";
import { temporalModeLabel, type TemporalMode } from "../engine/temporal";

type LensProps = {
  radius: number;
  value: number;
  onChange?: (value: number, firstChange: boolean) => void;
  apertureMode?: ApertureConservation;
  temporalMode?: TemporalMode;
  onTemporalChange?: (value: number, mode: TemporalMode, firstChange: boolean) => void;
  onApertureChange?: (value: number, mode: ApertureConservation, firstChange: boolean) => void;
  label: string;
  thick?: boolean;
  color?: string;
};

export default function Lens({ radius, value, onChange, apertureMode, onApertureChange, temporalMode, onTemporalChange, label,
  thick = false, color = "var(--matrix-gold, #C9B47D)" }: LensProps) {
  const drag = useRef<{ last: number; sweep: number; emitted: number; mode?: ApertureConservation; changed: boolean } | null>(null);
  const length = 2 * Math.PI * radius;
  const mode = apertureMode ?? (temporalMode === undefined ? undefined : temporalMode === "continuation" ? "radius" : "area");
  const onDirectedChange = onApertureChange ?? (onTemporalChange && ((degrees: number, next: ApertureConservation, first: boolean) =>
    onTemporalChange(degrees, next === "radius" ? "continuation" : "persistence", first)));
  const signedValue = mode === "radius" ? -value : value;
  const title = `${label}: ${value}°${apertureMode ? ` · ${apertureModeLabel(apertureMode)}` : temporalMode ? ` · ${temporalModeLabel(temporalMode)}` : ""}`;

  const temporal = thick || temporalMode !== undefined;
  const taper = temporal ? taperedTemporalPath(radius, value, temporalMode) : "";
  const marks = apertureMode ? apertureChevronAngles(value, apertureMode).map(degrees => {
    const direction = Math.sign(degrees);
    const angle = degrees * Math.PI / 180;
    const tip = { x: 220 + radius * Math.sin(angle), y: 220 - radius * Math.cos(angle) };
    return chevronPath(tip, angle + (direction < 0 ? Math.PI : 0), 5, 4);
  }) : [];

  function angle(event: PointerEvent<SVGGElement>) {
    const matrix = event.currentTarget.ownerSVGElement?.getScreenCTM();
    if (!matrix) return 0;
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    return Math.atan2(point.x - 220, 220 - point.y) * 180 / Math.PI;
  }

  return <g data-aperture-mode={apertureMode} data-temporal-mode={temporalMode}>
    {mode && <title>{title}</title>}
    {taper && <path d={taper} fill={color} pointerEvents="none" />}
    {!temporal && value > 0 && <circle cx="220" cy="220" r={radius} fill="none" stroke={color}
      strokeWidth={1.5} strokeDasharray={`${length * value / 360} ${length}`}
      transform={mode === "radius" ? "translate(440 0) scale(-1 1) rotate(-90 220 220)" : "rotate(-90 220 220)"}
      pointerEvents="none" />}
    {marks.length > 0 && <path d={marks.join(" ")}
      fill="none" stroke={color} strokeWidth={CONNECTION_CHEVRON_WIDTH} pointerEvents="none" />}
    {(onChange || onDirectedChange) && <g role="slider" tabIndex={0} aria-label={label}
      aria-valuemin={0} aria-valuemax={360} aria-valuenow={value} aria-valuetext={title}
      style={{ cursor: "grab", touchAction: "none" }}
      onKeyDown={event => {
        if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
        event.preventDefault();
        const direction = event.key === "ArrowLeft" ? -1 : 1;
        if (mode && onDirectedChange) {
          const next = event.shiftKey && event.key.startsWith("Arrow")
            ? { angle: value, mode: direction < 0 ? "radius" as const : "area" as const }
            : apertureSweep(event.key === "Home" ? 0 : event.key === "End"
              ? (mode === "radius" ? -360 : 360) : signedValue + direction * 30, mode);
          if (next.angle !== value || next.mode !== mode) onDirectedChange(next.angle, next.mode, true);
        } else {
          const next = event.key === "Home" ? 0 : event.key === "End" ? 360 : Math.max(0, Math.min(360, value + direction * 30));
          if (next !== value) onChange?.(next, true);
        }
      }}
      onPointerDown={event => {
        event.stopPropagation();
        drag.current = { last: angle(event), sweep: signedValue, emitted: value, mode, changed: false };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={event => {
        const state = drag.current;
        if (!state) return;
        event.stopPropagation();
        const current = angle(event);
        const delta = (current - state.last + 540) % 360 - 180;
        state.sweep = Math.max(mode ? -360 : 0, Math.min(360, state.sweep + delta));
        state.last = current;
        const next = apertureSweep(state.sweep, state.mode);
        if (next.angle === state.emitted && (!mode || next.mode === state.mode)) return;
        const firstChange = !state.changed;
        state.changed = true;
        state.emitted = next.angle;
        state.mode = next.mode;
        if (mode) onDirectedChange?.(next.angle, next.mode, firstChange);
        else onChange?.(next.angle, firstChange);
      }}
      onPointerUp={() => { drag.current = null; }}
      onLostPointerCapture={() => { drag.current = null; }}>
      <title>{title}</title>
      <g transform={`rotate(${signedValue} 220 220) translate(220 ${220 - radius})`}>
        <circle r="9" fill="transparent" />
        <path d="M0 -5L5 0L0 5L-5 0Z" fill={color} />
      </g>
    </g>}
  </g>;
}
