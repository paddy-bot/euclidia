import { useEffect, useRef } from 'react';
import { MATRIX_CENTER, getGridSpacing } from '../engine/geometry';
import type { Stroke } from '../engine/runes';

export default function CastRelease({strokes, diameter, colors, energy, onDone}: {strokes: Stroke[]; diameter:number; colors:Record<number,string>; energy:number; onDone:()=>void}) {
 const group=useRef<SVGGElement>(null);
 const done=useRef(onDone); done.current=onDone;
 useEffect(()=>{
  const g=group.current!; const ns='http://www.w3.org/2000/svg';
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){const timer=window.setTimeout(()=>done.current(),50);return ()=>clearTimeout(timer);}
  const spacing=getGridSpacing(diameter);
  const lines=strokes.flatMap((stroke,i)=>stroke.slice(1).map((p,j)=>({a:stroke[j],b:p,color:colors[i]??'var(--matrix-gold, #C9B47D)'})));
  const total=lines.reduce((s,l)=>s+Math.hypot(l.b.x-l.a.x,l.b.y-l.a.y)*spacing,0);
  const step=Math.max(3,total/450); const pieces: {el:SVGLineElement;x:number;y:number;color:string; emitted:boolean}[]=[];
  for(const l of lines){const n=Math.max(1,Math.ceil(Math.hypot(l.b.x-l.a.x,l.b.y-l.a.y)*spacing/step));for(let i=0;i<n;i++){
   const x=MATRIX_CENTER+(l.a.x+(l.b.x-l.a.x)*i/n)*spacing,y=MATRIX_CENTER-(l.a.y+(l.b.y-l.a.y)*i/n)*spacing;
   const X=MATRIX_CENTER+(l.a.x+(l.b.x-l.a.x)*(i+1)/n)*spacing,Y=MATRIX_CENTER-(l.a.y+(l.b.y-l.a.y)*(i+1)/n)*spacing;
   const el=document.createElementNS(ns,'line'); for(const [k,v] of Object.entries({x1:x,y1:y,x2:X,y2:Y,stroke:l.color,'stroke-width':2.5,'stroke-linecap':'round'}))el.setAttribute(k,String(v));g.append(el);pieces.push({el,x:(x+X)/2,y:(y+Y)/2,color:l.color,emitted:false});
  }}
  const min=Math.min(...pieces.map(p=>p.y)),max=Math.max(...pieces.map(p=>p.y));
  const particles:{el:SVGCircleElement;x:number;y:number;birth:number;life:number;vx:number;vy:number}[]=[];
  const strength=Math.sqrt(Math.abs(energy));const budget=Math.min(180,Math.round(24+strength*25));
  let frame=0;const start=performance.now();
  function tick(now:number){const t=now-start;
   for(const p of pieces){const age=t-140-(max-p.y)/Math.max(1,max-min)*850;const u=Math.max(0,Math.min(1,age/560));const lift=60*u+24*Math.sin(u*Math.PI/2);const dx=(p.x-220)*u*.12+8*Math.sin(u*2);p.el.setAttribute('transform',`translate(${dx} ${-lift}) rotate(${u*14} ${p.x} ${p.y})`);p.el.setAttribute('opacity',String(1-Math.pow(u,1.6)));p.el.setAttribute('stroke-width',String(2.5+Math.sin(u*Math.PI)*Math.min(2,strength)));
    if(age>150&&!p.emitted){p.emitted=true;if(particles.length<budget&&Math.random()<Math.min(1,budget/Math.max(1,pieces.length))){const el=document.createElementNS(ns,'circle');el.setAttribute('r',String(.8+Math.random()*1.5));el.setAttribute('fill',p.color);g.append(el);particles.push({el,x:p.x+dx,y:p.y-lift,birth:t,life:650+Math.random()*450,vx:(Math.random()-.5)*55,vy:45+Math.random()*75});}}
   }
   for(const p of particles){const u=Math.max(0,Math.min(1,(t-p.birth)/p.life));p.el.setAttribute('cx',String(p.x+p.vx*u));p.el.setAttribute('cy',String(p.y-p.vy*u));p.el.setAttribute('opacity',String((1-u)*Math.min(1,.65+strength*.15)));}
   if(t<2500)frame=requestAnimationFrame(tick);else done.current();
  }frame=requestAnimationFrame(tick);return ()=>{cancelAnimationFrame(frame);g.replaceChildren();};
 },[strokes,diameter,colors,energy]);
 return <g ref={group} pointerEvents="none" aria-hidden="true"/>;
}
