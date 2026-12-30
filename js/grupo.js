// En grupo: cada uno dice lo que le gusta y salen discos para todos, de la estantería y de fuera. No sale nada del dispositivo salvo los nombres de artista que se consultan.
import {$,esc,ls,D,MB,AJ,GEN,norm,sinArt,tituloLimpio,todos,fisico,plural,lee,ic,funda,links,sortea,inmersivo,decir,artista,parecidos,masOidos} from '../app.js';
import {quiero} from './descubre.js';
import {trozo,callaTrozo,motor} from './sonido.js';
let G=[],yo=0,vistos=new Set;
const lleva=x=>typeof x==='string'&&x.length>0&&x.length<200;
const carga=()=>{const g=ls.get('grupo',[]);G=(Array.isArray(g)?g:[]).filter(p=>p&&lleva(p.n)&&Array.isArray(p.l)).slice(0,12).map(p=>({n:p.n.slice(0,24),l:p.l.filter(x=>x&&lleva(x.a)).slice(0,60).map(x=>({a:x.a,t:lleva(x.t)?x.t:'',v:x.v===-1?-1:1}))}))};
const guarda=()=>{vistos=new Set;ls.set('grupo',G)},si=p=>p.l.filter(x=>x.v===1),no=p=>p.l.filter(x=>x.v===-1);
const sale=()=>{yo++;callaTrozo()},pon=h=>{callaTrozo();inmersivo(`<div class="rb gr">${h}</div>`,'',sale)};
const resumen=p=>[si(p).length&&plural(si(p).length,'gusto','gustos'),no(p).length&&plural(no(p).length,'veto','vetos')].filter(Boolean).join(', ')||'Aún no ha dicho nada';

/* ---------- Quién está ---------- */
export function abre(){carga();if(!AJ.linea)return decir('Tienes apagadas las consultas de música. Se encienden en Discos, en «Mis gustos».');lista()}
function lista(){yo++;const n=G.filter(p=>si(p).length).length;
 pon(`<h1>En grupo</h1><p>Cada uno dice lo que le gusta y salen discos para todos.</p>${G.map((p,i)=>`<div class="rb-i"><button type="button" class="rb-o" data-p="${i}"><b>${esc(p.n)}</b><small>${resumen(p)}</small></button><button type="button" class="ico" data-q="${i}" aria-label="Quitar a ${esc(p.n)}">${ic('no')}</button></div>`).join('')}
 <form id="gr-f" class="gr-f"><input id="gr-n" maxlength="24" autocomplete="off" placeholder="Nombre" aria-label="Nombre de quien se une"><button type="submit" class="${n>1?'':'main'}">Añadir</button></form>
 <div class="row"><button type="button" id="gr-b" class="${n>1?'main':''}" ${n>1?'':'disabled'}>Buscar discos</button>${G.length?'<button type="button" id="gr-v">Vaciar</button>':''}</div>${n>1?'':'<p class="s">Hacen falta al menos dos personas con algún gusto.</p>'}`);
 $('gr-f').onsubmit=e=>{e.preventDefault();const v=$('gr-n').value.trim();if(!v)return $('gr-n').focus();if(G.length>=12)return decir('Doce es el máximo.');G.push({n:v,l:[]});guarda();persona(G.length-1)};
 $('gr-b').onclick=()=>busca();if($('gr-v'))$('gr-v').onclick=()=>{const a=G;G=[];guarda();lista();decir('Grupo vacío.',()=>{G=a;guarda();if($('gr-f'))lista()})};
 document.querySelector('.gr').onclick=e=>{const b=e.target.closest('[data-p],[data-q]');if(!b)return;if(b.dataset.p)return persona(+b.dataset.p);const[x]=G.splice(+b.dataset.q,1);guarda();lista();decir(`${x.n} ya no está.`,()=>{G.push(x);guarda();if($('gr-f'))lista()})}}

