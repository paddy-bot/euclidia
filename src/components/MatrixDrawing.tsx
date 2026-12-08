import { createPortal } from "react-dom";
import { useRef, useState, useEffect, useMemo } from "react";

import type { PointerEvent } from "react";
import { movePolarShape, pastePolarShape } from "../engine/polarMove";

import {
  MATRIX_CENTER,
  MATRIX_RADIUS,
  generateMatrixPoints,
  getGridSpacing,
  getRingLayout,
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
  runeGroups?: readonly (readonly number[])[];
  suggestedStrokes?: Stroke[];
  symmetryMidpoint?: RunePoint | null;
  arrayControls?: HTMLDivElement | null;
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

type CopiedShape = { strokes: Stroke[]; anchorId: string };
let copiedShape: CopiedShape | null = null;

/* Drawing component */

const unsetStrokeColors: Record<number, string> = {};

export default function MatrixDrawing({
  diameter,
  strokes,
  mode,
  start,
  onStartChange,
  onChange,
  onStart,
  strokeColors = unsetStrokeColors,
  runeGroups = [],
  suggestedStrokes,
  symmetryMidpoint,
  arrayControls,
}: Props) {
  const [hover, setHover] =
    useState<RunePoint | null>(null);

  const [selected, setSelected] = useState<number[]>([]);
  const [anchorId, setAnchorId] = useState<string>();
  const [pasting, setPasting] = useState<CopiedShape | null>(null);
  const canPlace = mode !== "lift";
  useEffect(() => {
    setSelected([]);
    setAnchorId(undefined);
    setPasting(null);
  }, [strokes]);
  useEffect(() => {
    function handleKeys(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setSelected([]);
        setAnchorId(undefined);
        setPasting(null);
        return;
      }
      if (event.target instanceof Element &&
        (event.target.closest("input, textarea, select, [contenteditable], dialog") ||
         event.target instanceof HTMLElement && event.target.isContentEditable)) return;
      if (event.key === "Delete" && selected.length && !event.repeat) {
        event.preventDefault();
        onStart();
        onChange(strokes.filter((_, index) => !selected.includes(index)));
        onStartChange(null);
        setSelected([]);
        setAnchorId(undefined);
        return;
      }
      if (!(event.ctrlKey || event.metaKey) || event.altKey || event.repeat || !canPlace) return;

      const key = event.key.toLowerCase();
      if (key === "c" && anchorId && selected.length) {
        event.preventDefault();
        copiedShape = { anchorId, strokes: selected.map(index => strokes[index]) };
      }
      if (key === "v" && copiedShape) {
        event.preventDefault();
        const grid = generateMatrixPoints(diameter);
        const anchor = grid.find(vertex => vertex.id === copiedShape?.anchorId);
        const destination = hover && grid.find(vertex => samePoint(vertex, hover));
        const next = anchor && destination
          ? pastePolarShape(strokes, copiedShape.strokes, grid, anchor, destination)
          : null;
        setSelected([]);
        setAnchorId(undefined);
        onStartChange(null);
        if (next) {
          onStart();
          onChange(next);
          setPasting(null);
        } else {
          setPasting(copiedShape);
        }
      }
    }
    window.addEventListener("keydown", handleKeys);
    return () => window.removeEventListener("keydown", handleKeys);
  }, [anchorId, canPlace, diameter, hover, onChange, onStart, onStartChange, selected, strokes]);
  function replicate(count: number) {
    const next = [...strokes];
    const equal = (a: RunePoint, b: RunePoint) => Math.hypot(a.x - b.x, a.y - b.y) < 1e-7;
    const sectors = getRingLayout(diameter).n;
    for (let copy = 1; copy < count; copy++) {
      // Snap the rotation as a whole so vertices at the same angular offset stay aligned.
      const offset = copy > count / 2 ? copy - count : copy;
      // Place the second quarter-turn copy opposite the first on the 18-sector grid.
      const steps = count === 4
        ? Math.floor(copy % 2 * sectors / 4) + Math.floor(copy / 2) * sectors / 2
        : Math.sign(offset) * Math.round(Math.abs(offset) * sectors / count);
      const angle = steps * 2 * Math.PI / sectors;
      const cos = Math.cos(angle), sin = Math.sin(angle);
      for (const index of selected) {
        const line = strokes[index].map(point => {
          const x = point.x * cos + point.y * sin;
          const y = point.y * cos - point.x * sin;
          const nearest = points.reduce((best, candidate) =>
            Math.hypot(candidate.x - x, candidate.y - y) < Math.hypot(best.x - x, best.y - y) ? candidate : best, points[0]);
          return { x: nearest.x, y: nearest.y };
        });
        const duplicate = next.some(stroke => stroke.length === line.length &&
          (stroke.every((point, i) => equal(point, line[i])) ||
            stroke.every((point, i) => equal(point, line[line.length - 1 - i]))));
        if (!duplicate) next.push(line);
      }
    }
    onStart();
    onChange(next);
    setSelected([]);
    onStartChange(null);
  }
  const erasing = useRef(false);

  const eraseStrokes =
    useRef<Stroke[]>([]);

  const eraseCheckpoint =
    useRef(false);

  const points = useMemo(() => generateMatrixPoints(diameter), [diameter]);
  const snapPoints = useMemo(() => points.map(({ x, y }) => ({ x, y })), [points]);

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

    for (const point of snapPoints) {
      const svgPoint = toSVG(point);

      const distance = Math.hypot(
        position.x - svgPoint.x,
        position.y - svgPoint.y
      );

      if (distance < nearestDistance) {
        nearestDistance = distance;

        nearest = point;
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

  function selectShape(position: RunePoint) {
    const hit = strokes.findIndex(stroke => stroke.some((point, index) =>
      index > 0 && distanceToSegment(position, toSVG(stroke[index - 1]), toSVG(point)) < 9
    ));
    if (hit < 0) {
      setSelected([]);
      setAnchorId(undefined);
      return;
    }

    const group = new Set(runeGroups.find(indices => indices.includes(hit)) ?? [hit]);
    for (const index of group) {
      strokes.forEach((stroke, candidate) => {
        if (stroke.some(point => strokes[index].some(other => samePoint(point, other)))) group.add(candidate);
      });
    }
    const next = selected.includes(hit)
      ? selected.filter(index => !group.has(index))
      : [...new Set([...selected, ...group])];
    setSelected(next);
    const anchor = points.filter(point => point.id !== "0,0" &&
      next.some(index => strokes[index].some(vertex => samePoint(point, vertex)))
    ).sort((a, b) => {
      const distance = (point: RunePoint) => {
        const svg = toSVG(point);
        return Math.hypot(svg.x - position.x, svg.y - position.y);
      };
      return distance(a) - distance(b);
    })[0];
    setAnchorId(anchor?.id);
  }

  function placement(point: RunePoint | null) {
    const anchor = points.find(vertex => vertex.id === (pasting?.anchorId ?? anchorId));
    const destination = points.find(vertex => point && samePoint(vertex, point));
    if (!anchor || !destination) return null;
    if (pasting) return pastePolarShape(strokes, pasting.strokes, points, anchor, destination);
    return movePolarShape(strokes, selected, points, anchor, destination);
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
    event.currentTarget.focus({ preventScroll: true });

    const position =
      pointerPosition(event);

    if (!position) return;

    if (event.shiftKey) {
      setPasting(null);
      selectShape(position);
      liftPen();
      return;
    }
    if ((pasting || selected.length) && canPlace) {
      const moved = placement(nearestPoint(position));
      if (moved) {
        onStart();
        onChange(moved);
        setPasting(null);
        setSelected([]);
        setAnchorId(undefined);
        liftPen();

      }
      return;
    }
    setSelected([]);
    setAnchorId(undefined);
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

    if (mode === "erase" && !pasting && !selected.length) {
      setHover(null);

      if (erasing.current) {
        eraseAt(position);
      }

      return;
    }

    if (!canPlace) {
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

  const moved = (pasting || selected.length) && canPlace ? placement(hover) : null;
  const previewStrokes = moved ? pasting ? moved.slice(strokes.length) : selected.map(index => moved[index]) : [];
  const anchor = points.find(vertex => vertex.id === anchorId);
  const anchorPosition = anchor ? toSVG(anchor) : null;
  const symmetryZoneRadius = 8;
  const midpoint = symmetryMidpoint ? toSVG(symmetryMidpoint) : null;
  const midpointInZone = midpoint !== null &&
    Math.hypot(midpoint.x - MATRIX_CENTER, midpoint.y - MATRIX_CENTER) <= symmetryZoneRadius;

  const completedStrokes = useMemo(() => (
    <g pointerEvents="none">
      {strokes.map((stroke, index) => {
        const recognized = strokeColors[index] !== undefined;
        const color = strokeColors[index] ?? "var(--matrix-gold, #C9B47D)";
        return <polyline
          key={index}
          points={stroke.map(({ x, y }) => `${MATRIX_CENTER + x * spacing},${MATRIX_CENTER - y * spacing}`).join(" ")}
          fill="none"
          stroke={selected.includes(index) ? "#fff1b0" : color}
          strokeWidth="var(--drawing-weight, 2.5)"
          strokeLinecap="round"
          strokeLinejoin="round"
          data-recognized={recognized}
          style={{ color, transition: "stroke 180ms ease" }}
        />;
      })}
    </g>
  ), [strokes, strokeColors, selected, spacing]);

  /* Render geometry */

  return (
    <g className="matrix-drawing">

      {/* Completed strokes */}

      {completedStrokes}

      {selected.length > 0 && anchorPosition && canPlace && (
        <circle cx={anchorPosition.x} cy={anchorPosition.y} r={5} fill="var(--matrix-accent)" pointerEvents="none" />
      )}
      {(moved || suggestedStrokes) && <g pointerEvents="none" fill="none" stroke="var(--matrix-accent)"
        strokeWidth="var(--drawing-weight, 2.5)" strokeDasharray="4 3" opacity={0.8}>
        {(moved ? previewStrokes : suggestedStrokes ?? []).map((stroke, index) => <polyline key={index} points={stroke.map(point => {
          const { x, y } = toSVG(point);
          return `${x},${y}`;
        }).join(" ")} />)}
      </g>}

      {symmetryMidpoint !== undefined && <g className="symmetry-guide" pointerEvents="none" role="img"
        data-zone={midpoint ? midpointInZone ? "inside" : "outside" : undefined}
        aria-label={midpoint
          ? `Symmetry guide. The modifier midpoint is ${midpointInZone ? "inside" : "outside"} the target ring.`
          : "Symmetry guide. No modifier midpoint yet."}>
        <title>Center the midpoint in the ring for full balance. Full symmetry also requires the modifier arrangement to match under reflection or rotation.</title>
        <circle cx={MATRIX_CENTER} cy={MATRIX_CENTER} r={symmetryZoneRadius} fill="none"
          stroke="currentColor" strokeDasharray="3 2" strokeWidth={1.4} />
        {midpoint && <circle cx={midpoint.x} cy={midpoint.y}
          r={3.8} fill="currentColor" stroke="var(--matrix-background)" strokeWidth={1.5} />}
      </g>}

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
        tabIndex={-1}
        style={{
          touchAction: "none",
          cursor:
            canPlace && (selected.length || pasting) ? "move"
              : mode === "erase" ? "cell"
                : mode === "lift" ? "default" : "crosshair",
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
      {selected.length > 0 && arrayControls && createPortal(
        [2, 3, 4, 5, 6, 9].map(count => <button key={count} type="button" aria-label={`${count}-fold radial array`}
          onClick={() => replicate(count)}>{count}&times;</button>),
        arrayControls
      )}
    </g>
  );
}
export function HistoryArrow({ redo = false }: { redo?: boolean }) {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M8 5 4 9l4 4M4 9h10a5 5 0 0 1 0 10h-4" transform={redo ? "translate(24 0) scale(-1 1)" : undefined} />
  </svg>;
}
