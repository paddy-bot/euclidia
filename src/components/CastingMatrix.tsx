import MatrixOrnaments from "./MatrixOrnaments";
import Lens from "./Lens";
import type { ReactNode } from "react";
import type { ApertureConservation } from "../engine/aperture";
import type { TemporalMode } from "../engine/temporal";

import {
  MATRIX_CENTER,
  SIGIL_GRID_DISPLAY_SCALE,
  generateMatrixPoints,
  getGridSpacing,
  getRingLayout,
} from "../engine/geometry";

interface CastingMatrixProps {
  diameter?: number;
  sigilEditor?: boolean;
  great?: boolean;
  showOrnaments?: boolean;
  temporalIndex?: number;
  temporalMode?: TemporalMode;
  onTemporalIndexChange?: (index: number, mode: TemporalMode, firstChange: boolean) => void;
  children?: ReactNode;
  aperture?: number;
  apertureConservation?: ApertureConservation;
  onApertureChange?: (value: number, mode: ApertureConservation, firstChange: boolean) => void;
}



export default function CastingMatrix({
  diameter = 7,
  sigilEditor = false,
  great = false,
  showOrnaments = false,
  temporalIndex = 0,
  temporalMode = "persistence",
  onTemporalIndexChange,
  children, aperture, apertureConservation = "area", onApertureChange,
}: CastingMatrixProps) {
  const points = generateMatrixPoints(diameter);
  const spacing = getGridSpacing(diameter);
  const layout = getRingLayout(diameter);
  const ringStroke = sigilEditor ? "var(--matrix-accent)" : "var(--matrix-gold, #C9B47D)";
  // The sigil editor draws on a smaller canvas than the spell editor.
  const editorRingWidth = sigilEditor ? 1.4 : undefined;
  const hasTemporalLens = aperture !== undefined || Boolean(onTemporalIndexChange) || temporalIndex > 0;

  return (
    <svg
      className="casting-matrix"
      viewBox={sigilEditor && !hasTemporalLens ? "0 0 440 440" : "0 0 440 456"}
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Sigil"
    >
      <g>
      <circle
        cx={MATRIX_CENTER}
        cy={MATRIX_CENTER}
        r={178}
        style={{ r: "var(--inner-radius, 178px)", strokeWidth: editorRingWidth ?? "var(--circle-weight, 1)" }}
        fill="none"
        stroke={ringStroke}
        strokeOpacity={sigilEditor ? 1 : 0.55}
        strokeWidth={editorRingWidth ?? 1}
      />

      <g transform={`translate(${MATRIX_CENTER} ${MATRIX_CENTER}) scale(${SIGIL_GRID_DISPLAY_SCALE}) translate(${-MATRIX_CENTER} ${-MATRIX_CENTER})`}>
      {aperture===undefined && <circle cx="220" cy="220" r={layout.boundary} fill="none" stroke={ringStroke} strokeWidth={editorRingWidth}/>}
      {great && <circle className="great-element-ring" cx="220" cy="220" r={layout.boundary} />}

      <g className="appearance-grid" pointerEvents="none" stroke="var(--matrix-gold, #C9B47D)" strokeWidth="0.5" opacity="0.3">
        {[...layout.elementRadii,...layout.modifierRadii].map((r,i)=><circle key={i} cx={MATRIX_CENTER} cy={MATRIX_CENTER} r={r} fill="none"/>)}
      </g>
      <path className="appearance-axes" d="M60 220H380 M220 60V380" stroke="var(--matrix-gold, #C9B47D)" opacity=".55" pointerEvents="none"/>
      {points.map(point => (
        <circle
          key={point.id} className="appearance-vertex"
          cx={MATRIX_CENTER + point.x * spacing}
          cy={MATRIX_CENTER - point.y * spacing}
          r={
            point.x === 0 && point.y === 0
              ? 3
              : 1.9
          }
          fill="var(--matrix-gold, #C9B47D)"
        />
      ))}

      {children}
      </g>
      {aperture!==undefined && <Lens radius={layout.boundary * SIGIL_GRID_DISPLAY_SCALE} value={aperture}
        apertureMode={apertureConservation} onApertureChange={onApertureChange} label="Aperture Lens"/>}
      {showOrnaments && !sigilEditor && <MatrixOrnaments />}
      </g>
      {hasTemporalLens && <Lens radius={186} value={temporalIndex*30} temporalMode={temporalMode}
        onTemporalChange={onTemporalIndexChange ? (value, mode, firstChange) => onTemporalIndexChange(value / 30, mode, firstChange) : undefined}
        label="Temporal Lens" thick/>}
    </svg>
  );
}
