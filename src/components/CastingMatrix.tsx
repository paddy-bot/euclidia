import Lens from "./Lens";
import type { ReactNode } from "react";

import {
  MATRIX_CENTER,
  generateMatrixPoints,
  getGridSpacing,
  getRingLayout,
} from "../engine/geometry";

interface CastingMatrixProps {
  diameter?: number;
  sigilEditor?: boolean;
  temporalIndex?: number;
  onTemporalIndexChange?: (index: number) => void;
  children?: ReactNode;
  aperture?: number;
  onApertureChange?: (value:number)=>void;
}



export default function CastingMatrix({
  diameter = 7,
  sigilEditor = false,
  temporalIndex = 0,
  onTemporalIndexChange,
  children, aperture, onApertureChange,
}: CastingMatrixProps) {
  const points = generateMatrixPoints(diameter);
  const spacing = getGridSpacing(diameter);
  const layout = getRingLayout(diameter);
  const ringStroke = sigilEditor ? "var(--matrix-accent)" : "var(--matrix-gold, #C9B47D)";
  // The sigil editor draws on a smaller canvas than the spell editor.
  const editorRingWidth = sigilEditor ? 1.4 : undefined;

  return (
    <svg
      className="casting-matrix"
      viewBox="0 0 440 456"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Sigil"
    >
      <g>
      <circle
        cx={MATRIX_CENTER}
        cy={MATRIX_CENTER}
        r="var(--inner-radius, 178)"
        fill="none"
        stroke={ringStroke}
        strokeOpacity={sigilEditor ? 1 : 0.55}
        strokeWidth={editorRingWidth ?? "var(--circle-weight, 1)"}
      />

      {aperture===undefined?<circle cx="220" cy="220" r={layout.boundary} fill="none" stroke={ringStroke} strokeWidth={editorRingWidth}/>:<Lens radius={layout.boundary} value={aperture} label="Aperture Lens"/>}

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

      <g pointerEvents="none" fill="none" stroke="#C9B47D" strokeWidth="1.1" className="matrix-ornaments" transform="translate(220 220)">
        <g className="ornament Compass"><circle r="202"/>{Array.from({length:72},(_,i)=><path key={i} transform={`rotate(${i*5})`} d={`M0 -201V${i%6===0?-195:-198}`}/>)}{[0,90,180,270].map(a=><path key={a} transform={`rotate(${a})`} d="M0 -215L-7 -203L0 -195L7 -203Z" fill="#C9B47D"/>)}</g>
        <g className="ornament Arcane"><circle r="186" strokeDasharray="2 5"/>{Array.from({length:12},(_,i)=><path key={i} transform={`rotate(${i*30+15})`} d="M0 -193L12 -186L0 -179L-12 -186Z M0 -190L6 -186L0 -182L-6 -186Z"/>)}</g>
        <g className="ornament Astral"><circle r="202"/><circle r="174"/>{Array.from({length:12},(_,i)=><g key={i} transform={`rotate(${i*30+15})`}><path d="M0 -193Q3 -187 10 -186Q3 -185 0 -179Q-3 -185 -10 -186Q-3 -187 0 -193Z"/><circle cy="-186" r="1.5"/></g>)}</g>
        <g className="ornament Runic"><circle r="174"/>{Array.from({length:24},(_,i)=><path key={i} transform={`rotate(${i*15+7.5})`} d={["M0 -192V-180 M0 -192L6 -186L0 -184","M-5 -192L5 -180 M5 -192L-5 -180","M-5 -180V-192L5 -184V-192","M0 -192L-6 -186L0 -180L6 -186Z"][i%4]}/>)}</g>
        <g className="ornament Eclipse"><circle r="202"/>{Array.from({length:12},(_,i)=><g key={i} transform={`rotate(${i*30+15})`}><path d="M-25 -186Q0 -205 25 -186Q0 -173 -25 -186Z"/><circle cy="-186" r="4"/></g>)}</g>
      </g>
      {/* Drawing layer */}

      {children}

      </g>
      {onApertureChange&&<Lens radius={layout.boundary} value={aperture??0} onChange={onApertureChange} label="Aperture Lens"/>}
      {(aperture!==undefined||onTemporalIndexChange||temporalIndex>0)&&<Lens radius={186} value={temporalIndex*30} onChange={onTemporalIndexChange?v=>onTemporalIndexChange(v/30):undefined} label="Temporal Lens" thick/>}
    </svg>
  );
}
