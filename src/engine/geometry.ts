
export interface MatrixPoint {
  id: string;
  x: number;
  y: number;
}

export interface TemporalPoint {
  index: number;
  angle: number;
  x: number;
  y: number;
}

export const MATRIX_CENTER = 220;
export const MATRIX_RADIUS = 178;
export const TEMPORAL_RADIUS = 194;
export const SPELL_TEMPORAL_RADIUS = 186;
export const OUTER_RADIUS = 207;

export function getRingLayout(_diameter: number) {
  const c = {e:1,m:3,n:18};
  // Uniform radial pitch, with 25% extra clearance across the dividing circle.
  const extra = 0.25;
  const pitch = MATRIX_RADIUS / (c.e + c.m + extra + 0.5);
  const boundary = (c.e + (1 + extra)/2)*pitch;
  return { ...c, boundary,
    elementRadii: Array.from({length:c.e}, (_,i)=>(i+1)*pitch),
    modifierRadii: Array.from({length:c.m}, (_,i)=>(c.e+1+extra+i)*pitch) };
}

export function generateMatrixPoints(diameter: number): MatrixPoint[] {
  const points: MatrixPoint[] = [{id: "0,0", x: 0, y: 0}];
  const layout = getRingLayout(diameter);
  const spacing = getGridSpacing(diameter);
  const clean = (v:number) => Math.round(v*1e10)/1e10;
  function ring(radius:number, count:number, offset:number, prefix:string) {
    for(let i=0;i<count;i++) {
      const a=(i+offset)*2*Math.PI/count;
      points.push({id:`${prefix}:${i}`, x:clean(radius/spacing*Math.sin(a)), y:clean(radius/spacing*Math.cos(a))});
    }
  }
  layout.elementRadii.forEach((r,i)=>ring(r,6*(i+1),0,`e${i+1}`));
  layout.modifierRadii.forEach((r,i)=>ring(r,layout.n,i%2*.5,`m${i+1}`));
  return points;
}

export function getGridSpacing(_diameter: number): number {
  return MATRIX_RADIUS * 0.94 / 2;
}

export function generateTemporalPoints(): TemporalPoint[] {
  return Array.from({ length: 12 }, (_, i) => {
    const angle = (i * Math.PI) / 6;

    return {
      index: i,
      angle,
      x: MATRIX_CENTER + TEMPORAL_RADIUS * Math.sin(angle),
      y: MATRIX_CENTER - TEMPORAL_RADIUS * Math.cos(angle),
    };
  });
}