/* ---------- Qué le gusta a cada uno ---------- */
function cabeza(p,m){return`<h1>${esc(p.n)}</h1><div class="segmento" role="group" aria-label="Cómo prefieres decirlo"><button type="button" data-m="e" aria-pressed="${m==='e'}">Lo escribo</button><button type="button" data-m="n" aria-pressed="${m==='n'}">No sé qué decir</button></div>`}
const dichos=p=>p.l.length?`<div class="chips gr-c">${p.l.map((x,i)=>`<button type="button" data-x="${i}" class="${x.v<0?'gr-no':''}" aria-label="Quitar ${esc(x.t||x.a)}">${x.v<0?'No: ':''}${esc(x.t||x.a)} ×</button>`).join('')}</div>`:'';
const apunta=(p,x)=>{const k=sinArt(x.a);p.l=p.l.filter(y=>!(sinArt(y.a)===k&&(y.v!==x.v||norm(y.t)===norm(x.t))));p.l.push(x);guarda();artista(x.a).then(a=>a&&x.v===1&&parecidos(a)).catch(()=>{})};
function comun(p,m){document.querySelector('.gr').onclick=e=>{const b=e.target.closest('button');if(!b)return;const s=b.dataset;if(s.ok)return lista();if(s.m&&s.m!==m)return s.m==='e'?persona(G.indexOf(p)):cartas(p);if(s.x){p.l.splice(+s.x,1);guarda();$('gr-d').innerHTML=dichos(p)}}}
function persona(i){const p=G[i];if(!p)return lista();yo++;let t=0,vez=0,M=[];
 pon(`${cabeza(p,'e')}<input id="gr-q" type="search" autocomplete="off" placeholder="Artista, álbum o canción" aria-label="Buscar artista, álbum o canción"><p class="s" id="gr-e" aria-live="polite">Corazón, le gusta. Aspa, que no suene.</p><div id="gr-l"></div><div id="gr-d">${dichos(p)}</div><div class="row"><button type="button" class="main" data-ok="1">Listo</button></div>`);comun(p,'e');
 const pinta=()=>{$('gr-l').innerHTML=M.map((x,j)=>`<div class="rb-i"><span class="rb-o"><b>${esc(x.t||x.a)}</b><small>${x.que}${x.t?', '+esc(x.a):''}</small></span><span class="row"><button type="button" class="ico" data-si="${j}" aria-label="Le gusta ${esc(x.t||x.a)}">${ic('cora')}</button><button type="button" class="ico" data-no="${j}" aria-label="No quiere ${esc(x.a)}">${ic('no')}</button></span></div>`).join('')};
 const va=async()=>{const s=$('gr-q').value.trim(),q=++vez;if(s.length<2){M=[];$('gr-e').textContent='';return pinta()}$('gr-e').textContent='Buscando…';try{const j=await lee(`https://itunes.apple.com/search?term=${encodeURIComponent(s.slice(0,100))}&media=music&entity=musicArtist,album,song&country=ES&limit=24`);if(q!==vez||!$('gr-q'))return;const ya=new Set;M=(j.results||[]).map(r=>({a:String(r.artistName||'').slice(0,190),t:String(r.wrapperType==='artist'?'':r.wrapperType==='collection'?r.collectionName||'':r.trackName||'').slice(0,190),que:r.wrapperType==='artist'?'Artista':r.wrapperType==='collection'?'Álbum':'Canción'})).filter(x=>{const k=x.que+norm(x.a)+'|'+norm(x.t);return x.a&&!ya.has(k)&&ya.add(k)}).sort((a,b)=>(b.que==='Artista')-(a.que==='Artista')).slice(0,9);$('gr-e').textContent=M.length?'':'Nada con ese nombre.';pinta()}catch{if(q===vez&&$('gr-e'))$('gr-e').textContent='Apple Music no responde ahora.'}};
 $('gr-q').oninput=()=>{clearTimeout(t);t=setTimeout(va,450)};
 $('gr-l').onclick=e=>{const b=e.target.closest('[data-si],[data-no]');if(!b)return;const v=b.dataset.si!==undefined?1:-1,x=M[+(b.dataset.si??b.dataset.no)];apunta(p,{a:x.a,t:v>0?x.t:'',v});M=[];pinta();$('gr-q').value='';$('gr-e').textContent=v>0?`Apuntado: ${x.t||x.a}.`:`${x.a} no sonará.`;$('gr-d').innerHTML=dichos(p);if(innerWidth>700)$('gr-q').focus()}}

