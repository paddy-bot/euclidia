import { useId, type CSSProperties } from "react";
import { castingCircleLayout } from "../engine/castingCircleLayout";
import { getGridSpacing, getRingLayout, SPELL_TEMPORAL_RADIUS } from "../engine/geometry";
import type { Inscription } from "../engine/inscription";
import CastingOrnaments from "./CastingOrnaments";
import Lens from "./Lens";

export default function SpellPreview({ drawing, thumbnail = false, prepared = false, animated = false, colors }: {
 drawing: Inscription; thumbnail?: boolean; prepared?: boolean; animated?: boolean;
 colors?: Record<string, Record<number, string>>;
}) {
 const marker = useId();
 const { positioned, radius, route } = castingCircleLayout(drawing.parts);
 const accents = [...new Set(Object.values(colors ?? {}).flatMap(Object.values))];
 const palette = accents.length ? accents : ["var(--matrix-accent)"];
 const ids = new Set(positioned.map(part => part.id));
 const links = drawing.links.filter(({ a, b }) => a.id !== b.id && ids.has(a.id) && ids.has(b.id));
 return <svg className={thumbnail ? "registry-inscription-thumbnail" : animated ? "registry-inscription prepared-cast-animation" : "registry-inscription"} viewBox="0 0 440 440"
   aria-hidden={thumbnail || undefined} aria-label={thumbnail ? undefined : "Registered inscription schematic"}
   fill="none" stroke="var(--matrix-accent)" strokeWidth={thumbnail ? 4 : undefined}>
   <defs>
     <marker id={marker} markerWidth="7" markerHeight="7" refX="3" refY="4" orient="auto">
       <path d="M0 1L4 4L0 7" strokeWidth="1" />
     </marker>
     <marker id={`${marker}-mutual`} markerWidth="16" markerHeight="8" refX="8" refY="4" orient="auto">
       <path d="M2 4L6 1M2 4L6 7M14 4L10 1M14 4L10 7" strokeWidth="1" />
     </marker>
   </defs>
   <circle cx="220" cy="220" r="195" />
   {prepared && <>
     <CastingOrnaments family={drawing.family === "rectilinear" ? "rectilinear" : "radial"} />
     <Lens radius={162} value={drawing.angle} label="Aperture Lens" />
     <Lens radius={SPELL_TEMPORAL_RADIUS} value={drawing.time * 30} label="Temporal Lens" thick />
   </>}
   {links.map(({ a, b, kind }, i) => {
     const mutual = kind === "synthesis" || links.some(link => link.a.id === b.id && link.b.id === a.id);
     if (mutual && links.slice(0, i).some(link => link.a.id === b.id && link.b.id === a.id)) return null;
     const { path } = route({ id: a.id, target: b.id }, { id: b.id, target: a.id });
     return <path className={animated ? "prepared-cast-link" : undefined} key={i} d={path} markerMid={`url(#${mutual ? `${marker}-mutual` : marker})`} />;
   })}
   {positioned.map(part => <g key={part.id} className={animated ? "prepared-cast-sigil" : undefined} transform={`translate(${part.x} ${part.y})`}>
     <circle r={radius} />
     <circle r={getRingLayout(part.sigil.diameter).boundary * radius / 178} />
     {part.sigil.strokes.map((line, i) => <polyline key={i} stroke={colors?.[part.id]?.[i]} strokeWidth={thumbnail ? 6 : 2}
       points={line.map(point => `${point.x * getGridSpacing(part.sigil.diameter) * radius / 178},${-point.y * getGridSpacing(part.sigil.diameter) * radius / 178}`).join(" ")} />)}
   </g>)}
   {animated && <g className="prepared-cast-burst" aria-hidden="true">
     {[1, 2, 3].map((ring, index) => <circle key={ring} className="prepared-cast-wave"
       cx="220" cy="220" r={38 + index * 24} stroke={palette[index % palette.length]}
       strokeWidth={3 - index * .5} style={{ animationDelay: `${350 + index * 155}ms` }} />)}
     {Array.from({ length: 32 }, (_, index) => {
       const angle = index * Math.PI * 2 / 32;
       const distance = 132 + index % 5 * 16;
       return <circle key={index} className="prepared-cast-spark" cx="220" cy="220"
         r={1.5 + index % 4 * .55} stroke="none" fill={palette[index % palette.length]}
         style={{ "--spark-x": `${Math.cos(angle) * distance}px`,
           "--spark-y": `${Math.sin(angle) * distance}px`,
           animationDelay: `${860 + index % 7 * 30}ms` } as CSSProperties} />;
     })}
   </g>}
 </svg>;
}
