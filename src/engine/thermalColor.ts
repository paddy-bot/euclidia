export function thermalColor(energy:number){
 const stops:[number,string][]=[[-12,'#273dbd'],[-8,'#405cff'],[-4,'#4299ff'],[-1,'#a8e5ff'],[0,'#888888'],[1,'#ff6847'],[3,'#ff9d32'],[5,'#ff6847'],[8,'#ff3924'],[12,'#ff3924']];
 const x=Math.max(-12,Math.min(12,energy)),i=stops.findIndex(s=>s[0]>=x),a=stops[Math.max(0,i-1)],b=stops[i],f=a[0]===b[0]?0:(x-a[0])/(b[0]-a[0]);
 return '#'+[1,3,5].map(j=>Math.round(parseInt(a[1].slice(j,j+2),16)*(1-f)+parseInt(b[1].slice(j,j+2),16)*f).toString(16).padStart(2,'0')).join('');
}
