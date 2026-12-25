// El móvil de pie en la mesa. Estudiar por caras: la aguja tarda en cruzar el disco lo que dura el rato de estudio;
// al llegar al final se le da la vuelta y toca descansar. Y un reloj en el que la aguja recorre el día.
import {$,esc,ls,D,iso,mas,fl,fch,uno,todos,fisico,hash,azar,PAL,funda,ic,plural,coma,guardar,repinta,decir,inmersivo,salidas,planes,calma} from '../app.js';
import {ahora} from './cielo.js';
import {resumen} from './parte.js';
import {motor,radio,sintoniza,callaRadio,suenaMar,crujido,tocaNotas,plato,callaTrozo} from './sonido.js';
const RAYA=[.93,.37],PX=1.02,PY=-.98,DP=Math.hypot(PX,PY),LB=1.22,base=Math.atan2(-PY,-PX);
const giro=k=>{const r=RAYA[0]+(RAYA[1]-RAYA[0])*k;return(base-Math.acos((DP*DP+LB*LB-r*r)/(2*DP*LB)))*180/Math.PI};
const hoyN=()=>D.caras[iso()]?.n||0,hhmm=d=>`${d.getHours()}:${String(d.getMinutes()).padStart(2,'0')}`;
let E=null,vivo=0,luz=null,paraS=null,tM=0;
const recuerda=()=>ls.set('mesa',E&&{modo:E.modo,min:E.min,fin:E.fin,queda:E.queda,son:E.son,cara:E.cara});
const despierta=()=>{navigator.wakeLock?.request('screen').then(l=>{luz=l}).catch(()=>{})};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&$('mesa')){despierta();late()}});

/* ---------- El disco: se pinta una vez; al estudiar solo gira la galleta y avanza el brazo ---------- */
function vinilo(c,sem){const S=900,x=c.getContext('2d');c.width=c.height=S;x.translate(S/2,S/2);const R=S/2;x.fillStyle='#0a0a0e';x.beginPath();x.arc(0,0,R*.997,0,7);x.fill();
 const cortes=[];let r=RAYA[0];while(r>RAYA[1]+.1){r-=.07+azar(sem+r)*.09;cortes.push(r)}
 for(let r=R*.965;r>R*.345;r-=1.35){const k=r/R,h=azar(sem+(r*10|0)),pausa=cortes.some(q=>Math.abs(q-k)<.0045);x.strokeStyle=pausa?'#050507':`rgba(255,255,255,${.022+h*.045})`;x.lineWidth=pausa?3:1;x.beginPath();x.arc(0,0,r,0,7);x.stroke()}
 const g=x.createConicGradient?.(.62,0,0);if(g){for(const[k,o]of[[0,0],[.07,.17],[.15,0],[.5,0],[.575,.13],[.66,0],[1,0]])g.addColorStop(k,`rgba(255,255,255,${o})`);x.fillStyle=g;x.beginPath();x.arc(0,0,R*.97,0,7);x.arc(0,0,R*.34,0,7,true);x.fill()}
 x.strokeStyle='#ffffff30';x.lineWidth=2;x.beginPath();x.arc(0,0,R*.99,0,7);x.stroke()}
const BRAZO='<svg id="me-b" viewBox="-30 -14 152 28" aria-hidden="true"><defs><linearGradient id="me-lin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbf6ea"/><stop offset=".5" stop-color="#bfb7a6"/><stop offset="1" stop-color="#6d675c"/></linearGradient></defs><g stroke="none"><rect x="-27" y="-6.500" width="17" height="13" rx="3" fill="#2d2c35"/><rect x="-25" y="-5" width="13" height="2.500" rx="1.200" fill="#ffffff2e"/><path d="M-12 -1.700H92l8 3.500v3.500l-9-3.600H-12z" fill="url(#me-lin)"/><path d="M97 -1.500l19 5.500-2.500 9-19-5.500z" fill="#1c1b22"/><path d="M108 4.500l8.500 2.500-1.700 6-8.500-2.500z" fill="#ffb52e"/><circle r="10.500" fill="#3a3843"/><circle r="6.500" fill="url(#me-lin)"/><circle r="2.500" fill="#2d2c35"/></g></svg>';
const discoHoy=()=>{const id=salidas()[iso()]?.[0];return id&&uno(id)||todos().find(fisico)||null};

/* Los mandos se esconden solos; al tocar vuelven un rato. */
const asoma=()=>{clearTimeout(tM);$('mesa')?.classList.add('mando');tM=setTimeout(()=>$('mesa')?.classList.remove('mando'),6000)};

