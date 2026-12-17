// Dati: rullini, scatti, fotocamere, pellicole. Ogni record ha id e up (ultima modifica), del se cancellato.
const cam=(id,n,x={})=>({id,n,fmt:'35',lens:'',tmax:1000,tslow:1,amin:1.8,amax:22,auto:false,up:1,...x});
export const CAMS=[
 cam('f4','Nikon F4',{lens:'50 mm',tmax:8000,tslow:30}),cam('st801','Fujica ST801',{lens:'55 mm',tmax:2000}),
 cam('fx3','Yashica FX-3 Super 2000',{lens:'50 mm',tmax:2000}),cam('edixa','Edixa Reflex',{lens:'50 mm'}),
 cam('sl66','Rolleiflex SL66',{fmt:'66',lens:'80 mm',amin:2.8}),cam('planar','Rolleiflex Planar 3.5',{fmt:'66',lens:'75 mm',tmax:500,amin:3.5}),
 cam('t4','Yashica T4',{lens:'35 mm',auto:true}),cam('mju','Olympus mju-i',{lens:'35 mm',auto:true}),
 cam('lite','Nikon Lite Touch Zoom 130 ED',{lens:'38-130 mm',auto:true}),cam('espio','Pentax Espio 105 SW',{lens:'28-105 mm',auto:true})];
const film=(id,m,n,iso,bw,p,g)=>({id,m,n,iso,bw,p,g,up:1});
// p = [fondo, campo, inchiostro, testo sul campo], g = taglio della confezione
export const PALS=[['#f4b01c','#c93a1e','#33170d','#fffdf4'],['#f2c7a5','#8c2f4b','#34101f','#fffdf4'],['#ef7d51','#6b2149','#2a0d1c','#fffdf4'],['#7cc7b2','#14566b','#0c2d33','#fffdf4'],['#d4d6d2','#30343a','#171717','#fffdf4'],['#f0efe9','#a8231c','#1b1a1a','#fffdf4'],['#a9c5dd','#274a86','#101f3d','#fffdf4'],['#e8d24a','#1f6a4d','#12301f','#fffdf4'],['#c9b7dc','#50308a','#22123f','#fffdf4'],['#b9bdb4','#1c1c1c','#141414','#f7d64a']];
export const FILMS=[
 film('gold200','Kodak','Gold 200',200,0,0,0),film('ultramax','Kodak','Ultramax 400',400,0,2,1),film('colorplus','Kodak','ColorPlus 200',200,0,7,2),
 film('fuji200','Fujifilm','200',200,0,3,3),film('kentmere400','Kentmere','Pan 400',400,1,4,0),film('superpan','Rollei','Superpan 200',200,1,9,4),
 film('lucky400','Lucky','Pan SHD 400',400,1,5,3),film('solaris100','Ferrania','Solaris 100',100,0,6,1),
 film('portra400','Kodak','Portra 400',400,0,1,3),film('portra160','Kodak','Portra 160',160,0,8,1),film('ektar100','Kodak','Ektar 100',100,0,2,4),
 film('trix','Kodak','Tri-X 400',400,1,9,2),film('hp5','Ilford','HP5 Plus',400,1,5,1),film('fp4','Ilford','FP4 Plus',125,1,4,2),film('p30','Ferrania','P30',80,1,5,4)];
export const FMT={'35':{n:'35 mm',ar:3/2,poses:[36,24,12]},'66':{n:'6×6',ar:1,poses:[12,24]},'645':{n:'6×4,5',ar:4/3,poses:[15,16]},'67':{n:'6×7',ar:7/6,poses:[10]}};
export const STATI=['In macchina','Da sviluppare','In laboratorio','Sviluppato'];
// Focali da proporre per le compatte con zoom, ricavate da un'ottica scritta come "28-105 mm"
export const zoom=c=>{const m=/(\d+)\s*[-–]\s*(\d+)/.exec(c?.lens||'');if(!m)return[];const a=+m[1],b=+m[2],mid=[28,35,50,70,105,135,200].filter(x=>x>a*1.1&&x<b*.9);while(mid.length>3)mid.splice(1,1);return[a,...mid,b]};
export const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
export const blank=()=>({v:1,prefs:{},rolls:{},shots:{},cams:Object.fromEntries(CAMS.map(c=>[c.id,{...c}])),films:Object.fromEntries(FILMS.map(f=>[f.id,{...f}]))});
export function merge(a,b){const o={v:1};for(const k of['prefs','rolls','shots','cams','films']){o[k]={...(a[k]||{})};for(const id in b[k]||{}){const x=o[k][id],y=b[k][id];if(!x||(y.up||0)>(x.up||0))o[k][id]=y}}return o}
export const live=o=>Object.values(o).filter(x=>!x.del);
export const shotsOf=(d,r)=>live(d.shots).filter(s=>s.roll===r).sort((a,b)=>a.n-b.n||a.ts-b.ts);
export const nextN=(d,roll)=>Math.max(roll.next||1,...shotsOf(d,roll.id).map(s=>s.n+1));
export const filmName=f=>f?`${f.m} ${f.n}`.trim():'Pellicola';
export const dd=ts=>new Date(ts).toLocaleDateString('it-IT',{day:'2-digit',month:'2-digit',year:'numeric'});
export const hm=ts=>new Date(ts).toLocaleTimeString('it-IT',{hour:'2-digit',minute:'2-digit'});
export const localInput=ts=>{const d=new Date(ts);return new Date(ts-d.getTimezoneOffset()*6e4).toISOString().slice(0,16)};
export const caption=(s,f,lab)=>[s.place?`${s.place}, ${dd(s.ts)}`:dd(s.ts),'',`Shot on ${filmName(f)}`,lab?`Dev & scan ${lab}`:''].join('\n').trim();
export function csv(d){const q=x=>`"${String(x??'').replace(/"/g,'""')}"`,R=[['Data','Ora','Rullino','Fotogramma','Fotocamera','Ottica','Pellicola','ISO','Flash','Tempo','Diaframma','EV','Luogo','Latitudine','Longitudine','Nota']];
 for(const s of live(d.shots).sort((a,b)=>a.ts-b.ts)){const r=d.rolls[s.roll]||{};R.push([dd(s.ts),hm(s.ts),r.num,s.n,d.cams[r.cam]?.n,s.lens,filmName(d.films[r.film]),r.iso,s.fl==='si'?'Sì':s.fl==='no'?'No':'',s.t,s.a&&'f/'+s.a,s.ev!=null?String(s.ev).replace('.',','):'',s.place,s.lat,s.lng,s.note])}
 return '﻿'+R.map(x=>x.map(q).join(';')).join('\r\n')}