/* ---------- Diez artistas muy distintos: uno por estilo, de lo más vendido ahora en España en cada uno ---------- */
const ESTILOS=[[21,'rock'],[1121,'rock en español'],[14,'pop'],[1119,'urbano latino'],[18,'hip hop'],[15,'soul y R&B'],[1153,'metal'],[24,'reggae'],[11,'jazz'],[2,'blues'],[6,'country'],[7,'electrónica'],[20,'alternativo'],[1124,'salsa y tropical'],[12,'latino'],[19,'músicas del mundo'],[5,'clásica']];
const TOP=new Map,echa=(L,w)=>{let t=0;const P=L.map(x=>t+=w(x)),r=Math.random()*t;return L[Math.max(0,P.findIndex(q=>q>r))]};
async function deEstilo([id,nom],fuera){if(!TOP.has(id)){const j=await lee(`https://itunes.apple.com/es/rss/topalbums/limit=50/genre=${id}/json`),c={};for(const e of[].concat(j.feed?.entry||[])){const a=String(e['im:artist']?.label||'');if(a&&a.length<60&&!/^vari|,| & .* & /i.test(a))c[a]=(c[a]||0)+1}TOP.set(id,Object.entries(c))}
 /* Con varios álbumes en la lista es más fácil que le suene a alguien. Y si ListenBrainz sabe a quién se parece, sirve para recomendar. */
 let L=TOP.get(id).filter(([a])=>!fuera.has(sinArt(a)));for(let k=0;k<3&&L.length;k++){const x=echa(L,y=>y[1]**2);L=L.filter(y=>y!==x);const a=await artista(x[0]);if(a&&(await parecidos(a)).length>9)return{a:x[0],nom}}return null}
async function cartas(p){const q=++yo,fuera=new Set(p.l.map(x=>sinArt(x.a))),E=ESTILOS.slice().sort(()=>Math.random()-.5),N=10,cola=[];let hechos=0,pide=null,fallo=0;
 const uno=async()=>{while(E.length&&q===yo){try{const x=await deEstilo(E.shift(),fuera);if(x&&!fuera.has(sinArt(x.a))){fuera.add(sinArt(x.a));return x}}catch{fallo++;if(fallo>4)break}}return null};
 const llena=()=>pide||=(async()=>{while(cola.length<3&&hechos+cola.length<N&&q===yo){const x=await uno();if(!x)break;cola.push(x)}})().finally(()=>pide=null);
 const marco=h=>{pon(`${cabeza(p,'n')}<div id="gr-k">${h}</div><div id="gr-d">${dichos(p)}</div><div class="row"><button type="button" class="main" data-ok="1">Listo</button></div>`);yo=q;comun(p,'n')};
 marco('<p class="s">Buscando artistas muy distintos…</p>');
 async function sigue(){callaTrozo();if(hechos>=N)return fin();if(!cola.length){if($('gr-k'))$('gr-k').innerHTML='<p class="s">Buscando otro…</p>';await llena();if(q!==yo)return;if(!cola.length)return fin()}const x=cola.shift();hechos++;llena();
  $('gr-k').innerHTML=`<div class="gr-t"><small>${hechos} de ${N}, ${x.nom}</small><b>${esc(x.a)}</b><button type="button" id="gr-o">${ic('suena')}Oír un trozo</button></div><div class="gr-r"><button type="button" data-r="-1">No me gusta</button><button type="button" data-r="0">Ni idea</button><button type="button" class="main" data-r="1">Me gusta</button></div>`;
  $('gr-o').onclick=async()=>{const b=$('gr-o');motor();b.disabled=true;try{const j=await lee(`https://itunes.apple.com/search?term=${encodeURIComponent(x.a)}&media=music&entity=song&attribute=artistTerm&country=ES&limit=8`),s=(j.results||[]).find(r=>r.previewUrl&&sinArt(r.artistName).includes(sinArt(x.a)));if(!s)throw 0;if(q!==yo)return;await trozo(s.previewUrl,20)}catch{if(q===yo&&$('gr-o')===b)b.textContent='No hay trozo'}if($('gr-o')===b)b.disabled=false};
  document.querySelector('.gr-r').onclick=e=>{const b=e.target.closest('[data-r]');if(!b||b.dataset.ya)return;document.querySelectorAll('.gr-r button').forEach(y=>y.dataset.ya=1);const v=+b.dataset.r;if(v)apunta(p,{a:x.a,t:'',v});$('gr-d').innerHTML=dichos(p);sigue()}}
 const fin=()=>{if($('gr-k'))$('gr-k').innerHTML=`<p>${hechos?si(p).length?'Con esto ya hay por dónde empezar.':'Difícil de contentar. Prueba a escribir algo que le guste.':'No he podido traer artistas ahora. Prueba a escribirlo.'}</p>`};
 sigue()}

