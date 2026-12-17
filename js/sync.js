// Account e copia dei dati sul server (Supabase). Senza account l'app funziona lo stesso, solo sul telefono.
import * as db from './db.js';import {SERVER,KEY,DOM} from './config.js';
const KINDS=['prefs','rolls','shots','cams','films'];
const cfg=()=>{try{return JSON.parse(localStorage.getItem('account')||'null')}catch{return null}};
const keep=s=>s?localStorage.setItem('account',JSON.stringify(s)):localStorage.removeItem('account');
export const conf=cfg,ready=()=>!!SERVER;
const err=(m,c)=>Object.assign(Error(m),{c});
const OFF='Server non raggiungibile, controlla la connessione';
const req=async(p,o={},tok)=>{let r;try{r=await fetch(SERVER+p,{cache:'no-store',...o,headers:{apikey:KEY,...(tok?{Authorization:'Bearer '+tok}:{}),...(o.json?{'Content-Type':'application/json'}:{}),...o.headers},...(o.json?{body:JSON.stringify(o.json)}:{})})}catch{throw err(OFF,'rete')}return r};
const body=async r=>{try{return await r.json()}catch{return{}}};

/* ---------- Account ---------- */
export const clean=u=>String(u||'').trim().toLowerCase();
export const badUser=u=>/^[a-z0-9](?:[._-]?[a-z0-9]){2,23}$/.test(u)?'':'Il nome utente va da 3 a 24 caratteri, con lettere senza accenti e numeri';
export const badPass=(p,u)=>p.length<8?'La password deve avere almeno 8 caratteri':u&&p.toLowerCase().includes(u.toLowerCase())?'La password non può contenere il nome utente':new TextEncoder().encode(p).length>72?'La password è troppo lunga':'';
const open=(j,user)=>{const s={user,adm:cfg()?.uid===j.user.id&&!!cfg().adm,uid:j.user.id,at:j.access_token,rt:j.refresh_token,exp:Date.now()+j.expires_in*1e3};keep(s);return s};
const TXT={user_already_exists:'Questo nome utente è già preso',email_exists:'Questo nome utente è già preso',invalid_credentials:'Nome utente o password sbagliati',weak_password:'Password troppo debole, scegline un’altra',over_request_rate_limit:'Troppi tentativi, riprova tra qualche minuto',signup_disabled:'Le iscrizioni sono chiuse',same_password:'È già la tua password'};
const why=(r,j)=>err(TXT[j.error_code]||(r.status===429?TXT.over_request_rate_limit:r.status>=500?'Il server non risponde, riprova tra poco':`Accesso non riuscito (${r.status})`),j.error_code||r.status);
// entra restituisce la sessione senza attivarla: prima l'app controlla di chi sono i dati sul telefono
export async function entra(user,pass,nuovo){const email=user+'@'+DOM,r=await req(nuovo?'/auth/v1/signup':'/auth/v1/token?grant_type=password',{method:'POST',json:{email,password:pass,...(nuovo?{data:{nome:user}}:{})}}),j=await body(r);if(!r.ok)throw why(r,j);if(!j.access_token)throw err('Le iscrizioni non sono ancora attive');return{j,user,uid:j.user.id}}
export const attiva=x=>{up=null;return open(x.j,x.user)};
// Il gettone dura un'ora. Il blocco evita che due schede lo rinnovino insieme.
const renew=async()=>{const s=cfg();if(!s)throw err('Non sei collegato','out');if(s.out)throw err('Accesso scaduto, rientra con la password','out');if(s.exp-Date.now()>9e4)return s;
  const r=await req('/auth/v1/token?grant_type=refresh_token',{method:'POST',json:{refresh_token:s.rt}}),j=await body(r);if(r.ok)return open({...j,user:j.user||{id:s.uid}},s.user);
  if(r.status===400||r.status===401||r.status===403){keep({...s,out:1});throw err('Accesso scaduto, rientra con la password','out')}throw why(r,j)};
const sess=()=>navigator.locks?navigator.locks.request('shoton-account',renew):renew();
const api=async(p,o)=>{let s=await sess(),r=await req(p,o,s.at);if(r.status===401){const c=cfg();if(c&&c.at===s.at)keep({...c,exp:0});s=await sess();r=await req(p,o,s.at)}return r};
const ok=async r=>{if(r.ok)return r;const j=await body(r);throw err(r.status>=500?'Il server non risponde, riprova tra poco':`Copia non riuscita (${r.status}${j.code?' '+j.code:''})`,r.status)};
export async function password(p){const r=await api('/auth/v1/user',{method:'PUT',json:{password:p}});if(!r.ok)throw why(r,await body(r))}
export async function esci(){const s=cfg();keep(null);up=null;if(s&&!s.out)await req('/auth/v1/logout?scope=local',{method:'POST'},s.at).catch(()=>{})}
const svuotaFoto=async uid=>{for(;;){const L=await(await ok(await api('/storage/v1/object/list/foto',{method:'POST',json:{prefix:uid,limit:100}}))).json();if(!L.length)break;await rm(L.map(x=>x.name.replace(/\.jpg$/,'')),uid)}};
export async function elimina(){await svuotaFoto(cfg().uid);await ok(await api('/rest/v1/rpc/elimina_account',{method:'POST',json:{}}));keep(null);up=null;await scollega()}
// Dimentica cosa è già sul server: al prossimo accesso si ricontrolla tutto
export const scollega=async()=>{up=null;for(const k of['up','srv','da'])await db.del('kv',k)};

