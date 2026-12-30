// Lo común: utilidades, constantes y los datos guardados en este dispositivo.
/* ---------- Utilidades ---------- */
/* Solo toca la página si el contenido cambia: evita parpadeos y volver a pedir portadas. */
Object.defineProperty(Element.prototype,'html',{set(h){if(this._h!==h){this._h=h;this.innerHTML=h}}});
export const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),url=u=>/^https:\/\//.test(u||'')?esc(u):'';
export const enl=(u,t)=>url(u)?`<a href="${url(u)}" target="_blank" rel="noopener">${esc(t)}</a>`:'';
export const ls={get(k,d){try{return JSON.parse(localStorage.getItem('cb-'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('cb-'+k,JSON.stringify(v));return true}catch{return false}}};
export const iso=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
export const fch=s=>{const[a,b,c]=String(s).split('-').map(Number);return new Date(a,b-1,c)};
export const dif=s=>Math.round((fch(s)-fch(iso()))/864e5),mas=(s,n)=>{const d=fch(s);d.setDate(d.getDate()+n);return iso(d)};
export const fl=(s,o={day:'numeric',month:'long'})=>{const d=fch(s);return isNaN(d)?'':d.toLocaleDateString('es-ES',o)};
export const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);h^=h>>>15;h=Math.imul(h,2246822507);return(h^h>>>13)>>>0};
export const azar=s=>(hash(s)+1)/4294967297;
export const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/&/g,' and ').replace(/[^a-z0-9]+/g,' ').trim(),sinArt=s=>norm(s).replace(/^(the|los|las|la|el) /,'');
export const coma=(x,n=1)=>Number(x).toLocaleString('es-ES',{maximumFractionDigits:n}),plural=(n,a,b)=>n===1?`1 ${a}`:`${n} ${b}`;
/* Muestreo ponderado sin repetición (Efraimidis y Spirakis): mismo día, mismo resultado. */
export const sortea=(L,peso,sem)=>L.map(x=>[Math.log(azar(sem+'|'+x.id))/Math.max(peso(x),1e-6),x]).sort((a,b)=>b[0]-a[0]).map(x=>x[1]);

export const GEN={RC:'Rock clásico',PR:'Progresivo y sinfónico',HM:'Hard rock y metal',PK:'Punk y new wave',RE:'Rock español',PO:'Pop',SF:'Soul, funk y blues',JZ:'Jazz',CL:'Clásica',CA:'Cantautores',EL:'Electrónica',HH:'Hip hop',FL:'Flamenco',MU:'Mundo, latina y copla',BS:'Bandas sonoras',VA:'Varios'};
export const FAM=[['Rock',['RC','PR','HM','PK']],['Español y cantautores',['RE','CA']],['Pop, soul y electrónica',['PO','SF','EL','HH']],['Jazz, clásica y cine',['JZ','CL','BS']],['Mundo, flamenco y varios',['MU','FL','VA']]];
export const FOR={V:'Vinilo',V7:'Vinilo pequeño',CD:'CD',Libro:'Libro',S:'Spotify',Y:'YouTube'};
export const ANIMO={Cualquiera:null,Tranquilo:['CL','JZ','CA'],Viaje:['PR','EL'],Caña:['HM','PK'],Clásicos:['RC'],'En español':['RE','CA'],Bailar:['SF','PO','EL','MU'],Cine:['BS']};
export const PAL={RC:['#e4371b','#ffd023','#1d0d26'],PR:['#1b3fae','#ff7ab0','#120733'],HM:['#8d0f1c','#f4f0ea','#140509'],PK:['#e6176f','#f7ff3c','#17051a'],RE:['#c7281d','#ffb01f','#2a0b10'],PO:['#ff5f9a','#fff1c9','#6c1260'],SF:['#b8480f','#ffd58a','#32100c'],JZ:['#0d5e7a','#ffd7a8','#06202c'],CL:['#5a2a82','#f3d9ff','#1e0a30'],CA:['#8a4b20','#ffe3b0','#2a1408'],EL:['#4a1fd1','#3cf0ff','#12053f'],HH:['#3a3a46','#ff9d1c','#101016'],FL:['#a3122e','#ffc2a1','#2c0410'],MU:['#c2410c','#7de8d2','#33110a'],BS:['#1f2a55','#ffcf5c','#0a0e22'],VA:['#6b3b8f','#ffb3c8','#210f30']};

