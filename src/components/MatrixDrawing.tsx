import { useRef, useState, useEffect } from "react";

import type { PointerEvent } from "react";

import {
  MATRIX_CENTER,
  MATRIX_RADIUS,
  generateMatrixPoints,
  getGridSpacing,
} from "../engine/geometry";

import type {
  RunePoint,
  Stroke,
} from "../engine/runes";

export type DrawingMode =
  | "draw"
  | "erase"
  | "lift";

interface Props {
  diameter: number;
  strokes: Stroke[];
  mode: DrawingMode;

  start: RunePoint | null;

  onStartChange: (
    point: RunePoint | null
  ) => void;

  onChange: (strokes: Stroke[]) => void;

  onStart: () => void;

  strokeColors?: Record<number, string>;
}

/* Geometry helpers */

function samePoint(
  a: RunePoint,
  b: RunePoint
): boolean {
  return a.x === b.x && a.y === b.y;
}

function distanceToSegment(
  point: RunePoint,
  a: RunePoint,
  b: RunePoint
): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;

  const lengthSquared =
    dx * dx + dy * dy;

  if (lengthSquared === 0) {
    return Math.hypot(
      point.x - a.x,
      point.y - a.y
    );
  }

  const t = Math.max(
    0,
    Math.min(
      1,
      (
        (point.x - a.x) * dx +
        (point.y - a.y) * dy
      ) / lengthSquared
    )
  );

  const closestX = a.x + t * dx;
  const closestY = a.y + t * dy;

  return Math.hypot(
    point.x - closestX,
    point.y - closestY
  );
}

/* Drawing component */

