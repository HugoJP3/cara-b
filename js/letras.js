// Letras de canciones, de LRCLIB (abierta, sin clave). Se leen al momento y no se guardan.
// Si traen el segundo de cada línea, pueden seguir al disco que suena de verdad: tocas «Empezar» cuando arranca la canción.
import {$,esc,ic,lee,AJ,ls,norm,sinArt,plural,inmersivo,decir} from '../app.js';
import {pistas} from './sonido.js';
let V=null;const M=new Map;
/* «Canción (Remastered 2011)» o «Canción - Live» no se encuentran con la coletilla puesta. */
const pela=t=>String(t).replace(/\s*[([][^)\]]*(remaster|version|versión|edit|mix|feat|with |mono|stereo|bonus|live|directo|deluxe|demo)[^)\]]*[)\]]/gi,'').replace(/\s+-\s+.*(remaster|version|versión|edit|mix|mono|stereo|bonus|live|directo|demo).*$/i,'').trim()||String(t);
const api=async q=>{if(!AJ.linea)throw Error('apagado');const j=await lee('https://lrclib.net/api/search?'+new URLSearchParams(q),15000);return(Array.isArray(j)?j:[]).filter(x=>x&&typeof x.trackName==='string'&&typeof x.artistName==='string'&&(x.plainLyrics||x.syncedLyrics||x.instrumental))};
const vale=x=>x.syncedLyrics?2:x.plainLyrics?1:0;
const mismo=(a,b)=>{a=sinArt(a);b=sinArt(b);return a===b||a.length>2&&b.includes(a)||b.length>2&&a.includes(b)};
async function trae(c){const k=norm(c.t)+'|'+norm(c.a);if(M.has(k))return M.get(k);const t=pela(c.t),n=norm(t),s=c.ms/1000,elige=L=>L.filter(x=>{const m=norm(pela(x.trackName));return mismo(c.a,x.artistName)&&(m===n||m.startsWith(n+' ')||n.startsWith(m+' ')&&m.length>3)}).map(x=>[vale(x)*1.5+(norm(pela(x.trackName))===n?2:0)-(s&&x.duration?Math.min(60,Math.abs(x.duration-s))/8:1),x]).sort((a,b)=>b[0]-a[0])[0]?.[1];
 let x=elige(await api({track_name:t,artist_name:c.a}));if(!x||!vale(x)&&!x.instrumental)x=elige(await api({q:t+' '+c.a}))||x;x=x||null;M.set(k,x);if(M.size>40)M.delete(M.keys().next().value);return x}
/* [01:23.45] texto → segundos y línea */
export function lineas(l){const R=[];for(const f of String(l||'').slice(0,60000).split(/\r?\n/)){const T=[...f.matchAll(/\[(\d{1,3}):(\d{1,2}(?:[.:]\d{1,3})?)\]/g)];if(!T.length)continue;const x=f.replace(/\[[^\]]*\]|<\d[^>]*>/g,'').trim();for(const m of T)R.push({s:+m[1]*60+parseFloat(m[2].replace(':','.')),x})}return R.sort((a,b)=>a.s-b.s)}
const fallo=e=>e.message==='apagado'?'Tienes apagadas las consultas de música. Se encienden en Discos, en «Mis gustos».':navigator.onLine?'LRCLIB no responde ahora. Prueba en un rato.':'Hace falta conexión para leer letras.';
const fuera=c=>`<a class="btn" target="_blank" rel="noopener" href="https://www.google.com/search?q=${encodeURIComponent('letra '+c.t+' '+c.a)}">Buscarla en internet</a>`;
const cuerpo=h=>{const e=$('le-c');if(e){e.innerHTML=h;$('in-c').scrollTop=0}};
const filas=L=>`<div class="le-l">${L.map((c,i)=>`<button type="button" data-n="${i}"><span><b>${esc(c.t)}</b>${c.sub?`<small>${esc(c.sub)}</small>`:''}</span></button>`).join('')}</div>`;

