// Esposizione. Diaframmi e tempi sono esponenti: f = sqrt(2)^i, tempo = 1/2^j secondi. EV = i + j.
export const AP=[[0,'1'],[1,'1.4'],[2,'2'],[3,'2.8'],[4,'4'],[5,'5.6'],[6,'8'],[7,'11'],[8,'16'],[9,'22'],[10,'32'],[11,'45']].map(([x,n])=>({e:x,n}));
export const TV=[[-5,'30"'],[-4,'15"'],[-3,'8"'],[-2,'4"'],[-1,'2"'],[0,'1"'],[1,'1/2'],[2,'1/4'],[3,'1/8'],[4,'1/15'],[5,'1/30'],[6,'1/60'],[7,'1/125'],[8,'1/250'],[9,'1/500'],[10,'1/1000'],[11,'1/2000'],[12,'1/4000'],[13,'1/8000']].map(([x,n])=>({e:x,n}));
const fl=n=>AP.find(a=>a.n===n)?.e??2*Math.log2(parseFloat(n)),tl=n=>TV.find(a=>a.n===n)?.e;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const apRange=c=>{const m=c?.amin||1.4,e=2*Math.log2(m),top=Math.round(2*Math.log2(c?.amax||22)),std=AP.find(a=>a.n===String(m));
  return std?AP.filter(a=>a.e>=std.e&&a.e<=top):[{e,n:String(m)},...AP.filter(a=>a.e>e&&a.e<=top)]};
export const tvRange=c=>TV.filter(t=>t.e<=Math.round(Math.log2(c?.tmax||1000))&&t.e>=-Math.round(Math.log2(c?.tslow||1)));
// Tutte le coppie tempo e diaframma equivalenti per la luce misurata, dalla più aperta alla più chiusa.
// off: stop che mancano (negativo) o avanzano (positivo) quando la fotocamera non ci arriva.
export function pairs(ev100,iso,cam){
  const A=apRange(cam),T=tvRange(cam),ev=ev100+Math.log2(iso/100),out=[];
  for(const a of A){const t=T.find(x=>Math.abs(x.e-(ev-a.e))<=.5);if(t&&out.length===1&&out[0].t===t.n)continue;if(t)out.push({t:t.n,a:a.n})}
  if(out.length)return{list:out,off:0};
  const dark=ev<A[0].e+T[0].e,a=dark?A[0]:A.at(-1),t=dark?T[0]:T.at(-1);
  return{list:[{t:t.n,a:a.n}],off:Math.round((ev-a.e-t.e)*10)/10}}
// Sceglie la coppia tenendo fermo il valore bloccato (k = 'a' o 't')
export function choose(list,k,v){const val=k==='a'?fl:tl,x=val(v);let b=list[0];for(const p of list)if(Math.abs(val(p[k])-x)<Math.abs(val(b[k])-x))b=p;return b}
export const slow=t=>tl(t)<5;
// positivo = sovraesposto rispetto alla luce misurata
export function delta(t,a,ev100,iso){return Math.round((ev100+Math.log2(iso/100)-fl(a)-tl(t))*10)/10}
export const step=(list,n,d)=>{const i=list.findIndex(x=>x.n===n);return list[clamp((i<0?Math.floor(list.length/2):i)+d,0,list.length-1)].n};