export default function MatrixDrawing({
  diameter,
  strokes,
  mode,
  start,
  onStartChange,
  onChange,
  onStart,
  strokeColors = {},
}: Props) {
  const [hover, setHover] =
    useState<RunePoint | null>(null);

  const [selected,setSelected]=useState<number[]>([]);
  useEffect(()=>{setSelected([]);},[strokes]);
  useEffect(()=>{const f=(e:KeyboardEvent)=>{if(e.key==='Escape')setSelected([]);};window.addEventListener('keydown',f);return()=>window.removeEventListener('keydown',f);},[]);
  function replicate(n:number){
    const next=[...strokes];
    const equal=(a:RunePoint,b:RunePoint)=>Math.hypot(a.x-b.x,a.y-b.y)<1e-7;
    for(let j=1;j<n;j++)for(const i of selected){const a=j*2*Math.PI/n;const line=strokes[i].map(p=>{const x=p.x*Math.cos(a)+p.y*Math.sin(a),y=p.y*Math.cos(a)-p.x*Math.sin(a);return points.reduce((best,q)=>Math.hypot(q.x-x,q.y-y)<Math.hypot(best.x-x,best.y-y)?q:best,points[0]);}).map(({x,y})=>({x,y}));if(!next.some(s=>s.length===line.length&&(s.every((p,k)=>equal(p,line[k]))||s.every((p,k)=>equal(p,line[line.length-1-k])))))next.push(line);}
    onStart();onChange(next);setSelected([]);onStartChange(null);
  }
  const erasing = useRef(false);

  const eraseStrokes =
    useRef<Stroke[]>([]);

  const eraseCheckpoint =
    useRef(false);

  const points =
    generateMatrixPoints(diameter);

  const spacing =
    getGridSpacing(diameter);

  /* Coordinate conversion */

  function toSVG(
    point: RunePoint
  ): RunePoint {
    return {
      x: MATRIX_CENTER + point.x * spacing,
      y: MATRIX_CENTER - point.y * spacing,
    };
  }

  function pointerPosition(
    event: PointerEvent<SVGCircleElement>
  ): RunePoint | null {
    const svg =
      event.currentTarget.ownerSVGElement;

    if (!svg) return null;

    const matrix = event.currentTarget.getScreenCTM();

    if (!matrix) return null;

    const point = svg.createSVGPoint();

    point.x = event.clientX;
    point.y = event.clientY;

    const transformed =
      point.matrixTransform(
        matrix.inverse()
      );

    return {
      x: transformed.x,
      y: transformed.y,
    };
  }

  function nearestPoint(
    position: RunePoint
  ): RunePoint | null {
    let nearest: RunePoint | null = null;

    let nearestDistance =
      spacing * 0.48;

    for (const point of points) {
      const svgPoint = toSVG(point);

      const distance = Math.hypot(
        position.x - svgPoint.x,
        position.y - svgPoint.y
      );

      if (distance < nearestDistance) {
        nearestDistance = distance;

        nearest = {
          x: point.x,
          y: point.y,
        };
      }
    }

    return nearest;
  }

  function insideMatrix(
    position: RunePoint
  ): boolean {
    return Math.hypot(
      position.x - MATRIX_CENTER,
      position.y - MATRIX_CENTER
    ) <= MATRIX_RADIUS;
  }

  /* Pen controls */

  function liftPen() {
    onStartChange(null);
    setHover(null);
  }

  /* Eraser */

  function eraseAt(
    position: RunePoint
  ) {
    const current = eraseStrokes.current;

    const next = current.filter(stroke => {
      for (
        let index = 0;
        index < stroke.length - 1;
        index++
      ) {
        const a = toSVG(stroke[index]);

        const b = toSVG(
          stroke[index + 1]
        );

        if (
          distanceToSegment(
            position,
            a,
            b
          ) < 8
        ) {
          return false;
        }
      }

      return true;
    });

    if (next.length === current.length) {
      return;
    }

    // Record only one undo checkpoint
    // for an entire erasing gesture.

    if (!eraseCheckpoint.current) {
      onStart();
      eraseCheckpoint.current = true;
    }

    eraseStrokes.current = next;

    onChange(next);
  }

  function stopErasing() {
    erasing.current = false;
    eraseCheckpoint.current = false;
  }

  /* Pointer interaction */

  function handlePointerDown(
    event: PointerEvent<SVGCircleElement>
  ) {
    if (event.button === 2) {
      liftPen();
      return;
    }

    if (event.button !== 0) return;

    event.preventDefault();

    const position =
      pointerPosition(event);

    if (!position) return;

    if(event.shiftKey){
      const hit=strokes.findIndex(s=>s.some((p,i)=>i>0&&distanceToSegment(position,toSVG(s[i-1]),toSVG(p))<9));
      if(hit>=0){const group=new Set([hit]);let changed=true;while(changed){changed=false;for(let i=0;i<strokes.length;i++)if(!group.has(i)&&[...group].some(j=>strokes[i].some(p=>strokes[j].some(q=>samePoint(p,q))))){group.add(i);changed=true;}}setSelected(old=>old.includes(hit)?old.filter(i=>!group.has(i)):[...new Set([...old,...group])]);}else setSelected([]);
      liftPen();return;
    }
    setSelected([]);
    if (mode === "lift") {
      liftPen();
      return;
    }

    if (mode === "erase") {
      liftPen();

      erasing.current = true;
      eraseCheckpoint.current = false;
      eraseStrokes.current = strokes;

      event.currentTarget.setPointerCapture(
        event.pointerId
      );

      eraseAt(position);

      return;
    }

    const point =
      nearestPoint(position);

    if (!point) {
      if (!insideMatrix(position)) {
        liftPen();
      }

      return;
    }

    // First click places the pen.

    if (!start) {
      onStartChange(point);
      setHover(point);
      return;
    }

    // Clicking the current vertex
    // lifts the pen.

    if (samePoint(start, point)) {
      liftPen();
      return;
    }

    // Prevent duplicate lines,
    // regardless of drawing direction.

    const duplicate = strokes.some(stroke => {
      for (
        let index = 0;
        index < stroke.length - 1;
        index++
      ) {
        const a = stroke[index];
        const b = stroke[index + 1];

        const forward =
          samePoint(a, start) &&
          samePoint(b, point);

        const backward =
          samePoint(a, point) &&
          samePoint(b, start);

        if (forward || backward) {
          return true;
        }
      }

      return false;
    });

    if (!duplicate) {
      onStart();

      onChange([
        ...strokes,
        [
          { ...start },
          { ...point },
        ],
      ]);
    }

    // Continue drawing from the
    // newly selected vertex.

    onStartChange(point);
    setHover(point);
  }

  function handlePointerMove(
    event: PointerEvent<SVGCircleElement>
  ) {
    const position =
      pointerPosition(event);

    if (!position) return;

    if (mode === "erase") {
      setHover(null);

      if (erasing.current) {
        eraseAt(position);
      }

      return;
    }

    if (mode !== "draw") {
      setHover(null);
      return;
    }

    if (!insideMatrix(position)) {
      liftPen();
      return;
    }

    setHover(
      nearestPoint(position)
    );
  }

  function handlePointerUp(
    event: PointerEvent<SVGCircleElement>
  ) {
    stopErasing();

    if (
      event.currentTarget.hasPointerCapture(
        event.pointerId
      )
    ) {
      event.currentTarget.releasePointerCapture(
        event.pointerId
      );
    }
  }

  function handlePointerLeave() {
    if (!erasing.current) {
      liftPen();
    }
  }

  /* Drawing preview */

  const previewStart =
    start ? toSVG(start) : null;

  const previewEnd =
    hover ? toSVG(hover) : null;

  const showPreview =
    mode === "draw" &&
    start !== null &&
    hover !== null &&
    !samePoint(start, hover);

  /* Render geometry */

  return (
    <g className="matrix-drawing">

      {/* Completed strokes */}

      <g pointerEvents="none">
        {strokes.map((stroke, index) => {
          const recognized =
            strokeColors[index] !== undefined;

          const color =
            strokeColors[index] ??
            "var(--matrix-gold, #C9B47D)";

          return (
            <polyline
              key={index}
              points={stroke.map(point => {
                const position = toSVG(point);

                return `${position.x},${position.y}`;
              }).join(" ")}
              fill="none"
              stroke={selected.includes(index)?"#fff1b0":color}
              strokeWidth="var(--drawing-weight, 2.5)"
              strokeLinecap="round"
              strokeLinejoin="round"
              data-recognized={recognized}
              style={{
                color,
                transition:
                  "stroke 180ms ease",
              }}
            />
          );
        })}
      </g>

      {/* Dashed preview line */}

      {showPreview &&
        previewStart &&
        previewEnd && (
          <line
            x1={previewStart.x}
            y1={previewStart.y}
            x2={previewEnd.x}
            y2={previewEnd.y}
            stroke="var(--matrix-gold, #C9B47D)"
            strokeWidth={1.5}
            strokeDasharray="5 5"
            strokeLinecap="round"
            opacity={0.65}
            pointerEvents="none"
          />
        )}

      {/* Current pen position */}

      {mode === "draw" &&
        previewStart && (
          <circle
            cx={previewStart.x}
            cy={previewStart.y}
            r={5}
            fill="var(--matrix-gold, #C9B47D)"
            pointerEvents="none"
          />
        )}

      {/* Hovered vertex */}

      {mode === "draw" &&
        previewEnd && (
          <circle
            cx={previewEnd.x}
            cy={previewEnd.y}
            r={4}
            fill="none"
            stroke="var(--matrix-gold, #C9B47D)"
            strokeWidth={1}
            opacity={0.7}
            pointerEvents="none"
          />
        )}

      {/* Drawing interaction area */}

      <circle
        cx={MATRIX_CENTER}
        cy={MATRIX_CENTER}
        r={MATRIX_RADIUS}
        fill="transparent"
        pointerEvents="all"
        style={{
          touchAction: "none",
          cursor:
            mode === "erase"
              ? "cell"
              : mode === "lift"
                ? "default"
                : "crosshair",
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerLeave}
        onLostPointerCapture={stopErasing}
        onPointerCancel={() => {
          stopErasing();
          liftPen();
        }}
        onContextMenu={event => {
          event.preventDefault();
          liftPen();
        }}
      />
      {selected.length>0&&<g transform="translate(160 424)">{[2,3,6].map((n,i)=><g key={n} transform={`translate(${i*42} 0)`} role="button" tabIndex={0} aria-label={`${n}-fold radial array`} onPointerDown={e=>e.stopPropagation()} onClick={()=>replicate(n)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' ')replicate(n);}} style={{cursor:'pointer'}}><rect width="38" height="25" rx="4" fill="var(--matrix-background)" stroke="var(--matrix-gold)"/><text x="19" y="17" textAnchor="middle" fontSize="12" fill="var(--matrix-gold)">{n}×</text></g>)}</g>}
    </g>
  );
}