/* ---------- El cruce ----------
   Dos artistas se parecen si los escucha la misma gente (ListenBrainz), si comparten parecidos o, a falta de eso, si son del mismo estilo.
   De cada persona cuenta lo más cercano a lo que ha dicho. El grupo mezcla la media con el menos contento, para que no gane lo que solo quiere uno. */
const fic=n=>{const a=MB.a[sinArt(n)];return{n,k:sinArt(n),i:a?.i||'',g:a?.g||''}},LI=new Map;
const vec=x=>{let m=LI.get(x.i);if(!m){m=new Map((MB.s[x.i]?.l||[]).map(z=>[sinArt(z[1]),z[2]]));if(m.size)LI.set(x.i,m)}return m};
function cerca(x,y){if(x.k===y.k)return 1;const A=vec(x),B=vec(y),d=Math.max(A.get(y.k)||0,B.get(x.k)||0);let s=d?.35+.6*Math.sqrt(d):0;if(!s&&A.size&&B.size){let c=0;for(const k of A.keys())if(B.has(k))c++;s=Math.min(.45,.9*c/Math.min(A.size,B.size))}return Math.max(s,x.g&&x.g===y.g?.25:0)}
function encaje(x,P){const r=[];for(const p of P){let m=0,dos=0,de='',mal=0;for(const l of p.si){const s=cerca(x,l);if(s>m){dos=m;m=s;de=l.n}else if(s>dos)dos=s}for(const l of p.no){const s=cerca(x,l);if(s===1)return null;if(s>=.35)mal=Math.max(mal,s)}r.push({n:p.n,v:(m+.15*(1-m)*dos)*(1-.75*mal),de:m>=.35?de:''})}
 const v=r.map(q=>q.v);return{r,v:.55*v.reduce((a,b)=>a+b,0)/v.length+.45*Math.min(...v)}}
