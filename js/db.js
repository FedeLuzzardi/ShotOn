// Archivio locale in IndexedDB: un documento con i dati e un deposito separato per le immagini.
let p;const open=()=>p??=new Promise((ok,no)=>{const r=indexedDB.open('shoton',1);r.onupgradeneeded=()=>{r.result.createObjectStore('kv');r.result.createObjectStore('img')};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const tx=async(s,m,f)=>{const d=await open();return new Promise((ok,no)=>{const t=d.transaction(s,m),q=f(t.objectStore(s));t.oncomplete=()=>ok(q?.result);t.onerror=t.onabort=()=>no(t.error)})};
export const get=(s,k)=>tx(s,'readonly',o=>o.get(k)),put=(s,k,v)=>tx(s,'readwrite',o=>o.put(v,k)),del=(s,k)=>tx(s,'readwrite',o=>o.delete(k)),keys=s=>tx(s,'readonly',o=>o.getAllKeys());
export const clear=s=>tx(s,'readwrite',o=>o.clear());
