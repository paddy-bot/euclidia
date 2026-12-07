import { useState } from "react";

function hsv(hex: string) {
  const [r,g,b] = [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
  const v=Math.max(r,g,b), d=v-Math.min(r,g,b);
  const h=!d?0:v===r?60*((g-b)/d+6)%360:v===g?60*((b-r)/d+2):60*((r-g)/d+4);
  return {h,s:v?d/v:0,v};
}
function hex(h:number,s:number,v:number) {
  const f=(n:number)=>{const k=(n+h/60)%6;return Math.round(255*(v-v*s*Math.max(0,Math.min(k,4-k,1)))).toString(16).padStart(2,"0");};
  return `#${f(5)}${f(3)}${f(1)}`.toUpperCase();
}
export default function InlineColorPicker({value,onChange,onAuto}:{value:string;onChange:(v:string)=>void;onAuto:()=>void}) {
  const [draft,setDraft]=useState<string|null>(null);
  const [lastHue,setLastHue]=useState(0);
  const c=hsv(value), h=c.s&&c.v?c.h:lastHue;
  const update=(hh:number,s:number,v:number)=>{setLastHue(hh);setDraft(null);onChange(hex(hh,s,v));};
  const valid=(s:string)=>/^#?[0-9a-f]{6}$/i.test(s);
  return <div className="inline-color-picker">
    <div className="color-plane" style={{backgroundColor:`hsl(${h},100%,50%)`}} aria-label="Saturation and brightness" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);const r=e.currentTarget.getBoundingClientRect();update(h,Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),1-Math.max(0,Math.min(1,(e.clientY-r.top)/r.height)));}} onPointerMove={e=>{if(!e.currentTarget.hasPointerCapture(e.pointerId))return;const r=e.currentTarget.getBoundingClientRect();update(h,Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),1-Math.max(0,Math.min(1,(e.clientY-r.top)/r.height)));}}>
      <span className="color-cursor" style={{left:`${c.s*100}%`,top:`${(1-c.v)*100}%`,background:value}}/>
    </div>
    <input className="color-hue" aria-label="Hue" type="range" min="0" max="359" value={Math.round(h)%360} onChange={e=>update(Number(e.target.value),c.s||1,c.v||1)}/>
    <div className="color-hex-row"><span className="color-sample" style={{background:value}}/><input id="rune-glow-color" aria-label="Hex color" type="text" spellCheck={false} value={draft??value.toUpperCase()} aria-invalid={draft!==null&&!valid(draft)} onChange={e=>{const s=e.target.value;setDraft(s);if(valid(s))onChange((s.startsWith('#')?s:'#'+s).toUpperCase());}} onBlur={()=>setDraft(null)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();setDraft(null);}}}/><button type="button" onClick={()=>{setDraft(null);onAuto();}}>Auto</button></div>
  </div>;
}
