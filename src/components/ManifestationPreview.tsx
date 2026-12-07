import {elementalOutput} from "../engine/elementalLaws";
import type { evaluate } from '../engine/evaluation';
export default function ManifestationPreview({value:v}:{value:ReturnType<typeof evaluate>}){
 if(v.warnings.length)return <p>{v.warnings.join(' ')}</p>;
 const a=v.aperture, touch=v.range===0&&v.element!=="ward", area=25*Math.PI*v.area;
 const r=5*Math.sqrt(v.area);
 const length=area/5;
 const extent=a===30?length:r;
 const k=Math.min(10,120/Math.max(5,extent),220/Math.max(10,v.range+extent));
 const x=135-v.range*k/2,y=135,ox=x+v.range*k,R=r*k,t=a*Math.PI/360;
 return <>{(!touch || a > 0) && <svg viewBox="0 0 390 270" width="100%" aria-label="Overhead manifestation preview">
 {Array.from({length:Math.min(100,Math.ceil(390/(5*k)))},(_,i)=><path key={'x'+i} d={`M${i*5*k} 0V270`} stroke="var(--matrix-gold)" opacity=".12"/>)}
 {Array.from({length:Math.min(100,Math.ceil(270/(5*k)))},(_,i)=><path key={'y'+i} d={`M0 ${i*5*k}H390`} stroke="var(--matrix-gold)" opacity=".12"/>)}
 <path d={`M${x} ${y}H${ox}`} stroke="var(--matrix-gold)" strokeDasharray={v.element==="force"?undefined:"4 4"}/>
 <g transform={`translate(${ox} ${y})`} fill={v.color} fillOpacity={v.energy===0?0:.25} stroke={v.color}>
 {a===360?<circle r={R}/>:a===0?<circle r="5"/>:a===30?<rect x="0" y={-2.5*k} width={length*k} height={5*k}/>:<path d={`M0 0L${R*Math.cos(t)} ${-R*Math.sin(t)} A${R} ${R} 0 ${a>180?1:0} 1 ${R*Math.cos(t)} ${R*Math.sin(t)}Z`}/>}
 <circle r="2" fill={v.color}/></g><circle cx={x} cy={y} r="5" fill="var(--matrix-background)" stroke="var(--matrix-gold)"/>{!touch && <text x={x} y={y+17} fill="var(--text-secondary)" fontSize="10" textAnchor="middle">Caster</text>}
 <text x="8" y="260" fill="var(--text-secondary)" fontSize="10">Grid: 5 ft · provisional dimensions</text></svg>}
 {v.nature==='Neutral Light'&&<p>No change to ambient illumination.</p>}<p>{v.nature} · {a===0?'Localized':a===30?'Linear':a===360?'Omnidirectional':`${a}° sector`}</p><p>{elementalOutput(v)}</p><p>Energy: {v.energy.toFixed(2)} · Area factor: {v.area.toFixed(2)}</p><p>Intensity: {v.intensity.toFixed(2)} · Potency: 100%</p><p>{touch ? "Range: Touch" : `${v.element==="force"?"Movement":"Displacement"}: ${v.range?v.range+" ft":v.element==="ward"&&a===0?"Self":"0 ft"}`} · Duration: {v.duration}</p></>;
}
