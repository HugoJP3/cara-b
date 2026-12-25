// El globo: emisoras de todo el mundo en directo, con el día y la noche de este momento.
import {$,esc,ls,alm,lee,AJ,D,iso,azar,norm,ic,decir,guardar,borrar,graba,inmersivo,cierraInm,rato0} from '../app.js';
import {subsolar} from './cielo.js';
import {radio,sintoniza,callaRadio,estatica,motor,sabeHLS,apagaEn} from './sonido.js';
import {abreGL,programa,bufer,atri,textura,persp,mm,giroX,giroY,mueve} from './gl.js';

const G=Math.PI/180,lim=(x,a,b)=>Math.min(b,Math.max(a,x));
const v=(la,lo)=>[Math.cos(la*G)*Math.sin(lo*G),Math.sin(la*G),Math.cos(la*G)*Math.cos(lo*G)];
const pais=new Intl.DisplayNames(['es'],{type:'region'}),nomP=c=>{try{return c?pais.of(c):''}catch{return''}};
/* Varias puertas al mismo directorio; si fallan todas, la copia guardada y, por último, la del recolector. */
const PUERTAS=['https://all.api.radio-browser.info','https://de1.api.radio-browser.info','https://fi1.api.radio-browser.info','https://nl1.api.radio-browser.info','https://at1.api.radio-browser.info'];
const Q='/json/stations/search?has_geo_info=true&is_https=true&hidebroken=true&order=clickcount&reverse=true&limit=2200';
export const limpiaRadios=(j,libre)=>{const vis=new Set,o=[];for(const s of j){const u=s.url_resolved||s.url,la=+s.geo_lat,lo=+s.geo_long,n=String(s.name||'').replace(/\s+/g,' ').trim().slice(0,60);const m3=s.hls||/\.m3u8(\?|$)/i.test(u);if(!/^https:\/\//.test(u||'')||m3&&!sabeHLS()||/\.(m3u|pls)(\?|$)/i.test(u)||!n||vis.has(u))continue;const si=Math.abs(la)<85&&Number.isFinite(lo)&&(la||lo);if(!si&&!libre)continue;vis.add(u);o.push([n,u,si?+la.toFixed(2):null,si?+lo.toFixed(2):null,s.countrycode||'',String(s.state||'').slice(0,30),String(s.tags||'').split(',').slice(0,2).join(', ').slice(0,36),s.clickcount|0])}return o.slice(0,1700)};
let L=[];export const emisoras=()=>L;
export async function leeRadios(){const g=await alm.get('radios',null);localStorage.removeItem('cb-radios');if(g?.l?.length)L=g.l;if(g?.k===iso()&&L.length||!AJ.linea&&L.length)return L;
 for(const p of PUERTAS)try{const l=limpiaRadios(await lee(p+Q,15000));if(l.length>200){L=l;alm.set('radios',{k:iso(),l});return L}}catch{}
 if(!L.length)try{L=(await lee('datos/radios.json')).l||[]}catch{}return L}
export const deA=s=>({n:s[0],u:s[1],la:s[2],lo:s[3],c:s[4],p:[s[5],nomP(s[4])].filter(Boolean).join(', '),g:s[6]});
/* Franja donde el sol acaba de asomar: altura entre -4 y 6 grados y subiendo. */
export function amaneciendo(){const s=subsolar(),a=s.lat*G;return L.filter(e=>{const h=((e[3]-s.lon+540)%360-180)*G,al=Math.asin(Math.sin(e[2]*G)*Math.sin(a)+Math.cos(e[2]*G)*Math.cos(a)*Math.cos(h))/G;return al>-4&&al<7&&h<0})}
const solar=lo=>{const n=new Date,m=((n.getUTCHours()*60+n.getUTCMinutes()+lo*4)%1440+1440)%1440;return`${Math.floor(m/60)}:${String(Math.floor(m%60)).padStart(2,'0')}`};

/* ---------- Buscar: primero lo que ya está en el globo y luego el directorio entero ---------- */
const suma=e=>[e[0],e[5],nomP(e[4]),e[6]].join(' ');
function enCasa(q,pa){const T=norm(q).split(' ').filter(Boolean);return L.filter(e=>(!pa||e[4]===pa)&&T.every(t=>norm(suma(e)).includes(t))).sort((a,b)=>b[7]-a[7])}
async function fuera(q,pa){for(const p of PUERTAS)try{const j=await lee(`${p}/json/stations/search?${q?'name='+encodeURIComponent(q)+'&':''}${pa?'countrycode='+pa+'&':''}is_https=true&hidebroken=true&order=clickcount&reverse=true&limit=60`,9000);return limpiaRadios(Array.isArray(j)?j:[],true)}catch{}throw Error('directorio')}
/* Los estilos y países que se ofrecen salen de contar las emisoras que hay hoy. */
const cuenta=(L,f)=>{const m={};for(const e of L)for(const k of f(e))if(k)m[k]=(m[k]||0)+1;return Object.entries(m).sort((a,b)=>b[1]-a[1]).map(x=>x[0])};
let tB=0,vez=0;export function abreBusca(pon){const pa=cuenta(L,e=>[e[4]]).filter(c=>nomP(c)).sort((a,b)=>nomP(a).localeCompare(nomP(b),'es')),es=cuenta(L,e=>e[6].toLowerCase().split(', ')).filter(t=>t.length>2&&t.length<16&&!/^(radio|fm|music|música|musica|www|http)/.test(t)).slice(0,14),rec=ls.get('radiorec',[]);
 inmersivo(`<div class="rb"><h1>Buscar emisora</h1><input id="rb-q" type="search" autocomplete="off" enterkeyhint="search" placeholder="Nombre, ciudad o estilo" aria-label="Buscar emisora"><div class="rb-f"><select id="rb-p" aria-label="País"><option value="">Todo el mundo</option><option value="ES">España</option>${pa.filter(c=>c!=='ES').map(c=>`<option value="${esc(c)}">${esc(nomP(c))}</option>`).join('')}</select></div><div class="chips" id="rb-e">${es.map(t=>`<button type="button" data-et="${esc(t)}">${esc(t)}</button>`).join('')}</div><p class="s" id="rb-n" aria-live="polite"></p><div id="rb-l"></div></div>`,'oscura');
 let M=[];const fav=u=>!!D.emisoras[u],fila=(e,i)=>`<div class="rb-i"><button type="button" class="rb-o" data-i="${i}"><b>${esc(e[0])}</b><small>${esc([e[5],nomP(e[4])].filter(Boolean).join(', ')||'Sin sitio conocido')}${e[6]?'. '+esc(e[6]):''}</small></button><button type="button" class="ico" data-f="${i}" aria-pressed="${fav(e[1])}" aria-label="Guardar ${esc(e[0])}">${ic('cora')}</button></div>`,pinta=(t,l)=>{M=l;$('rb-n').textContent=t;$('rb-l').innerHTML=l.slice(0,80).map(fila).join('')};
 const busca=()=>{const q=$('rb-q').value.trim(),p=$('rb-p').value,yo=++vez;clearTimeout(tB);if(!q&&!p)return pinta(rec.length?'Las últimas que has escuchado':'Las más escuchadas ahora mismo',rec.length?rec:[...L].sort((a,b)=>b[7]-a[7]).slice(0,20));const a=enCasa(q,p);pinta(a.length?`${a.length} en el globo. Buscando más…`:'Buscando en el directorio…',a);
  tB=setTimeout(async()=>{let b=[];try{b=await fuera(q,p)}catch{if(yo===vez&&$('rb-n'))$('rb-n').textContent=a.length?`${a.length} en el globo. El directorio no responde ahora.`:'El directorio no responde ahora.';return}if(yo!==vez||!$('rb-n'))return;const ya=new Set(a.map(e=>e[1])),t=[...a,...b.filter(e=>!ya.has(e[1]))];pinta(t.length?`${t.length} emisoras`:'Ninguna con ese nombre. Prueba solo una parte.',t)},420)};
 $('rb-q').oninput=busca;$('rb-p').onchange=busca;$('rb-e').onclick=e=>{const b=e.target.closest('[data-et]');if(b){$('rb-q').value=b.dataset.et;busca()}};$('rb-l').onclick=e=>{const o=e.target.closest('[data-i]'),f=e.target.closest('[data-f]');if(o){motor();const x=M[+o.dataset.i];cierraInm();pon(x)}else if(f){const x=M[+f.dataset.f];guarda(x);f.setAttribute('aria-pressed',fav(x[1]))}};busca();if(innerWidth>700)$('rb-q').focus()}
const guarda=e=>D.emisoras[e[1]]?borrar('emisoras',e[1]):guardar('emisoras',e[1],{e,en:Date.now()});
{const v=ls.get('radiofav',null);if(v?.length&&!Object.keys(D.emisoras).length){const o={};v.forEach((e,i)=>o[e[1]]={e,en:Date.now()-i});if(graba('d-emisoras',o))D.emisoras=o}localStorage.removeItem('cb-radiofav')}

let api=null,abriendo=null;
export const abreRadio=()=>{if(abriendo){abriendo.then(a=>a?.activa(true));return abriendo}return abriendo=monta().catch(e=>{abriendo=null;throw e})};
const VERT='attribute vec2 p;varying vec2 q;void main(){q=p;gl_Position=vec4(p,0.,1.);}',GLOBO=`uniform sampler2D m;uniform vec3 s;uniform mat3 r;uniform vec2 t;uniform float d;varying vec2 q;
void main(){vec3 e=normalize(vec3(q*t,-1.));float b=-e.z*d,h=b*b-d*d+1.;
 if(h<0.){float c=sqrt(max(d*d-b*b,1.))-1.,a=exp(-c*13.)*.62;gl_FragColor=vec4(vec3(.28,.52,1.)*a,a);return;}
 vec3 n=vec3(0.,0.,d)+e*(b-sqrt(h)),g=r*n;vec2 u=vec2(atan(g.x,g.z)*.15915494+.5,.5-asin(clamp(g.y,-1.,1.))*.31830989);
 float l=texture2D(m,u).r,k=.0011,co=abs(texture2D(m,u+vec2(k,0.)).r-l)+abs(texture2D(m,u+vec2(0.,k*2.)).r-l),z=dot(g,s),D=smoothstep(-.14,.2,z),au=exp(-pow(z*8.,2.));vec2 f=abs(fract(u*vec2(36.,18.)+.5)-.5);float re=max(smoothstep(.02,.0,f.x),smoothstep(.02,.0,f.y));
 vec3 mar=mix(vec3(.02,.04,.11),vec3(.055,.36,.56),D),ti=mix(vec3(.075,.085,.19),mix(vec3(.93,.82,.6),vec3(.55,.66,.42),smoothstep(.15,.75,abs(g.y-.12)*1.4)),D),c=mix(mar,ti,smoothstep(.35,.65,l));
 c+=min(co,1.)*mix(vec3(.12,.18,.42),vec3(.25,.22,.15),D)*.5+vec3(1.,.42,.16)*au*(.34+.2*l)+re*.03;float fr=pow(1.-max(dot(n,-e),0.),3.);c+=vec3(.25,.55,1.)*fr*(.25+.6*D);
 gl_FragColor=vec4(c,1.)*smoothstep(0.,.012,h);}`,
PV='attribute vec3 o;attribute float k;uniform mat4 mv,pr;uniform vec3 s;uniform float d,z;varying float n;void main(){vec4 p=mv*vec4(o*1.004,1.);n=1.-smoothstep(-.1,.2,dot(o,s));vec3 c=p.xyz+vec3(0.,0.,z);gl_Position=c.z<1./z+.01?vec4(2.,2.,2.,1.):pr*p;gl_PointSize=k*2.1*d*(3.4/-p.z);}',PF='varying float n;void main(){float r=length(gl_PointCoord-.5)*2.;vec3 c=mix(vec3(.72,.12,.08),vec3(1.,.83,.45),n);float a=mix(smoothstep(1.,.5,r)*.85,exp(-r*r*3.5),n);gl_FragColor=vec4(c*a,a);}';
async function monta(){$('r-n').textContent='Buscando emisoras…';const cv=$('globo'),aro=$('r-aro');let gl;try{gl=abreGL(cv)}catch{}
 const FOV=34*G,TF=Math.tan(FOV/2);let P1,P2,qb,tx,pb,np=0,cerca=null,la=38,lo=-.5,vla=0,vlo=0,zoom=1,destino=null,mano=null,quieto=9,W=1,H=1,dpr=Math.min(devicePixelRatio||1,1.5),pos=[],pide=0,vivo=false,ant=0,tocado=false,prev='';const ded=new Map;
 if(gl){const im=await new Promise(r=>{const i=new Image;i.onload=()=>r(i);i.onerror=()=>r(null);i.src='fijo/tierra.webp'});P1=programa(gl,VERT,GLOBO);P2=programa(gl,PV,PF);qb=bufer(gl,new Float32Array([-1,-1,3,-1,-1,3]));if(im)tx=textura(gl,im,{repite:1});cv.addEventListener('webglcontextlost',e=>{e.preventDefault();abriendo=null;gl=null})}
 const dist=()=>{const as=W/H,d=as<1?1.28/TF/as:1.32/TF;return Math.max(1.35,1+(d-1)/zoom**1.15)};
 function puntos(){pos=L.map(e=>v(e[2]??0,e[3]??0));if(!gl)return;const a=new Float32Array(L.length*4);let n=0;L.forEach((e,i)=>{if(e[2]==null)return;a.set(pos[i],n*4);a[n*4+3]=1+Math.min(2.2,Math.log10(1+e[7])*.7);n++});np=n;if(pb)gl.deleteBuffer(pb);pb=bufer(gl,a.subarray(0,n*4));toca()}
 const toca=()=>{if(!pide&&vivo)pide=requestAnimationFrame(bucle)};
 function pinta(){const z=dist();if(gl){gl.viewport(0,0,cv.width,cv.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);const s=subsolar(),S=v(s.lat,s.lon),R=mm(giroX(la*G),giroY(-lo*G)),as=W/H;
   if(tx){gl.useProgram(P1.p);atri(gl,P1,'p',qb,2);gl.uniform1i(P1.u.m,0);gl.bindTexture(gl.TEXTURE_2D,tx);gl.uniform3fv(P1.u.s,S);gl.uniformMatrix3fv(P1.u.r,false,[R[0],R[4],R[8],R[1],R[5],R[9],R[2],R[6],R[10]]);gl.uniform2f(P1.u.t,TF*as,TF);gl.uniform1f(P1.u.d,z);gl.drawArrays(gl.TRIANGLES,0,3)}
   if(np){gl.useProgram(P2.p);atri(gl,P2,'o',pb,3,16,0);atri(gl,P2,'k',pb,1,16,12);gl.uniformMatrix4fv(P2.u.mv,false,mm(mueve(0,0,-z),R));gl.uniformMatrix4fv(P2.u.pr,false,persp(FOV,as,.1,50));gl.uniform3fv(P2.u.s,S);gl.uniform1f(P2.u.d,dpr);gl.uniform1f(P2.u.z,z);gl.drawArrays(gl.POINTS,0,np)}}
  // La emisora que suena lleva un aro animado por CSS: el globo puede quedarse quieto
  const e=cerca;let vi=false;if(e&&e[2]!=null&&radio.act){const p=v(e[2],e[3]),c=mm(giroX(la*G),giroY(-lo*G)),x=c[0]*p[0]+c[4]*p[1]+c[8]*p[2],y=c[1]*p[0]+c[5]*p[1]+c[9]*p[2],w=c[2]*p[0]+c[6]*p[1]+c[10]*p[2];if(w>1/z){vi=true;const f=H/2/TF/(z-w);aro.style.transform=`translate(${(W/2+x*f).toFixed(1)}px,${(H/2-y*f).toFixed(1)}px)`}}aro.hidden=!vi}
 const mide=()=>{const r=cv.getBoundingClientRect();if(!r.width)return;W=r.width;H=r.height;cv.width=W*dpr;cv.height=H*dpr;toca()};new ResizeObserver(mide).observe(cv);
 const ve=(a,b,suelta)=>{destino={la:a,lo:b,suelta};vla=vlo=0;toca()};
 cv.addEventListener('pointerdown',e=>{motor();cv.setPointerCapture(e.pointerId);ded.set(e.pointerId,[e.clientX,e.clientY]);destino=null;mano={t:performance.now()};vla=vlo=0;tocado=true;toca()});
 cv.addEventListener('pointermove',e=>{const d=ded.get(e.pointerId);if(!d)return;if(ded.size===2){const[a,b]=[...ded.values()],o=Math.hypot(a[0]-b[0],a[1]-b[1]);ded.set(e.pointerId,[e.clientX,e.clientY]);const[p,q]=[...ded.values()];zoom=lim(zoom*Math.hypot(p[0]-q[0],p[1]-q[1])/o,.8,6);return toca()}
  const f=62/Math.min(W,H)/zoom,dx=(e.clientX-d[0])*f,dy=(e.clientY-d[1])*f;lo-=dx/Math.max(.35,Math.cos(la*G));la=lim(la+dy,-80,80);const n=performance.now(),dt=Math.max(8,n-mano.t)/1000;vlo=-dx/dt*.5;vla=dy/dt*.5;mano.t=n;ded.set(e.pointerId,[e.clientX,e.clientY]);quieto=0;toca()});
 const sube=e=>{ded.delete(e.pointerId);if(!ded.size){if(mano&&performance.now()-mano.t>90)vla=vlo=0;mano=null}toca()};cv.addEventListener('pointerup',sube);cv.addEventListener('pointercancel',sube);cv.addEventListener('wheel',e=>{e.preventDefault();zoom=lim(zoom*(e.deltaY<0?1.12:.89),.8,6);toca()},{passive:false});
 const fav=()=>Object.values(D.emisoras).filter(x=>Array.isArray(x?.e)).sort((a,b)=>b.en-a.en).map(x=>x.e);let malas=new Set,ultF=0;
 function pon(x){cerca=x;const e=deA(x);ficha(e);const r=ls.get('radiorec',[]).filter(q=>q[1]!==x[1]);ls.set('radiorec',[x,...r].slice(0,14));sintoniza(e,()=>{malas.add(x[1]);if(++ultF<6&&!x.elegida)otraCerca();else{callaRadio();ficha(e,'No responde ahora mismo.');ultF=0}});toca()}
 function busca(){const c=v(la,lo);let m=-1,md=9;for(let i=0;i<pos.length;i++){if(L[i][2]==null||malas.has(L[i][1]))continue;const p=pos[i],d=Math.hypot(p[0]-c[0],p[1]-c[1],p[2]-c[2])-Math.min(.012,L[i][7]*4e-6);if(d<md){md=d;m=i}}return md<.2/zoom**.6?m:-1}
 function otraCerca(){const i=busca();if(i>=0)pon(L[i])}
 function ficha(e,x){$('r-n').textContent=e.n;$('r-p').textContent=x||[e.p,e.g].filter(Boolean).join('. ');$('r-h').textContent=e.lo==null?'':`Allí el sol marca las ${solar(e.lo)}`;$('r-fav').setAttribute('aria-pressed',!!D.emisoras[e.u]);$('r-fav').disabled=false;favs()}
 const favs=()=>{const F=fav();$('r-favs').html=F.map((e,i)=>`<button type="button" data-rfav="${i}">${esc(e[0])}</button>`).join('');$('r-favs').hidden=!F.length};
 const salta=e=>{malas.delete(e[1]);if(e[2]==null){const P=L.filter(q=>q[4]===e[4]&&q[2]!=null);if(P.length){const m=P.reduce((s,q)=>[s[0]+q[2]/P.length,s[1]+q[3]/P.length],[0,0]);ve(m[0],m[1])}return pon(e)}if(!L.some(q=>q[1]===e[1])){L.push(e);puntos()}ve(e[2],e[3],e)};
 const azarL=l=>l[Math.random()*l.length|0];$('v-radio').addEventListener('click',ev=>{const b=ev.target.closest('button');if(!b)return;motor();
  if(b.id==='r-bus')abreBusca(salta);if(b.id==='r-azar')L.length&&salta(azarL(L.filter(e=>e[2]!=null)));if(b.id==='r-sol'){const a=amaneciendo();a.length?salta(azarL(a)):decir('Ahora mismo amanece en mitad del océano.')}if(b.id==='r-casa'){zoom=2.2;const c=L.filter(e=>e[4]==='ES'&&e[2]!=null&&Math.hypot(e[2]-38.4,e[3]+.45)<1.6);c.length?salta(azarL(c)):ve(38.4,-.45)}
  if(b.id==='r-para')radio.act?callaRadio():cerca?pon(cerca):otraCerca();if(b.id==='r-fav'&&cerca){guarda(cerca);ficha(deA(cerca))}if(b.dataset.rfav)salta(fav()[+b.dataset.rfav])});
 $('r-dor').onchange=e=>{apagaEn(+e.target.value);decir(+e.target.value?`Se apagará sola en ${e.target.value} minutos.`:'Ya no se apaga sola.')};
 addEventListener('suena',()=>{$('r-para').html=ic(radio.act?'para':'suena')+(radio.act?radio.ok?'Parar':'Sintonizando':'Escuchar');if(radio.ok)ultF=0;if(!radio.fin&&+$('r-dor').value)$('r-dor').value='0';toca()});
 function paso(dt){let mov=!!mano;if(destino){mov=true;const k=Math.min(1,dt*3.4),dl=((destino.lo-lo+540)%360+360)%360-180;la+=(destino.la-la)*k;lo+=dl*k;if(Math.abs(dl)+Math.abs(destino.la-la)<.25){const s=destino.suelta;la=destino.la;lo=destino.lo;destino=null;quieto=9;if(s)pon(s)}}
  else if(!mano){const f=Math.exp(-dt*3.2);lo+=vlo*dt;la=lim(la+vla*dt,-80,80);vlo*=f;vla*=f;if(Math.abs(vlo)+Math.abs(vla)<1.2){quieto+=dt;vlo=vla=0}else{quieto=0;mov=true}if(quieto<1)mov=true;if(quieto>.12&&quieto<1&&L.length&&tocado){quieto=9;const i=busca();if(i>=0){if(L[i]!==cerca||!radio.act)pon(L[i])}else{callaRadio();cerca=null;$('r-n').textContent='Solo mar y ruido';$('r-p').textContent='Gira hasta una luz.';$('r-h').textContent=''}}}
  else if(radio.act&&Math.abs(vlo)+Math.abs(vla)>14)estatica(.08);lo=((lo+180)%360+360)%360-180;return mov}
 const bucle=t=>{pide=0;if(!vivo)return;const dt=Math.min(.05,ant?(t-ant)/1000:.016);ant=t;const m=paso(dt);pinta();if(m)toca();else ant=0};
 const reloj=setInterval(()=>toca(),6e4);
 api={activa(x){if(x===vivo)return;vivo=x;if(x){ant=0;mide();toca();favs()}},ve,salta,amanece(){const a=amaneciendo();if(a.length)salta(a[Math.floor(azar(iso()+'sol')*a.length)])},cv,estado:()=>({la,lo,n:L.length,quieto,pide})};
 mide();favs();api.activa(location.hash==='#radio');await leeRadios();if(L.length){puntos();if(!radio.act){$('r-n').textContent=`${L.length} emisoras encendidas`;$('r-p').textContent='Gira el globo y suelta sobre una luz, o busca una por su nombre.'}}else $('r-n').textContent='El directorio de emisoras no responde ahora.';return api}
