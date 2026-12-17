// Copia dei dati in un repository GitHub privato, con unione record per record.
import * as db from './db.js';import {merge} from './model.js';
const cfg=()=>{try{return JSON.parse(localStorage.getItem('gh')||'null')}catch{return null}};
export const conf=cfg,setConf=c=>(ups=Promise.resolve(new Set()),c)?localStorage.setItem('gh',JSON.stringify(c)):localStorage.removeItem('gh');
const api=(p,o={},raw)=>{const c=cfg();return fetch(`https://api.github.com/repos/${c.repo}${p}`,{cache:'no-store',...o,headers:{Authorization:`Bearer ${c.key}`,Accept:raw?'application/vnd.github.raw+json':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'}})};
const b64=async bl=>{const u=new Uint8Array(await bl.arrayBuffer());let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)};
export const ERR={401:'La chiave non è valida o è scaduta',403:'La chiave non ha il permesso Contents in lettura e scrittura',404:'La chiave non vede shoton-data. Controlla di averlo creato e selezionato'};
const bad=r=>Error(ERR[r.status]||`GitHub ha risposto ${r.status}`);
// La chiave dice da sola di chi è: lo spazio dei dati è sempre NOME/shoton-data
export async function login(key){const r=await fetch('https://api.github.com/user',{cache:'no-store',headers:{Authorization:`Bearer ${key}`,Accept:'application/vnd.github+json'}});if(!r.ok)throw bad(r);const u=(await r.json()).login;setConf({repo:u+'/shoton-data',key,user:u});return u}
export async function check(){const r=await api('');if(!r.ok)throw bad(r);const j=await r.json();if(!j.private)throw Error('Questo repository è pubblico. Per i tuoi dati usane uno privato');return j}
// Elenco unico in memoria delle immagini già presenti sul repository
let ups;const sent=()=>ups??=db.get('kv','up').then(x=>new Set(x||[]));const mark=async id=>{const u=await sent();u.add(id);await db.put('kv','up',[...u])};
async function images(data){const have=new Set(await db.keys('img')),up=await sent();
  for(const s of Object.values(data.shots)){if(s.del)continue;for(const id of[s.ph,s.sc])if(id&&have.has(id)&&!up.has(id)){const r=await api(`/contents/foto/${id}.jpg`,{method:'PUT',body:JSON.stringify({message:`foto ${id}`,content:await b64(await db.get('img',id))})});if(!r.ok&&!((r.status===422||r.status===409)&&(await api(`/contents/foto/${id}.jpg`)).ok))throw bad(r);await mark(id)}}}
export async function image(id){if(!cfg()||!navigator.onLine)return null;const r=await api(`/contents/foto/${id}.jpg`,{},1);if(!r.ok)return null;const b=new Blob([await r.arrayBuffer()],{type:'image/jpeg'});await db.put('img',id,b);await mark(id);return b}
// getLocal restituisce i dati attuali, apply riceve quelli uniti
export async function run(getLocal,apply){
  for(let k=0;k<3;k++){let sha,remote=null,r=await api('/contents/dati.json');
    if(r.ok){const j=await r.json();sha=j.sha;const q=await api('/contents/dati.json',{},1);if(!q.ok)throw bad(q);remote=await q.json()}else if(r.status!==404)throw bad(r);else await check();
    await images(getLocal());
    const m=remote?merge(getLocal(),remote):getLocal(),txt=JSON.stringify(m);if(remote)await apply(m);
    if(remote&&JSON.stringify(merge(remote,m))===JSON.stringify(remote))return;
    const w=await api('/contents/dati.json',{method:'PUT',body:JSON.stringify({message:'dati',content:await b64(new Blob([txt])),...(sha?{sha}:{})})});
    if(w.ok)return;if(w.status!==409&&w.status!==422)throw bad(w)}
  throw Error('Un altro dispositivo sta salvando, riprova')}
