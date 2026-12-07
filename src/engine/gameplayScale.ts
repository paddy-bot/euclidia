export function roundDistance(d:number):number {
 const q=d<100?5:d<500?25:d<1000?50:d<5280?100:d<52800?1320:d<528000?5280:d<5280000?52800:528000;
 return Math.max(q,Math.round(d/q)*q);
}
export function formatDistance(d:number,miles=d>=5280):string {
 return `${Number((d/(miles?5280:1)).toFixed(2)).toLocaleString('en-US')} ${miles?'mi':'ft'}`;
}
export function gridStep(span:number,miles:boolean):number {
 const base=miles?5280:5;
 const target=span/10/base;
 if(target<=1)return base;
 const power=10**Math.floor(Math.log10(target));
 return ([1,2,5,10].find(n=>n*power>=target)??10)*power*base;
}