/* ---------- Pantalla ---------- */
const SON={nada:'Silencio',mar:'El mar',cruj:'Vinilo',radio:'Radio'};
export function abreMesa(){motor();const g=ls.get('mesa',null),d=discoHoy();E={modo:'listo',min:25,fin:0,queda:0,son:radio.act?'radio':'mar',cara:hoyN()+1,...(g||{})};if(radio.act)E.son='radio';if(E.modo==='reloj')E.modo='listo';
 if(E.modo==='cara'&&E.fin&&Date.now()-E.fin>36e5){E.modo='listo';E.fin=0;E.queda=0}
 inmersivo(`<div class="mesa" id="mesa"><div class="me-t"><div class="me-d" id="me-d"><canvas id="me-c" aria-hidden="true"></canvas><svg id="me-s" viewBox="-1 -1 2 2" aria-hidden="true"><circle r=".5" id="me-r"/><circle r=".5" id="me-q"/></svg><div id="me-g">${d?funda(d):''}<i></i></div><u></u>${BRAZO}</div></div><div class="me-x"><p id="me-l"></p><div id="me-n" role="timer"></div><p id="me-p" class="s"></p><div id="me-m"></div></div></div>`,'sinborde mesa0s',cierra);
 vinilo($('me-c'),d?String(d.id):'x');$('mesa').onclick=e=>{if(e.target.closest('button'))return;const m=$('mesa').classList;m.contains('mando')?m.remove('mando'):asoma()};E.d=d;pinta();clearInterval(vivo);vivo=setInterval(late,500);late();if(E.modo==='cara'||E.modo==='pausa'&&E.fin)despierta()}
function cierra(){clearInterval(vivo);calla();luz?.release().catch(()=>{});luz=null;if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});recuerda();repinta()}
const calla=()=>{paraS?.();paraS=null};
function suena(){calla();if(E.son!=='radio'&&radio.act)callaRadio();plato.corta();callaTrozo();if(E.son==='mar'){const m=ahora().m;paraS=suenaMar(m?.wave_height??.6,m?.wave_period||6)}else if(E.son==='cruj'){crujido(.75);paraS=()=>crujido(0)}else if(E.son==='radio'&&!radio.act){const e=Object.values(D.emisoras)[0]?.e||ls.get('radiorec',[])[0];if(e)sintoniza({n:e[0],u:e[1],la:e[2],lo:e[3],c:e[4],p:e[5]||'',g:e[6]},()=>decir('Esa emisora no responde. Elige otra en Radio.'));else decir('Elige antes una emisora en Radio y vuelve.')}}
const gong=b=>{tocaNotas((b?[[0,392],[.22,523.250],[.44,659.250],[.66,783.990]]:[[0,196],[.02,392],[.5,293.660],[1,392]]).map(([t,f])=>({t,f,d:2.6,v:.16,o:'sine'})));navigator.vibrate?.(b?[80,80,80]:[200,90,200,90,420])};
function pinta(){const m=$('me-m');if(!m)return;const M=$('mesa'),va=E.fin>0,r=E.modo==='reloj';M.className=`mesa ${M.classList.contains('mando')?'mando':''} ${E.modo} ${va||r?'anda':''} ${calma()?'quieta':''}`;$('me-g').className=E.modo==='pausa'?'b':'';
 const sem=[...Array(7)].map((_,i)=>mas(iso(),i-6)),mx=Math.max(50,...sem.map(f=>D.caras[f]?.m||0)),tot=sem.reduce((a,f)=>a+(D.caras[f]?.n||0),0),seg=(k,L,v)=>`<div class="segmento" role="group" data-g="${k}">${L.map(([a,b])=>`<button type="button" data-o="${a}" aria-pressed="${a==v}">${b}</button>`).join('')}</div>`;
 m.innerHTML=E.modo==='listo'?`${seg('min',[[15,'15 min'],[25,'25 min'],[50,'50 min']],E.min)}${seg('son',Object.entries(SON),E.son)}<div class="row centro"><button type="button" class="main gordo2" data-h="va">${ic('suena')}Bajar la aguja</button><button type="button" data-h="reloj">Solo el reloj</button></div>${tot?`<div class="me-w" role="img" aria-label="${tot} caras en siete días">${sem.map(f=>`<span><i style="height:${Math.round((D.caras[f]?.m||0)/mx*100)}%"></i><small>${fl(f,{weekday:'narrow'})}</small></span>`).join('')}</div><p class="s">${plural(tot,'cara','caras')} en los últimos siete días.</p>`:''}`
 :r?`${seg('son',Object.entries(SON),E.son)}<div class="row centro"><button type="button" data-h="fuera">Salir del reloj</button></div>`
 :`<div class="row centro"><button type="button" class="main" data-h="${va?'para':'va'}">${ic(va?'para':'suena')}${va?'Parar un momento':E.modo==='pausa'?'Empezar otra cara':'Seguir'}</button><button type="button" data-h="deja">${E.modo==='pausa'?'Dejarlo por hoy':'Levantar la aguja'}</button></div>${seg('son',Object.entries(SON),E.son)}`;
 m.onclick=e=>{const b=e.target.closest('button');if(!b)return;const s=b.parentElement.dataset.g;if(s){E[s]=s==='min'?+b.dataset.o:b.dataset.o;if(s==='son'&&(E.fin||r)){suena();asoma()}recuerda();return pinta()}hace(b.dataset.h)};escribe()}