/* ---------- Almacén grande (IndexedDB): lo leído de internet, para no bloquear la página al guardarlo ---------- */
/* Si el móvil va lento y tarda en abrirse, se espera: darlo por vacío haría perder lo ya leído. */
const bd=new Promise(ok=>{try{const q=indexedDB.open('cara-b',1);q.onupgradeneeded=()=>q.result.createObjectStore('k');q.onsuccess=()=>ok(q.result);q.onerror=()=>ok(null)}catch{ok(null)}});
export const alm={async get(k,d){const b=await bd;if(!b)return ls.get(k,d);return new Promise(ok=>{try{const q=b.transaction('k').objectStore('k').get(k);q.onsuccess=()=>ok(q.result??d);q.onerror=()=>ok(d)}catch{ok(d)}})},
 async set(k,v){const b=await bd;if(!b)return ls.set(k,v);return new Promise(ok=>{try{const t=b.transaction('k','readwrite');t.objectStore('k').put(v,k);t.oncomplete=()=>ok(true);t.onerror=t.onabort=()=>ok(false)}catch{ok(false)}})}};
/* Guardar sin prisa: como mucho cada cinco segundos, en un hueco libre, y siempre al salir de la app. */
const debe=new Map;let tG=0;const cargado=new Set,vacia=()=>{clearTimeout(tG);tG=0;for(const[k,f]of debe)if(cargado.has(k)){alm.set(k,f());debe.delete(k)}};
export const luego=(k,f)=>{debe.set(k,f);tG||=setTimeout(()=>(self.requestIdleCallback||(f=>f()))(vacia,{timeout:3000}),5000)};
addEventListener('visibilitychange',()=>document.hidden&&vacia());addEventListener('pagehide',vacia);
/* Junta lo guardado con lo que ya hay en memoria: nunca lo sustituye. */
const plano=x=>x&&typeof x==='object'&&!Array.isArray(x),une=(o,v)=>{for(const k in v||{})if(plano(v[k])&&plano(o[k]))o[k]={...v[k],...o[k]};else o[k]??=v[k]};
const carga=async(k,o)=>{une(o,await alm.get(k,null));const v=ls.get(k,null);if(v){une(o,v);if(await bd&&await alm.set(k,o))localStorage.removeItem('cb-'+k)}cargado.add(k);if(debe.has(k))tG||=setTimeout(vacia,1000)};
export const rato0=f=>(self.requestIdleCallback||(f=>setTimeout(f,60)))(f,{timeout:900});

/* ---------- Datos: todo vive en este dispositivo ---------- */
export const MIAS=['escuchas','mios','cambios','notas','marcas','retos','vetos','votos','cromos','sobres','cosas','duelos','digital','dias','emisoras','quiero'];
export const MB={a:{},r:{},s:{},t:{}},IT={a:{},r:{}};const _tb={};
const cargas=Promise.all([carga('mb',MB),carga('itunes',IT),carga('tablon',_tb)]);
if(await Promise.race([cargas.then(()=>0),new Promise(r=>setTimeout(r,2500,1))]))cargas.then(()=>dispatchEvent(new Event('datos')));
export const D={tablon:_tb,dia:ls.get('dia',{})};for(const k of MIAS)D[k]=ls.get('d-'+k,{});
export const AJ={gustos:[],evita:[],prefiere:[],huecos:8,ancho:35,linea:true,medios:[],estilo:'cielo',...ls.get('ajustes',{})};
/* Modo tranquilo: porque lo pides, porque lo pide el móvil o porque queda poca batería. */
let pocaBat=false;export const calma=()=>!!AJ.calma||pocaBat||matchMedia('(prefers-reduced-motion:reduce)').matches,aquieta=()=>document.documentElement.classList.toggle('calma',calma());aquieta();
navigator.getBattery?.().then(b=>{const f=()=>{const x=!b.charging&&b.level<=.2;if(x!==pocaBat){pocaBat=x;aquieta()}};f();b.onlevelchange=b.onchargingchange=f}).catch(()=>{});

/* ---------- Leer de internet: solo GET, sin cookies ---------- */
export const lee=async(u,t=12000)=>{const c=new AbortController,r=setTimeout(()=>c.abort(),t);try{const x=await fetch(u,{signal:c.signal,credentials:'omit'});if(!x.ok)throw Error(x.status);return await x.json()}finally{clearTimeout(r)}};
export const tituloLimpio=t=>t.replace(/\(.*?\)|[«»…¡!¿?]/g,' ').replace(/\s+/g,' ').trim();