export function abreLetras(d=null,suena=''){const yo=V={d,L:[],B:[],de:'',t0:null,i:-1,tm:0,luz:null};
 inmersivo(`<div class="cosa let ${ls.get('letrag',0)?'gr':''}"><form class="busca" id="le-f"><input id="le-q" type="search" enterkeyhint="search" autocomplete="off" placeholder="Canción y artista" aria-label="Buscar una letra"><button type="submit" class="main">Buscar</button></form><div id="le-c"></div></div>`,'letras',()=>{para(yo);if(V===yo)V=null});
 $('le-f').onsubmit=e=>{e.preventDefault();$('le-q').blur();buscar($('le-q').value.trim())};
 $('le-c').onclick=e=>{const b=e.target.closest('button');if(!b||V!==yo)return;const s=b.dataset;if(s.n)return void letra(yo.de==='busca'?yo.B:yo.L,+s.n);if(s.s)return desde(yo,+s.s);
  if(s.l==='vuelve')return yo.de==='busca'?resultados(yo):disco(yo);if(s.l==='sig')return void letra(yo.lista,yo.k+1);if(s.l==='otra'){return void letra(yo.lista,yo.k)}
  if(s.l==='pon')return yo.t0!==null?(para(yo),pinta(yo)):desde(yo,0);if(s.l==='gr'){const g=document.querySelector('.let').classList.toggle('gr');ls.set('letrag',g?1:0);b.setAttribute('aria-pressed',g)}};
 const mano=()=>{yo.mano=Date.now()};$('in-c').addEventListener('touchmove',mano,{passive:true});$('in-c').addEventListener('wheel',mano,{passive:true});
 if(d)canciones(yo,suena);else{cuerpo('<h1>Letras</h1><p>Escribe una canción. Con el artista se acierta más.</p>');$('le-q').focus()}}
async function canciones(yo,suena){const d=yo.d;cuerpo(`<h1>${esc(d.t)}</h1><p>Buscando sus canciones…</p>`);let p=null;try{p=await pistas(d)}catch{}if(V!==yo||yo.de)return;yo.L=(p?.n||[]).map(x=>({t:x.t,a:x.a||d.a,ms:x.ms}));yo.suyo=p?.suyo;const i=suena?yo.L.findIndex(x=>x.t===suena):-1;i>=0?letra(yo.L,i):disco(yo)}
function disco(yo){para(yo);yo.de='';const d=yo.d;if(!d)return cuerpo('<h1>Letras</h1>');
 cuerpo(`<h1>${esc(d.t)}</h1><p class="s">${esc(d.a)}</p>${yo.L.length?(yo.suyo?'':`<p>No encuentro la lista de este disco. Estas son canciones conocidas de ${esc(d.a)}.</p>`)+filas(yo.L):`<p>${!AJ.linea?fallo(Error('apagado')):navigator.onLine?'No encuentro las canciones de este disco. Escribe una arriba.':fallo(Error())}</p>`}`);
 if(!yo.L.length&&!/^(Varios|Por identificar|Sin artista)$/.test(d.a))$('le-q').value=d.a+' '}
async function buscar(q){const yo=V;if(!yo||q.length<2)return;para(yo);yo.de='busca';const turno=yo.turno={};cuerpo('<p>Buscando…</p>');let L;try{L=await api({q})}catch(e){if(V===yo&&yo.turno===turno)cuerpo(`<p>${fallo(e)}</p>`);return}if(V!==yo||yo.turno!==turno)return;
 const U=new Map;for(const x of L){const k=norm(pela(x.trackName))+'|'+sinArt(x.artistName),o=U.get(k);if(!o||vale(x)>vale(o))U.set(k,x)}yo.B=[...U.values()].slice(0,25).map(x=>({t:x.trackName,a:x.artistName,ms:(+x.duration||0)*1000,x,sub:x.artistName+(x.albumName&&x.albumName!==x.trackName?', '+x.albumName:'')}));yo.q=q;resultados(yo)}
