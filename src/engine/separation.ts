import type { Stroke, RunePoint as P } from './runes';
function pointDistance(p:P,a:P,b:P){const x=b.x-a.x,y=b.y-a.y;const t=Math.max(0,Math.min(1,((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y||1)));return Math.hypot(p.x-a.x-t*x,p.y-a.y-t*y);}
export function distance(a:P,b:P,c:P,d:P){const cross=(p:P,q:P,r:P)=>(q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x);if(cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0)return 0;return Math.min(pointDistance(a,c,d),pointDistance(b,c,d),pointDistance(c,a,b),pointDistance(d,a,b));}
export function segments(strokes:Stroke[],indices:number[]){return indices.flatMap(i=>strokes[i].slice(1).map((b,j)=>[strokes[i][j],b] as [P,P]));}