function hace(h){motor();const t=Date.now();if(h==='va'){if(E.modo==='pausa'||E.modo==='listo'){E.modo='cara';E.cara=hoyN()+1;E.queda=E.min*6e4}E.fin=t+E.queda;suena();despierta();if(!document.fullscreenElement)document.documentElement.requestFullscreen?.({navigationUI:'hide'}).catch(()=>{})}
 if(h==='para'){E.queda=Math.max(0,E.fin-t);E.fin=0;calla()}if(h==='deja'){E.modo='listo';E.fin=E.queda=0;calla()}if(h==='reloj'){E.modo='reloj';despierta();suena();if(!document.fullscreenElement)document.documentElement.requestFullscreen?.({navigationUI:'hide'}).catch(()=>{})}if(h==='fuera'){E.modo='listo';calla()}
 $('mesa').classList.remove('mando');recuerda();pinta();late()}
/* Se acaba una cara: se apunta, suena el gong, el disco se da la vuelta y empieza el descanso. */
function acaba(){if(E.modo==='cara'){const h=iso(new Date(E.fin)),x=D.caras[h]||{n:0,m:0};guardar('caras',h,{n:x.n+1,m:x.m+E.min,en:h});calla();gong(0);const n=x.n+1;E.modo='pausa';E.larga=n%4===0;E.queda=(E.larga?15:5)*6e4;const fin=E.fin+E.queda;E.fin=fin>Date.now()?fin:0;if(!E.fin)E.queda=0;$('me-d').animate?.([{transform:'rotateY(0)'},{transform:'rotateY(90deg) scale(1.04)',offset:.5},{transform:'rotateY(0)'}],{duration:calma()?1:1100,easing:'cubic-bezier(.5,0,.3,1)'})}
 else{E.fin=0;E.queda=0;gong(1)}recuerda();pinta()}
const cifras=t=>`<span>${[...t].map(c=>c===':'?'<b>:</b>':`<i>${c}</i>`).join('')}</span>`;let ult='';
function late(){if(!$('mesa'))return clearInterval(vivo);if(E.fin&&Date.now()>=E.fin)acaba();const n=new Date,r=E.modo==='reloj',tot=E.modo==='pausa'?(E.larga?15:5)*6e4:E.min*6e4,q=E.fin?E.fin-Date.now():E.queda||(E.modo==='listo'?tot:0),s=Math.max(0,Math.ceil(q/1000)),k=r?(n.getHours()*60+n.getMinutes())/1440:E.modo==='listo'?0:1-Math.min(1,q/tot);
 const t=r?hhmm(n):`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;if(t!==ult||!$('me-n').firstChild){ult=t;$('me-n').innerHTML=cifras(t);$('me-n').setAttribute('aria-label',r?`Son las ${t}`:`Quedan ${Math.ceil(s/60)} minutos`)}
 $('me-b').style.rotate=(E.modo==='listo'&&!r?giro(0)-13:giro(k)).toFixed(3)+'deg';const r0=.965,r1=RAYA[0]+(RAYA[1]-RAYA[0])*k,c=$('me-r');c.setAttribute('r',((r0+r1)/2).toFixed(4));c.setAttribute('stroke-width',Math.max(0,r0-r1).toFixed(4));$('me-q').setAttribute('r',r1.toFixed(4));
 /* Se mueve unos puntos cada minuto para no dejar marca en la pantalla. */
 if(r||E.fin){const a=n.getHours()*60+n.getMinutes();$('mesa').style.translate=`${(Math.sin(a*.7)*5).toFixed(1)}px ${(Math.cos(a*.9)*5).toFixed(1)}px`}else $('mesa').style.translate='';if(n.getSeconds()===0||r)escribe()}
function escribe(){const L=$('me-l'),P=$('me-p');if(!L)return;const d=E.d,n=new Date;let a='',b='';
 if(E.modo==='reloj'){a=n.toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long'}).replace(/^./,c=>c.toUpperCase());const p=planes().find(p=>(p.f===iso()||p.f===mas(iso(),1))&&D.marcas[p.id]?.v==='si');b=[resumen(),p?`${p.f===iso()?'Hoy':'Mañana'}: ${p.t}${p.h?`, ${p.h}`:''}`:''].filter(Boolean).join('. ')}
 else if(E.modo==='cara'){a=E.fin?`Cara ${E.cara} de hoy`:'En pausa';b=E.fin?`Se acaba a las ${hhmm(new Date(E.fin))}`:'La aguja espera donde la dejaste.'}
 else if(E.modo==='pausa'){a=E.fin?'Cara B: a descansar':'Se acabó el descanso';b=E.fin?(E.larga?'Llevas cuatro caras seguidas: descanso largo.':'Levántate, bebe agua, mira lejos.'):`Hoy llevas ${plural(hoyN(),'cara','caras')}.`}
 else{a='Estudiar por caras';b=d?`En el plato, ${d.t}, de ${d.a}.`:''}
 if(L.textContent!==a)L.textContent=a;if(P.textContent!==b)P.textContent=b}