async function busca(){const q=++yo;pon('<h1>Buscando</h1><p id="gr-e" role="status">Mirando qué tenéis en común…</p><progress id="gr-p" max="1" value="0"></progress>');yo=q;const va=(t,v)=>{if(q===yo&&$('gr-e')){$('gr-e').textContent=t;$('gr-p').value=v}},vivo=()=>q===yo&&$('gr-e');
 try{const gente=G.filter(p=>si(p).length),todo=[...new Map(gente.flatMap(p=>p.l).map(x=>[sinArt(x.a),x.a])).values()];let k=0,bien=0;
  for(const n of todo){try{const a=await artista(n);if(a){await parecidos(a);bien++}}catch{}if(!vivo())return;va('Mirando a quién se parece lo que os gusta…',.45*++k/todo.length)}
  const P=gente.map(p=>({n:p.n,si:si(p).map(x=>fic(x.a)),no:no(p).map(x=>fic(x.a))}));
  const orden=L=>L.filter(x=>x.e&&x.e.v>.12&&x.e.r.some(p=>p.v>=.3)&&!vistos.has(x.id)).sort((a,b)=>b.e.v-a.e.v);
  /* De la estantería: un disco por artista. */
  const A={};for(const d of todos())if(fisico(d)&&!/[DsM?m]/.test(d.e||'')&&!['Varios','Por identificar','Sin artista'].includes(d.a)&&!/sin título/i.test(d.t))(A[sinArt(d.a)]??=[]).push(d);
  const casa=orden(Object.entries(A).map(([k,L])=>({id:'c'+k,L,e:encaje(fic(L[0].a),P)}))).slice(0,3).map(x=>({...x,d:x.L[Math.floor(Math.random()*x.L.length)]}));
  /* De fuera: lo que ha dicho cada uno y todo lo que se le parece. */
  const C=new Map,mete=(i,n)=>{const k=sinArt(n);if(i&&!A[k]&&!C.has(k)&&!D.vetos['ar-'+i])C.set(k,{id:i,n})};for(const p of P)for(const l of p.si){mete(l.i,l.n);for(const z of MB.s[l.i]?.l||[])mete(z[0],z[1])}
  const mira=x=>({...x,e:encaje({n:x.n,k:sinArt(x.n),i:x.id,g:MB.a[sinArt(x.n)]?.g||''},P)});let F=orden([...C.values()].map(mira)).slice(0,18);
  for(let j=0;j<F.length;j+=3){await Promise.all(F.slice(j,j+3).map(x=>parecidos({i:x.id}).catch(()=>{})));if(!vivo())return;va('Comparando candidatos…',.45+.3*(j+3)/F.length)}
  F=orden(F.map(mira));const fuera=[];for(const x of F.slice(0,9)){if(fuera.length>3)break;va('Eligiendo los discos…',.75+.06*fuera.length);try{const M=(await masOidos(x.id)).filter(r=>!D.vetos[r[0]]).slice(0,3);if(!vivo())return;if(M.length){const r=echa(M,z=>z[3]+1);fuera.push({...x,d:{id:r[0],mbid:r[0],a:x.n,t:r[1],y:r[2]||undefined,g:MB.a[sinArt(x.n)]?.g||'VA',f:'S',ar:x.id}})}}catch{}}
  if(!vivo())return;salen(casa,fuera,bien)}catch{if(vivo())va('No he podido terminar. Vuelve a intentarlo en un rato.',0)}}
const NIV=v=>v>=.6?'le pega':v>=.3?'puede que sí':'a ciegas';
function salen(casa,fuera,bien){const M=new Map([...casa,...fuera].map(x=>[x.id,x]));for(const k of M.keys())vistos.add(k);
 const f=(x,c)=>`<div class="gr-s"><div class="rb-i">${c?`<button type="button" class="mini" data-ver="${esc(x.d.id)}">`:'<span class="mini">'}${funda(x.d)}<span><b>${esc(x.d.t)}</b>${esc(x.d.a)}${x.d.y?', '+esc(x.d.y):''}</span>${c?'</button>':'</span>'}<strong>${Math.round(x.e.v*100)} %</strong></div><ul>${x.e.r.map(p=>`<li><b>${esc(p.n)}</b>: ${NIV(p.v)}${p.de?sinArt(p.de)===sinArt(x.d.a)?', lo ha dicho':`, por ${esc(p.de)}`:''}</li>`).join('')}</ul>${c?'':`<div class="row">${links(x.d)}<button type="button" class="ico" data-g="${esc(x.id)}" aria-label="Guardar ${esc(x.d.t)}">${ic('cora')}</button></div>`}</div>`;
 pon(`<h1>Para todos</h1>${casa.length?`<h2>De tu estantería</h2>${casa.map(x=>f(x,1)).join('')}`:fuera.length&&todos().some(fisico)?'<p class="s">Nada más de tu estantería encaja con lo que habéis dicho.</p>':''}${fuera.length?`<h2>De fuera</h2>${fuera.map(x=>f(x)).join('')}`:''}${M.size?'<p class="s">La fiabilidad mide cuánto se parece a lo que ha dicho cada uno. Con más gustos, afina más.</p>':`<p>${bien?vistos.size?'No quedan más discos que encajen con todos.':'No encuentro nada que encaje con todos. Quitad algún veto o añadid más gustos.':'Las consultas de música no responden ahora. Prueba en un rato.'}</p>`}<div class="row">${M.size?'<button type="button" class="main" data-otra="1">Otra tanda</button>':''}<button type="button" data-lista="1">Cambiar gustos</button></div>`);
 document.querySelector('.gr').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.otra)return busca();if(b.dataset.lista){vistos=new Set;return lista()}if(b.dataset.g){quiero(M.get(b.dataset.g).d);b.disabled=true;b.setAttribute('aria-pressed','true')}}}
