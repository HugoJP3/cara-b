// Precio orientativo de un disco en Discogs. Es opcional: hace falta una clave personal gratuita, que se guarda solo en este dispositivo
// (ni va en las copias ni sale hacia ningún otro sitio que no sea Discogs). Los precios se piden al momento y no se guardan: lo exigen sus normas.
import {$,esc,ls,AJ,F,uno,fisico,buscable,norm,sinArt,plural,inmersivo,cierraInm,decir} from '../app.js';
import {tituloLimpio} from './base.js';
const API='https://api.discogs.com/',clave=()=>{const k=ls.get('discogs','');return typeof k==='string'&&/^[\w-]{20,100}$/.test(k)?k:''};
export const hayClave=()=>!!clave();
const vistos=new Map;let cola=Promise.resolve(),marcas=[];
/* Discogs admite 60 consultas por minuto. De una en una, y parando antes de llegar. */
const pide=(ruta,k=clave())=>{const p=cola.then(async()=>{const t=Date.now();marcas=marcas.filter(x=>t-x<6e4);if(marcas.length>=50)throw Error('429');marcas.push(t);const c=new AbortController,r=setTimeout(()=>c.abort(),12000);try{const x=await fetch(API+ruta,{headers:{Authorization:'Discogs token='+k},credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',signal:c.signal});if(!x.ok)throw Error(x.status);return await x.json()}finally{clearTimeout(r)}});cola=p.catch(()=>{});return p};
const FMT={V:'Vinyl',CD:'CD',V7:'7"'};
export const conPrecio=d=>d&&(fisico(d)||d.f==='V7')&&FMT[d.f]&&buscable(d)&&!F(d,'g')&&!F(d,'X')&&!/^Sin título/.test(d.t);
const mirar=d=>'https://www.discogs.com/search/?'+new URLSearchParams({q:(d.a==='Varios'?'':d.a+' ')+tituloLimpio(d.t),type:'release'});
function valen(j,d){const t=norm(tituloLimpio(d.t)),a=sinArt(d.a),va=d.a==='Varios';return(Array.isArray(j?.results)?j.results:[]).map(r=>{const T=String(r.title||''),i=T.indexOf(' - '),ra=sinArt(T.slice(0,Math.max(0,i)).replace(/\s*\(\d+\)|\*/g,'')),rt=norm(tituloLimpio(T.slice(i<0?0:i+3))),f=(r.format||[]).map(String);
  if(!Number.isInteger(r.id)||f.some(x=>/unofficial|test pressing/i.test(x)))return null;if(!va&&!(ra.includes(a)||ra.length>2&&a.includes(ra)))return null;if(!(rt===t||rt.startsWith(t)||t.length>4&&rt.includes(t)))return null;
  if(d.f==='V'&&f.includes('7"')&&!f.includes('LP'))return null;return{id:r.id,p:String(r.country||''),y:parseInt(r.year)||0,s:(rt===t?1000:0)+(d.y&&parseInt(r.year)===d.y?300:0)+Math.min(200,+r.community?.have||0)}}).filter(Boolean).sort((x,y)=>y.s-x.s)}
export async function precio(d){const k=String(d.id),v=vistos.get(k);if(v&&Date.now()-v.k<5*36e5)return v.r;
 const busca=async p=>valen(await pide('database/search?'+new URLSearchParams({type:'release',...(d.a==='Varios'?{}:{artist:d.a}),release_title:tituloLimpio(d.t),format:FMT[d.f],per_page:'25',...p})),d),mira=async L=>{for(const x of L.slice(0,2)){const s=await pide(`marketplace/stats/${x.id}?curr_abbr=EUR`),v=+s?.lowest_price?.value;if(v>0)return{...x,v,m:/^[A-Z]{3}$/.test(s.lowest_price.currency)?s.lowest_price.currency:'EUR',n:+s.num_for_sale||0}}return null};
 /* Primero la edición española, que es la más probable en casa; si no hay ninguna a la venta, la más común. */
 const es=await busca({country:'Spain'});let r=await mira(es),hay=es[0];if(!r){const m=(await busca({})).filter(x=>x.p!=='Spain');r=await mira(m);hay??=m[0]}r??=hay?{...hay,v:0}:null;vistos.set(k,{k:Date.now(),r});if(vistos.size>60)vistos.delete(vistos.keys().next().value);return r}
export const euros=(v,m)=>new Intl.NumberFormat('es-ES',{style:'currency',currency:m,maximumFractionDigits:v<10?2:0,minimumFractionDigits:v<10?2:0}).format(v);
const pais=p=>p==='Spain'?'Edición española':p?'Edición de '+({UK:'Reino Unido',US:'Estados Unidos',Germany:'Alemania',France:'Francia',Italy:'Italia',Netherlands:'Países Bajos',Portugal:'Portugal',Japan:'Japón',Europe:'Europa'}[p]||p):'Edición sin país';
const ojo=d=>F(d,'s')?' Ojo: a la tuya le falta el disco.':/[dDm]/.test(d.e||'')?' La tuya está tocada, así que valdrá menos.':'';
const fallo=e=>!navigator.onLine?'Sin conexión no hay precio.':/^40[13]$/.test(e.message)?'Discogs ya no acepta tu clave.':'Discogs no contesta o pide un respiro. Prueba en un minuto.';
export async function rellena(id,corto){const d=uno(id),E=()=>document.querySelectorAll(`[data-precio="${CSS.escape(String(id))}"]`),pon=h=>E().forEach(e=>{e.innerHTML=h});if(!conPrecio(d))return;
 const enl=`<a target="_blank" rel="noopener" href="${esc(mirar(d))}">`;if(!hayClave()||!AJ.linea)return pon(corto?'':`${enl}Ver precio en Discogs</a>${hayClave()?'':` <button type="button" class="pr-b" data-precios="${esc(id)}">Verlo aquí</button>`}`);
 pon('<small>Mirando el precio…</small>');let r;try{r=await precio(d)}catch(e){return pon(`<small>${fallo(e)}</small>${/^40[13]$/.test(e.message)&&!corto?` <button type="button" class="pr-b" data-precios="${esc(id)}">Cambiarla</button>`:''}`)}
 if(!r)return pon(`<small>No lo encuentro en Discogs. ${enl}Buscarlo a mano</a></small>`);
 pon(`${r.v?`<b>Desde ${euros(r.v,r.m)}</b> <span>${r.n===1?'1 a la venta':r.n+' a la venta'}</span>`:'<b>Nadie lo vende ahora</b>'}<small>${esc(pais(r.p))}${r.y?`, ${r.y}`:''}.${ojo(d)} <a target="_blank" rel="noopener" href="https://www.discogs.com/release/${r.id}">Data provided by Discogs.</a></small>`)}

/* ---------- El ajuste ---------- */
export function abrePrecios(id=''){const hay=clave(),d=/^\w/.test(id)&&uno(id),vuelve=d?`<button type="button" data-vercromo="${esc(id)}">Volver al cromo</button>`:'';
 inmersivo(`<div class="cosa prec"><h1>Precios de Discogs</h1><p>En cada cromo y en la ficha de cada disco sale desde cuánto se vende. Es orientativo: es la copia más barata a la venta, y no sé qué edición tienes ni cómo está.</p>
 ${hay?`<p><b>Clave puesta</b>, acaba en ${esc(hay.slice(-4))}.</p>`:`<ol><li>Hazte una cuenta gratis en <a target="_blank" rel="noopener" href="https://www.discogs.com/">discogs.com</a>.</li><li>Entra en <a target="_blank" rel="noopener" href="https://www.discogs.com/settings/developers">Ajustes, Developers</a> y pulsa «Generate new token».</li><li>Copia la clave y pégala aquí.</li></ol>`}
 <form id="pr-f" class="busca"><input id="pr-c" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="100" aria-label="Clave de Discogs" placeholder="${hay?'Pegar otra clave':'Pegar la clave'}"><button type="submit" class="main">Guardar</button></form><p id="pr-e" role="status"></p>
 <div class="row">${vuelve}${hay?'<button type="button" id="pr-q">Quitar la clave</button>':''}</div>
 <p class="s">La clave da acceso a tu cuenta de Discogs, así que trátala como una contraseña. Se queda solo en este dispositivo y no va en las copias. Si crees que la ha visto alguien, genera otra allí y esta deja de valer.</p><p class="s">Cara B usa la API de Discogs, pero no está afiliada a Discogs ni tiene su respaldo.</p></div>`);
 $('pr-f').onsubmit=async e=>{e.preventDefault();const k=$('pr-c').value.trim(),di=t=>{if($('pr-e'))$('pr-e').textContent=t};if(!/^[\w-]{20,100}$/.test(k))return di('Eso no parece una clave de Discogs: son unas 40 letras seguidas, sin espacios.');di('Comprobando…');
  try{await pide('marketplace/stats/249504?curr_abbr=EUR',k)}catch(x){if(/^40[13]$/.test(x.message))return di('Discogs no acepta esa clave. Cópiala otra vez entera.');if(!$('pr-f'))return;ls.set('discogs',k);vistos.clear();abrePrecios(id);return di('Guardada, pero no he podido comprobarla: Discogs no contesta ahora. Si está mal, lo verás en el cromo.')}
  if(!$('pr-f'))return;ls.set('discogs',k);vistos.clear();abrePrecios(id);di('Funciona. Ya puedes abrir cualquier cromo.')};
 if($('pr-q'))$('pr-q').onclick=()=>{localStorage.removeItem('cb-discogs');vistos.clear();cierraInm();decir('Clave quitada.')}}