/* ---------- Foto ---------- */
const path=id=>`/storage/v1/object/foto/${cfg().uid}/${id}.jpg`;
let up;const sent=()=>up??=db.get('kv','up').then(x=>new Set(x||[]));
const mark=async(id,on=true)=>{const u=await sent();on?u.add(id):u.delete(id);await db.put('kv','up',[...u])};
const rm=async(ids,uid=cfg().uid)=>{await ok(await api('/storage/v1/object/foto',{method:'DELETE',json:{prefixes:ids.map(i=>`${uid}/${i}.jpg`)}}))};
async function images(D){const have=new Set(await db.keys('img')),u=await sent(),used=new Set();
  for(const s of Object.values(D.shots))if(!s.del)for(const id of[s.ph,s.sc])if(id)used.add(id);
  for(const id of used)if(have.has(id)&&!u.has(id)){const b=await db.get('img',id);if(!b)continue;const r=await api(path(id),{method:'POST',headers:{'Content-Type':'image/jpeg','cache-control':'max-age=31536000'},body:b});
    if(!r.ok){const j=await body(r);if(!(r.status===409||String(j.statusCode)==='409'||j.error==='Duplicate'))throw err(r.status===413||String(j.statusCode)==='413'?'Una foto è troppo grande per il server':r.status>=500?'Il server non risponde, riprova tra poco':`Foto non caricata (${j.statusCode||r.status})`,r.status)}await mark(id)}
  const old=[...u].filter(id=>!used.has(id)).slice(0,100);if(old.length){await rm(old);for(const id of old)await mark(id,false)}}
export async function image(id){const s=cfg();if(!s||s.out||!navigator.onLine)return null;const r=await api(path(id));if(!r.ok)return null;const b=new Blob([await r.arrayBuffer()],{type:'image/jpeg'});await db.put('img',id,b);await mark(id);return b}

/* ---------- Dati ---------- */
const PAG=1000,LOT=200;
// get restituisce i dati attuali, apply unisce quelli arrivati. srv ricorda la versione nota sul server di ogni record.
export async function run(get,apply){
  const srv=await db.get('kv','srv')||{},da=await db.get('kv','da');let last=da;
  // si rilegge dagli ultimi dieci minuti, per non perdere salvataggi arrivati nello stesso momento
  const q=da?'&at=gte.'+encodeURIComponent(new Date(new Date(da)-6e5).toISOString()):'';
  for(let o=0;;o+=PAG){const L=await(await ok(await api(`/rest/v1/record?select=kind,id,up,data,at&order=at,kind,id&limit=${PAG}&offset=${o}${q}`))).json();
    if(L.length){const m=Object.fromEntries(KINDS.map(k=>[k,{}]));for(const x of L){m[x.kind][x.id]=x.data;srv[x.kind+'/'+x.id]=x.up;last=x.at}await apply(m)}if(L.length<PAG)break}
  const D=get(),out=[];for(const k of KINDS)for(const id in D[k]||{}){const x=D[k][id],v=x.up||0;if(v>(srv[k+'/'+id]||1))out.push({kind:k,id,up:v,data:x})}
  for(let i=0;i<out.length;i+=LOT){const b=out.slice(i,i+LOT);await ok(await api('/rest/v1/rpc/salva',{method:'POST',json:{r:b}}));for(const x of b)srv[x.kind+'/'+x.id]=x.up}
  await db.put('kv','srv',srv);if(last)await db.put('kv','da',last);
  await images(get());await ruolo()}

/* ---------- Gestione (solo admin, lo controlla il server) ---------- */
const rpc=async(n,j={})=>ok(await api('/rest/v1/rpc/'+n,{method:'POST',json:j}));
async function ruolo(){const a=await(await rpc('sono_admin')).json(),s=cfg();if(s&&!!s.adm!==a)keep({...s,adm:a})}
export const iscritti=async()=>(await rpc('admin_iscritti')).json();
export const datiDi=async chi=>{const m=Object.fromEntries(KINDS.map(k=>[k,{}]));for(const x of await(await rpc('admin_dati',{chi})).json())m[x.kind][x.id]=x.data;return m};
export const fotoDi=async(chi,id)=>{const r=await api(`/storage/v1/object/foto/${chi}/${id}.jpg`);return r.ok?r.blob():null};
export const passwordDi=(chi,nuova)=>rpc('admin_password',{chi,nuova});
export async function eliminaDi(chi){await svuotaFoto(chi);await rpc('admin_elimina',{chi})}
