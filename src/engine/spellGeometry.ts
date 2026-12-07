import type { ElementEffect } from "./interpretation";
import type { SpellEdge } from "./spellPatterns";

export function pooledManifestationArea(
  effects: readonly (ElementEffect & { spread: number })[],
  links: readonly SpellEdge[],
) {
  const first = effects[0];
  if (effects.length < 2 || !first.element || effects.some(effect =>
    effect.warnings.length || effect.element !== first.element || effect.nature !== first.nature ||
    Math.sign(effect.energy) !== Math.sign(first.energy) || effect.projection !== first.projection
  )) return undefined;

  const stages = new Set(links.map(link => Math.max(1, link.stage ?? 1)));
  if (stages.size !== 1) return undefined;

  // Each net Disperse contributes five feet. Preserve the largest individual footprint.
  const spread = effects.reduce((total, effect) => total + Math.max(0, effect.spread), 0);
  return Math.max(spread ** 2, ...effects.map(effect => effect.area));
}

export function spellGeometry(disperse:number,condense:number,angle:number,feet=5,rectified=false,areaFactor?:number){
 const net=disperse-condense;
 const radius=areaFactor===undefined?(net>=0?5*(1+net):5*2**net):5*Math.sqrt(areaFactor),area=Math.PI*radius**2;
 void feet;
 const omega=2*Math.PI*(1-Math.cos(angle*Math.PI/360));
 // Point effects and lines have no defined physical thickness yet.
 const volume=angle<=30?null:omega*radius**3/3;
 const fraction=omega/(4*Math.PI);
 const side=Math.cbrt(4*Math.PI*radius**3/3);
 // Directional square pyramid below 180°, cube slice at and above 180°.
 const rect= !rectified||volume===null?null:angle<180?{kind:'Square pyramid',width:Math.sqrt(3*volume/radius),depth:radius,height:Math.sqrt(3*volume/radius),factor:1/3}:{kind:angle===360?'Cube':angle===180?'Half-cube':'Rectangular prism',width:side,depth:side*fraction,height:side,factor:1};
 return {area,radius,omega,volume,rect,cubeSide:rectified&&angle===360&&volume!==null?Math.cbrt(volume):null};
}
