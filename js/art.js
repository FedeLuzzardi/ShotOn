// Disegni dell'app: il rullino che srotola la pellicola. Tutto in SVG, nessuna immagine da scaricare.
const Y='#f4b01c',R='#c93a1e',K='#33170d',W='#fffdf4',F='#4a1f10';
const FW=236,FH=150; // fotogramma
const scene=[
 // alba sui monti
 `<path fill="#f2c7a5" d="M0 0h${FW}v${FH}H0z"/><circle cx="158" cy="72" r="27" fill="${R}"/><path fill="#8c2f4b" d="M0 112 46 62l30 30 44-52 54 62 24-22 38 34v36H0z"/><path fill="#34101f" d="M0 132 58 100l52 26 60-30 66 34v20H0z"/><path fill="#fffdf4" d="m120 40 15 17-9 5-6-6-7 8-9-4z"/>`,
 // lago con barca
 `<path fill="#a9c5dd" d="M0 0h${FW}v78H0z"/><path fill="#274a86" d="M0 78h${FW}v72H0z"/><path fill="#1f6a4d" d="M0 78c30-34 62-34 92-8 22-22 60-28 ${FW-92}-6v14z"/><path fill="#fffdf4" d="M150 60v46h-34zM156 70v36h22z"/><path fill="${K}" d="M108 110h78l-12 16h-54z"/><path stroke="#a9c5dd" stroke-width="4" d="M20 100h44M196 96h30M30 130h60M140 138h70"/>`,
 // strada di notte
 `<path fill="#101f3d" d="M0 0h${FW}v${FH}H0z"/><path fill="#274a86" d="M0 34h62v116H0zM150 18h86v132h-86z"/><path fill="${Y}" d="M14 50h14v18H14zM38 82h14v18H38zM166 36h16v20h-16zM200 36h16v20h-16zM200 74h16v20h-16z"/><path fill="${Y}" opacity=".28" d="m106 46 46 104H60z"/><path fill="${W}" d="M94 38h24l6 10H88z"/><path stroke="${W}" stroke-width="5" d="M106 10v30"/><path fill="${K}" d="M0 138h${FW}v12H0z"/>`,
 // collina e albero
 `<path fill="#e8d24a" d="M0 0h${FW}v${FH}H0z"/><path fill="#1f6a4d" d="M0 110c60-40 150-44 ${FW}-6v46H0z"/><path fill="#12301f" d="M66 98V60h7v36z"/><circle cx="69" cy="46" r="28" fill="#12301f"/><path fill="${R}" d="M152 92V70l20-15 20 15v20z"/><path fill="${W}" d="M166 92V76h12v15z"/>`];
const dati=[['Botticino','1/250 f/8'],['Iseo','1/500 f/11'],['Brescia','1/30 f/2'],['Casto','1/125 f/8']];
const P=FW+16,H=232,holes=w=>{let s='';for(let x=6;x<w;x+=19.4)s+=`M${x.toFixed(1)} 23h10v13h-10zM${x.toFixed(1)} 196h10v13h-10z`;return s};
const film=n=>{const w=P*n;let s=`<path fill="${F}" d="M0 0h${w}v${H}H0z"/><path fill="${W}" d="${holes(w)}"/>`;for(let i=0;i<n;i++){const k=i%4,x=i*P+8;s+=`<g transform="translate(${x} 41)">${scene[k]}</g><g font-family="Familjen,sans-serif" font-weight="700" font-size="15" fill="${Y}"><text x="${x+2}" y="16">${dati[k][0]}</text><text x="${x+FW-2}" y="16" text-anchor="end">${dati[k][1]}</text><text x="${x+2}" y="226">${n-i}</text></g>`}return s};
// n fotogrammi escono dalla bocchetta uno per volta
export const rullino=(n=4,cls='')=>`<svg class="rul ${cls}" viewBox="0 0 390 330" aria-hidden="true" style="--pull:${-P*(n-1)}px;--p:${P}px"><svg x="150" y="46" width="2200" height="${H}" viewBox="0 0 2200 ${H}" overflow="hidden"><g class="flm0">${film(n)}</g></svg>
 <path fill="${K}" d="M62 4h44v22H62z"/><path fill="${K}" d="M18 20h132v24H18zM18 280h132v24H18z"/><path fill="${K}" d="M66 304h36v14H66z"/>
 <path fill="${Y}" d="M24 44h120v236H24z"/><path fill="${R}" d="M24 206 144 172v108H24z"/><path fill="${W}" d="M24 192 144 158v14L24 206z"/><path fill="${K}" d="M24 178 144 144v14L24 192z"/>
 <path fill="${K}" d="M136 44h16v236h-16z"/><path fill="${W}" opacity=".22" d="M34 44h10v236H34z"/>
 <g font-family="Anybody,sans-serif" font-weight="900" style="font-stretch:110%"><text x="54" y="88" font-size="25" fill="${K}" textLength="74" lengthAdjust="spacingAndGlyphs">Shot</text><text x="54" y="112" font-size="25" fill="${K}" textLength="44" lengthAdjust="spacingAndGlyphs">On</text><text x="52" y="262" font-size="50" fill="${W}" textLength="74" lengthAdjust="spacingAndGlyphs">36</text></g></svg>`;
