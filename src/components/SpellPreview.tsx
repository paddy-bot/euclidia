import { recognizeRunes } from "../engine/recognition";
import { loadRunes } from "../engine/runes";
import { useId, useMemo, type CSSProperties } from "react";
import { castingCircleLayout } from "../engine/castingCircleLayout";
import { getGridSpacing, getRingLayout, SPELL_TEMPORAL_RADIUS } from "../engine/geometry";
import { connectionStage, orderedConnectionStages, type Inscription } from "../engine/inscription";
import CastingOrnaments from "./CastingOrnaments";
import Lens from "./Lens";

export default function SpellPreview({ drawing, thumbnail = false, prepared = false, animated = false, burnDirection = 0, burnPace = 0, colors, onAnimationComplete }: {
 drawing: Inscription; thumbnail?: boolean; prepared?: boolean; animated?: boolean;
 colors?: Record<string, Record<number, string>>;
 burnDirection?: number;
 burnPace?: number;
 onAnimationComplete?: () => void;
}) {
 const marker = useId();
 const strokeColors = useMemo(() => {
   if (colors) return colors;
   const runes = loadRunes();
   return Object.fromEntries(drawing.parts.map(part => [part.id, recognizeRunes(part.sigil.strokes, runes).strokeColors]));
 }, [colors, drawing.parts]);
 const { positioned, radius, route } = castingCircleLayout(drawing.parts);
 const ids = new Set(positioned.map(part => part.id));
 const links = drawing.links.filter(({ a, b }) => a.id !== b.id && ids.has(a.id) && ids.has(b.id));
 const stages = orderedConnectionStages(links);
 const stageInterval = 280;
 const burnDelay = 850 + Math.max(0, stages.length - 1) * stageInterval;
 const burnDuration = 1950;
 const paceProfiles = [
   [0, .46, .79, 1],
   [0, .21, .54, 1],
   [0, .27, .73, 1],
   [0, .42, .64, 1],
 ];
 const pace = paceProfiles[burnPace] ?? paceProfiles[0];
 const burnEasing = `linear(${pace.join(", ")})`;
 const radians = burnDirection * Math.PI / 180;
 const burnPosition = (x: number, y: number) =>
   (-(x - 220) * Math.sin(radians) + (y - 220) * Math.cos(radians) + 220) / 440;
 function emberDelay(x: number, y: number) {
   const consumed = Math.max(0, Math.min(1, 1 - burnPosition(x, y)));
   const segment = pace.findIndex((stop, index) => index > 0 && consumed <= stop);
   const proportion = (consumed - pace[segment - 1]) / (pace[segment] - pace[segment - 1]);
   return burnDelay + burnDuration * (segment - 1 + proportion) / (pace.length - 1);
 }
 const scaleStroke = (diameter: number) => getGridSpacing(diameter) * radius / 178;
 const embers = animated ? positioned.flatMap(part => {
   const scale = scaleStroke(part.sigil.diameter);
   const strokes = part.sigil.strokes.flatMap((line, index) => line.slice(1).map((point, previous) => ({
     from: line[previous], to: point, color: strokeColors[part.id]?.[index] ?? "var(--matrix-accent)",
   })));
   if (!strokes.length) return [];
   return Array.from({ length: 56 }, (_, index) => {
     const stroke = strokes[index % strokes.length];
     const fraction = ((index * 17) % 59 + 1) / 60;
     return {
       key: `${part.id}:${index}`,
       x: part.x + (stroke.from.x + (stroke.to.x - stroke.from.x) * fraction) * scale,
       y: part.y - (stroke.from.y + (stroke.to.y - stroke.from.y) * fraction) * scale,
       color: stroke.color,
     };
   });
 }) : [];
 if (animated) {
   const palette = [...new Set(Object.values(strokeColors).flatMap(Object.values))];
   const rimParticles = 84;
   for (let index = 0; index < rimParticles; index++) {
     const angle = 2 * Math.PI * index / rimParticles;
     const orbit = index % 3 === 0 ? 174 : 195;
     const x = 220 + Math.cos(angle) * orbit;
     const y = 220 + Math.sin(angle) * orbit;
     const nearest = positioned.reduce<typeof positioned[number] | undefined>((closest, part) =>
       !closest || Math.hypot(x - part.x, y - part.y) < Math.hypot(x - closest.x, y - closest.y) ? part : closest, undefined);
     const local = nearest ? Object.values(strokeColors[nearest.id] ?? {}) : [];
     const shades = local.length ? local : palette;
     embers.push({ key: `rim:${index}`, x, y, color: shades[index % shades.length] ?? "var(--matrix-accent)" });
   }
 }
 return <svg className={thumbnail ? "registry-inscription-thumbnail" : animated ? "registry-inscription prepared-cast-animation" : "registry-inscription"} viewBox="0 0 440 440"
   onAnimationEnd={event => { if (event.target === event.currentTarget) onAnimationComplete?.(); }}
   aria-hidden={thumbnail || animated || undefined} aria-label={thumbnail ? undefined : "Registered inscription schematic"}
   fill="none" stroke="var(--matrix-accent)" strokeWidth={thumbnail ? 4 : undefined}
   style={animated ? { "--burn-delay": `${burnDelay}ms`, "--burn-duration": `${burnDuration}ms`, "--burn-easing": burnEasing } as CSSProperties : undefined}>
   <defs>
     {animated && <>
       <clipPath id={`${marker}-unburnt`} transform={`rotate(${burnDirection} 220 220)`}>
         <rect className="prepared-unburnt" width="440" height="440" />
       </clipPath>
       <clipPath id={`${marker}-glow-sweep`}><rect className="prepared-glow-reveal" width="440" height="440" /></clipPath>
     </>}
   </defs>
   <g clipPath={animated ? `url(#${marker}-unburnt)` : undefined}>
   <g id={animated ? `${marker}-inscription` : undefined}>
   <circle cx="220" cy="220" r="195" />
   {prepared && <>
     <CastingOrnaments family={drawing.family === "rectilinear" ? "rectilinear" : "radial"} />
     <Lens radius={162} value={drawing.angle} label="Aperture Lens" />
     <Lens radius={SPELL_TEMPORAL_RADIUS} value={drawing.time * 30} label="Temporal Lens" thick />
   </>}
   {links.flatMap(link => link.kind === "synthesis" ? [link, { ...link, a: link.b, b: link.a }] : [link]).map(({ a, b, stage }, i, directed) => {
     const reciprocal = directed.some(link => link.a.id === b.id && link.b.id === a.id);
     const { path, arrowPath } = route({ id: a.id, target: b.id }, { id: b.id, target: a.id }, stage ?? 1, reciprocal);
     return <g className={animated ? "prepared-cast-link" : undefined} key={i}
       style={animated ? { animationDelay: `${stages.indexOf(connectionStage({ stage })) * stageInterval}ms` } : undefined}
     >
       <path d={path} />
       {arrowPath && <path d={arrowPath} strokeWidth={thumbnail ? 2.5 : 1.6} />}
     </g>;
   })}
   {positioned.map(part => <g key={part.id} transform={`translate(${part.x} ${part.y})`}>
     <circle r={radius} />
     <circle r={getRingLayout(part.sigil.diameter).boundary * radius / 178} />
     {part.sigil.strokes.map((line, index) => {
       const points = line.map(point => `${point.x * scaleStroke(part.sigil.diameter)},${-point.y * scaleStroke(part.sigil.diameter)}`).join(" ");
       const color = strokeColors[part.id]?.[index];
       return <polyline key={index} stroke={color} strokeWidth={thumbnail ? 6 : 2} points={points} />;
     })}
   </g>)}
   </g>
   {animated && <g clipPath={`url(#${marker}-glow-sweep)`} aria-hidden="true">
     <use href={`#${marker}-inscription`} className="prepared-sweeping-glow" />
   </g>}
   </g>
   {animated && <g aria-hidden="true">
     {embers.map(({ key, x, y, color }, index) => {
       const ash = index % 3 !== 0;
       const drift = ash ? 93 : 61;
       return <circle key={key} className={ash ? "prepared-cast-ash" : "prepared-cast-ember"}
         cx={x} cy={y} r={ash ? .55 + index % 5 * .15 : 1 + index % 4 * .28}
         stroke="none" fill={ash ? "var(--text-secondary)" : color}
         style={{
           color,
           "--ember-x": `${(index * 19) % drift - Math.floor(drift / 2)}px`,
           "--ember-y": `-${(ash ? 16 : 28) + (index * 13) % 54}px`,
           animationDelay: `${emberDelay(x, y) + index % 5 * 11}ms`,
         } as CSSProperties} />;
     })}
   </g>}
 </svg>;
}
