// Posizione e nome del luogo. Il nome arriva da OpenStreetMap (Nominatim), al massimo una richiesta al secondo.
export const pos={lat:null,lng:null,acc:null,ts:0,place:'',err:''};let w=null,last=0;
const cache=JSON.parse(localStorage.getItem('geo')||'{}');
const key=(a,b)=>a.toFixed(3)+','+b.toFixed(3);
export async function name(lat,lng){
  const k=key(lat,lng);if(cache[k])return cache[k];if(!navigator.onLine)return '';
  const wait=Math.max(0,last+1100-Date.now());last=Date.now()+wait;if(wait)await new Promise(r=>setTimeout(r,wait));
  try{const r=await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=17&accept-language=it&lat=${lat}&lon=${lng}`);if(!r.ok)return '';
    const j=await r.json(),a=j.address||{},town=a.city||a.town||a.village||a.municipality||a.hamlet||a.county||'';
    const spot=a.tourism||a.natural||a.leisure||a.historic||a.mountain_pass||a.peak||a.suburb||a.hamlet||a.isolated_dwelling||'';
    const n=[spot!==town&&spot,town].filter(Boolean).join(', ');if(n){cache[k]=n;try{localStorage.setItem('geo',JSON.stringify(cache))}catch{}}return n}catch{return ''}
}
export function start(cb){if(w!==null||!navigator.geolocation)return;
  w=navigator.geolocation.watchPosition(async g=>{const c=g.coords,moved=pos.lat===null||key(pos.lat,pos.lng)!==key(c.latitude,c.longitude);Object.assign(pos,{lat:c.latitude,lng:c.longitude,acc:Math.round(c.accuracy),ts:Date.now(),err:''});
    if(moved){pos.place='';cb()}if(!pos.place){const{lat,lng}=pos,n=await name(lat,lng);if(pos.lat===lat)pos.place=n}cb()},e=>{pos.err=e.code===1?'Posizione non consentita':'Cerco la posizione';cb()},{enableHighAccuracy:true,maximumAge:15000,timeout:20000})}
export function stop(){if(w!==null)navigator.geolocation.clearWatch(w);w=null}
