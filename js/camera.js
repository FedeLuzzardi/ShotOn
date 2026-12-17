// Fotocamera del telefono: mirino, foto a piena risoluzione e lettura della luce dai dati di scatto (EXIF).
let st=null,ic=null,caps=null,busy=Promise.resolve();
export async function start(v){if(!navigator.mediaDevices?.getUserMedia)throw Error('no');if(!st){st=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1440},aspectRatio:{ideal:4/3}}});ic=null;caps=null;
    try{if('ImageCapture'in window){ic=new ImageCapture(st.getVideoTracks()[0]);caps=await ic.getPhotoCapabilities().catch(()=>null)}}catch{ic=null}}
  v.srcObject=st;await v.play()}
export function stop(v){st?.getTracks().forEach(t=>t.stop());st=null;ic=null;if(v)v.srcObject=null}
export const on=()=>!!st,info=()=>({ic:!!ic,caps,track:st?.getVideoTracks()[0]?.getSettings?.()});
export function shrink(src,w,h,max,q=.85){const k=Math.min(1,max/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.round(w*k);c.height=Math.round(h*k);c.getContext('2d').drawImage(src,0,0,c.width,c.height);return new Promise(r=>c.toBlob(r,'image/jpeg',q))}
export async function fromFile(f,max=1440){const b=await createImageBitmap(f,{imageOrientation:'from-image'});const r=await shrink(b,b.width,b.height,max);b.close();return r}
const queue=f=>busy=busy.catch(()=>{}).then(f);
const take=big=>queue(async()=>{if(!ic)return null;const o={},w=caps?.imageWidth,h=caps?.imageHeight;if(w?.max&&h?.max){const k=big?1:Math.min(1,Math.max(640/w.max,(w.min||0)/w.max));o.imageWidth=Math.round(w.max*k);o.imageHeight=Math.round(h.max*k)}if(caps?.fillLightMode?.includes('off'))o.fillLightMode='off';
  try{return await ic.takePhoto(o)}catch{try{return await ic.takePhoto()}catch{return null}}});
// Foto alla risoluzione massima che il browser concede; se non è possibile, il fotogramma del mirino
export async function photo(v){if(!st||!v.videoWidth)return null;const frame=shrink(v,v.videoWidth,v.videoHeight,4096,.92),b=await Promise.race([take(true),new Promise(r=>setTimeout(r,5000))]);return b||frame}
export function exif(buf){const d=new DataView(buf);if(d.byteLength<12||d.getUint16(0)!==0xFFD8)return null;let p=2;
  while(p+4<d.byteLength){const m=d.getUint16(p),l=d.getUint16(p+2);if(m===0xFFE1&&d.getUint32(p+4)===0x45786966){const t=p+10,le=d.getUint16(t)===0x4949,u2=o=>d.getUint16(t+o,le),u4=o=>d.getUint32(t+o,le),out={};
      const ifd=(o,f)=>{const n=u2(o);for(let i=0;i<n;i++)f(u2(o+2+i*12),u2(o+4+i*12),o+10+i*12)};const rat=o=>{const q=u4(o);return u4(q)/u4(q+4)};
      try{let e=0;ifd(u4(4),(g,_,o)=>{if(g===0x8769)e=u4(o)});if(e)ifd(e,(g,ty,o)=>{if(g===0x829A)out.t=rat(o);if(g===0x829D)out.n=rat(o);if(g===0x8827)out.iso=ty===3?u2(o):u4(o)})}catch{}
      return out}
    if((m&0xFF00)!==0xFF00||m===0xFFDA)break;p+=2+l}return null}
const lin=x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4};
export async function grid(src){const c=document.createElement('canvas');c.width=24;c.height=32;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(src,0,0,24,32);const d=x.getImageData(0,0,24,32).data,g=new Float32Array(768);for(let i=0;i<768;i++)g[i]=.2126*lin(d[i*4])+.7152*lin(d[i*4+1])+.0722*lin(d[i*4+2]);return g}
// Media logaritmica: pesata al centro, oppure su un punto scelto (x e y da 0 a 1)
export function level(g,pt){let s=0,w=0;const cx=pt?pt.x:.5,cy=pt?pt.y:.55,r=pt?.07:.32;for(let j=0;j<32;j++)for(let i=0;i<24;i++){const dx=((i+.5)/24-cx)*.75,dy=(j+.5)/32-cy,k=Math.exp(-(dx*dx+dy*dy)/(2*r*r));s+=k*Math.log2(Math.max(.002,g[j*24+i]));w+=k}return s/w}
// EV a ISO 100: esposizione scelta dal telefono, corretta per quanto l'area misurata è più chiara o scura del grigio medio
export const evOf=(x,g,pt)=>Math.log2(x.n*x.n/x.t)-Math.log2(x.iso/100)+Math.max(-5,Math.min(3,level(g,pt)-Math.log2(.18)));
export async function read(b){const x=exif(await b.slice(0,262144).arrayBuffer());if(!x?.t||!x.iso)return{x,err:'exif'};const guess=!x.n;x.n||=1.8;const im=await createImageBitmap(b,{imageOrientation:'from-image'}),g=await grid(im);im.close();return{x,g,guess}}
export async function measure(){const b=await take(false);return b?read(b):{err:'foto'}}