function resultados(yo){para(yo);cuerpo(yo.B.length?filas(yo.B):`<p>LRCLIB no tiene nada con «${esc(yo.q)}». Prueba solo con el título.</p><div class="row">${fuera({t:yo.q,a:''})}</div>`)}
async function letra(lista,k){const yo=V,c=lista?.[k];if(!yo||!c)return;para(yo);yo.lista=lista;yo.k=k;yo.de=lista===yo.B?'busca':'disco';const turno=yo.turno={};yo.c=c;yo.S=[];cuerpo(cabeza(yo)+'<p>Buscando la letra…</p>');
 let x;try{x=c.x||await trae(c)}catch(e){if(V===yo&&yo.turno===turno)cuerpo(cabeza(yo)+`<p>${fallo(e)}</p><div class="row"><button type="button" data-l="otra">Reintentar</button></div>`);return}if(V!==yo||yo.turno!==turno)return;
 if(!x||!vale(x))return cuerpo(cabeza(yo)+(x?.instrumental?'<p>Es instrumental. Aquí se viene a escuchar.</p>':`<p>LRCLIB no tiene esta letra.</p><div class="row">${fuera(c)}</div>`));
 yo.S=lineas(x.syncedLyrics);const S=yo.S,txt=S.length?S.map((l,i)=>`<button type="button" class="le-v" data-s="${l.s}" data-i="${i}">${esc(l.x)||'<i aria-hidden="true">♪</i>'}</button>`).join(''):`<p class="le-t">${esc(x.plainLyrics)}</p>`;
 cuerpo(cabeza(yo)+`<div class="row le-m">${S.length?'<button type="button" class="main" data-l="pon" id="le-p"></button>':''}<button type="button" data-l="gr" aria-pressed="${!!ls.get('letrag',0)}">Letra grande</button></div>${S.length?'<p class="s" id="le-y">Dale a «Empezar» cuando arranque la canción en tu equipo. Si se descuadra, toca la línea que esté sonando.</p>':''}<div class="le-x ${S.length?'sinc':''}">${txt}</div><p class="s">Letra de <a target="_blank" rel="noopener" href="https://lrclib.net">LRCLIB</a>, una base abierta que escriben sus usuarios. Puede tener errores.</p><div class="row">${lista[k+1]&&yo.de==='disco'?`<button type="button" class="main" data-l="sig">Siguiente: ${esc(lista[k+1].t)}</button>`:''}</div>`);pinta(yo)}
const cabeza=yo=>`<button type="button" class="le-a" data-l="vuelve">${ic('vuelve')}${yo.de==='busca'?'Resultados':'Canciones'}</button><div><h1>${esc(yo.c.t)}</h1><p class="s">${esc(yo.c.a)}</p></div>`;

/* ---------- Seguir la música ---------- */
function para(yo){clearTimeout(yo.tm);yo.t0=null;yo.i=-1;yo.luz?.release().catch(()=>{});yo.luz=null}
function desde(yo,s){if(!yo.S?.length)return;yo.t0=performance.now()-s*1000;yo.mano=0;if(!yo.luz)navigator.wakeLock?.request('screen').then(l=>V===yo&&yo.t0!==null?yo.luz=l:l.release()).catch(()=>{});yo.i=-1;anda(yo)}
function anda(yo){clearTimeout(yo.tm);if(V!==yo||yo.t0===null)return;const t=(performance.now()-yo.t0)/1000+.05,S=yo.S;let i=-1;while(i+1<S.length&&S[i+1].s<=t)i++;if(i!==yo.i||i<0){yo.i=i;pinta(yo)}
 if(i+1<S.length)yo.tm=setTimeout(anda,Math.max(30,(S[i+1].s-t)*1000+10),yo);else yo.tm=setTimeout(()=>{if(V===yo){para(yo);pinta(yo)}},8000)}
function pinta(yo){const b=$('le-p');if(!b)return;b.textContent=yo.t0!==null?'Parar':'Empezar';const v=yo.t0!==null,x=document.querySelector('.le-x');x.classList.toggle('va',v);if($('le-y'))$('le-y').hidden=v;x.querySelectorAll('.le-v').forEach((e,i)=>{e.classList.toggle('ya',v&&i<yo.i);if(v&&i===yo.i){e.setAttribute('aria-current','true');if(Date.now()-(yo.mano||0)>4000)e.scrollIntoView({block:'center',behavior:document.documentElement.classList.contains('calma')?'auto':'smooth'})}else e.removeAttribute('aria-current')})}
document.addEventListener('visibilitychange',()=>{const yo=V;if(document.hidden||!yo||yo.t0===null)return;yo.luz=null;navigator.wakeLock?.request('screen').then(l=>V===yo&&yo.t0!==null?yo.luz=l:l.release()).catch(()=>{});anda(yo)});
