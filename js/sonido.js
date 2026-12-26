// Todo lo que suena: fragmentos de 30 s de Apple Music, el crujido del vinilo, la radio y el mar.
// La música va por <audio>, que la lee según suena: no se descomprime entera en memoria.
import {lee,AJ,IT,luego,sinArt,norm,tituloLimpio,claveR,todos,F} from '../app.js';

/* ---------- Buscar cada disco en el catálogo público de iTunes (sin clave) ---------- */
const guarda=()=>luego('itunes',()=>IT);
const PRE='https://is1-ssl.mzstatic.com/image/thumb/',corta=u=>String(u||'').replace(/^https:\/\/is\d-ssl\.mzstatic\.com\/image\/thumb\//,'').replace(/\/\d+x\d+bb\.\w+$/,'');
export const arte=(d,n=300)=>{const x=IT.r[claveR(d)];return x&&x[1]&&AJ.linea&&/^[\w./%-]+$/.test(x[1])?`${PRE}${x[1]}/${n}x${n}bb.jpg`:''};
const deApple=u=>/^https:\/\/[\w-]+\.itunes\.apple\.com\//.test(u||'')?u:'';
/* Apple deja unas veinte consultas por minuto: hay una hucha que se rellena sola y lo que se está viendo va delante. */
let hucha=14,pausa=0;const fila=[];let corre=false;setInterval(()=>{if(hucha<14)hucha++;fila.length&&!corre&&tira()},3200);
const api=(ruta,prisa)=>new Promise((ok,ko)=>{const x={ruta,prisa:+prisa||0,ok,ko};const i=fila.findIndex(y=>y.prisa<x.prisa);i<0?fila.push(x):fila.splice(i,0,x);tira()});
async function tira(){if(corre)return;corre=true;while(fila.length){const x=fila[0];if(!AJ.linea||Date.now()<pausa&&x.prisa<2){fila.shift();x.ko(Error('pausa'));continue}if(hucha<=0||hucha<4&&!x.prisa)break;fila.shift();hucha--;try{x.ok(await lee('https://itunes.apple.com/'+x.ruta))}catch(e){if(/403|429/.test(e.message)){pausa=Date.now()+9e4;hucha=0}x.ko(e)}}corre=false}
const pelado=t=>norm(tituloLimpio(String(t).replace(/\[.*?\]/g,' ').replace(/ - (EP|Single)$/i,'')));
function casa(d,L){const t=norm(tituloLimpio(d.t)),a=sinArt(d.a);let m=null;for(const x of L){const n=pelado(x.collectionName),b=sinArt(x.artistName);if(!(b===a||b.includes(a)||a.includes(b)&&b.length>3))continue;const p=n===t?4:n.startsWith(t+' ')||t.startsWith(n+' ')&&n.length>4?2.5:t.length>5&&n.includes(t)?1.5:0,s=p-(/deluxe|remix|live|karaoke|tribut/i.test(x.collectionName)&&!/live|directo/i.test(d.t)?.4:0)-Math.abs(x.collectionName.length-d.t.length)/300;if(p&&(!m||s>m.s))m={s,x}}return m?.x}
const NADIE=['Varios','Por identificar','Sin artista'],pide=new Map;
/* Una petición por artista resuelve todos sus discos de golpe. */
export function busca(d,prisa=0){const k=claveR(d)+(prisa?'!':'');if(!pide.has(k))pide.set(k,busca1(d,prisa).finally(()=>pide.delete(k)));return pide.get(k)}
async function busca1(d,prisa){const k=claveR(d);if(IT.r[k]!==undefined&&!(IT.r[k]===0&&prisa&&!IT.f?.[k]))return IT.r[k];if(NADIE.includes(d.a)||F(d,'?')){IT.r[k]=0;return 0}
 const a=sinArt(d.a),suyos=todos().filter(x=>sinArt(x.a)===a);if(!suyos.some(x=>claveR(x)===k))suyos.push(d);
 if(!IT.a[a]||IT.r[k]===undefined&&!d.mio&&IT.a[a]===-1){const j=await api(`search?term=${encodeURIComponent(d.a)}&media=music&entity=album&attribute=artistTerm&country=ES&limit=200`,prisa),L=j.results||[];const id=L.find(x=>sinArt(x.artistName)===a)?.artistId||0;IT.a[a]=id||-1;
  for(const x of suyos){const c=claveR(x),m=casa(x,L);IT.r[c]=m?[m.collectionId,corta(m.artworkUrl100)]:IT.r[c]||0}guarda()}
 if(!IT.r[k]&&prisa){const j=await api(`search?term=${encodeURIComponent(tituloLimpio(d.t)+' '+d.a)}&media=music&entity=album&country=ES&limit=25`,prisa),m=casa(d,j.results||[]);IT.r[k]=m?[m.collectionId,corta(m.artworkUrl100)]:0;(IT.f??={})[k]=1;guarda()}
 return IT.r[k]??0}
const PIS=new Map;
/* Canciones del disco con fragmento. Si el disco no está, las más conocidas del artista, y se dice. */
export async function pistas(d){const k=claveR(d);if(PIS.has(k))return PIS.get(k);const x=await busca(d,2);let suyo=true,j=null;/* n: todas las canciones, para las letras; l: las que tienen fragmento */if(x)j=await api(`lookup?id=${x[0]}&entity=song&country=ES&limit=60`,2);
 let L=(j?.results||[]).filter(s=>deApple(s.previewUrl));if(!L.length){suyo=false;const id=IT.a[sinArt(d.a)];if(id>0)L=((await api(`lookup?id=${id}&entity=song&country=ES&limit=9`,2)).results||[]).filter(s=>deApple(s.previewUrl))}
 const nom=(j?.results||[]).filter(s=>s.trackName).sort((a,b)=>a.discNumber-b.discNumber||a.trackNumber-b.trackNumber),o={suyo,n:(suyo||!L.length?nom:L).map(s=>({t:s.trackName,a:s.artistName||'',ms:s.trackTimeMillis||0})),u:(j?.results||[]).find(s=>s.collectionViewUrl)?.collectionViewUrl||L[0]?.collectionViewUrl||'',l:L.sort((a,b)=>suyo?(a.discNumber-b.discNumber||a.trackNumber-b.trackNumber):0).slice(0,14).map(s=>({t:s.trackName,p:s.previewUrl,ms:s.trackTimeMillis||0}))};
 PIS.set(k,o);if(PIS.size>40)PIS.delete(PIS.keys().next().value);return o}

/* ---------- Efectos: un motor de audio pequeño que se duerme cuando calla ---------- */
let ctx,sal,tD=0;
export function motor(){if(!ctx){ctx=new(window.AudioContext||window.webkitAudioContext)({latencyHint:'balanced'});sal=ctx.createGain();sal.connect(ctx.destination)}if(ctx.state!=='running')ctx.resume().catch(()=>{});duerme();return ctx}
const duerme=()=>{clearTimeout(tD);tD=setTimeout(()=>{if(sigue.size)return duerme();ctx?.state==='running'&&ctx.suspend()},4000)},sigue=new Set;
const SR=16000,ruido=(s,f)=>{const b=ctx.createBuffer(1,SR*s,SR),d=b.getChannelData(0);f(d,SR);return b};
const bucle=(b,cadena=[])=>{const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=b;s.loop=true;g.gain.value=0;let u=s;for(const c of cadena)u=u.connect(c);u.connect(g).connect(sal);s.start();return g};
let cruj;export function crujido(v){if(!ctx&&!v)return;motor();if(!cruj)cruj=bucle(ruido(5,(d,sr)=>{let h=0;for(let i=0;i<d.length;i++){h=.95*h+.05*(Math.random()*2-1);d[i]=h*.06}for(let n=0;n<44;n++){const p=Math.random()*d.length|0,a=(.1+Math.random()**5*.9)*(Math.random()<.5?-1:1),l=8+Math.random()*40|0;for(let i=0;i<l&&p+i<d.length;i++)d[p+i]+=a*Math.exp(-i/(l/5))*.5}}));v?sigue.add('cruj'):sigue.delete('cruj');cruj.gain.setTargetAtTime(v,ctx.currentTime,.08)}
export const pip=(f=660,d=.09,v=.12,tipo='sine')=>{if(!ctx)return;motor();const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+.01;o.type=tipo;o.frequency.value=f;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(sal);o.start(t);o.stop(t+d)};
export const rasga=()=>{motor();const b=ruido(.5,d=>{for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*(1-i/d.length)*(Math.random()<.6?1:.2)}),s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();f.type='bandpass';f.frequency.value=2600;g.gain.value=.5;s.buffer=b;s.connect(f);f.connect(g);g.connect(sal);s.start()};
/* Notas programadas de antemano (El disco de tu año). Devuelve cómo pararlas. */
export function tocaNotas(N){motor();const g=ctx.createGain(),f=ctx.createBiquadFilter(),t0=ctx.currentTime+.12,k=Symbol();f.type='lowpass';f.frequency.value=3200;g.gain.value=.55;g.connect(f);f.connect(sal);sigue.add(k);let i=0;const O=new Set,mete=()=>{const h=ctx.currentTime-t0+1.2;while(i<N.length&&N[i].t<h){const n=N[i++],o=ctx.createOscillator(),e=ctx.createGain(),a=t0+n.t;o.type=n.o||'triangle';o.frequency.value=n.f;e.gain.setValueAtTime(0,a);e.gain.linearRampToValueAtTime(n.v,a+.012);e.gain.exponentialRampToValueAtTime(.0002,a+n.d);o.connect(e);e.connect(g);o.start(a);o.stop(a+n.d+.03);O.add(o);o.onended=()=>O.delete(o)}},I=setInterval(mete,250);mete();const p=()=>{clearInterval(I);sigue.delete(k);g.gain.setTargetAtTime(0,ctx.currentTime,.06);setTimeout(()=>{for(const o of O)try{o.stop()}catch{}},400);paraTodo.delete(p)};paraTodo.add(p);return{t:()=>ctx.currentTime-t0,para:p}}

/* ---------- El plato: arranca y frena como un motor, y se deja rayar ---------- */
const nuevo=()=>{const a=new Audio;a.preload='auto';a.preservesPitch=a.mozPreservesPitch=a.webkitPreservesPitch=false;return a};
let au=null,tV=0;const raya={u:'',b:null,r:null};
const velo=v=>{if(au)try{au.playbackRate=Math.max(.0625,Math.min(4,v))}catch{}};
const rampa=(a,b,ms,fin)=>{clearInterval(tV);const t0=performance.now();velo(a);tV=setInterval(()=>{const k=Math.min(1,(performance.now()-t0)/ms);velo(a+(b-a)*k);if(k>=1){clearInterval(tV);fin&&fin()}},45)};
export const plato={obj:0,u:'',fin:null,mano:false,get pos(){return au?.currentTime||0},get dur(){return au&&Number.isFinite(au.duration)&&au.duration||30},
 /* Prepara el fragmento y espera a que pueda sonar. */
 pon(u,desde=0){if(!au){au=nuevo();au.onended=()=>{if(!plato.mano&&plato.obj){const f=plato.fin;f&&f()}}}clearInterval(tV);au.pause();this.u=u;return new Promise((ok,ko)=>{const t=setTimeout(()=>ko(Error('lento')),15000),fin=e=>{clearTimeout(t);au.oncanplay=au.onerror=null;e?ko(e):ok()};au.oncanplay=()=>fin();au.onerror=()=>fin(Error('audio'));au.src=u;if(desde>.3)au.currentTime=desde;au.load();if(desde>.3)au.currentTime=desde})},
 lanza(){if(!au)return;crujido(.3);velo(.3);const p=au.play();rampa(.3,1,620);return p},
 frena(){this.obj=0;crujido(0);if(!au||au.paused){clearInterval(tV);return}const a=au;rampa(a.playbackRate,.2,420,()=>{if(!plato.obj)a.pause()})},
 corta(){clearInterval(tV);this.obj=0;crujido(0);au&&au.pause()},
 /* Rayar: solo entonces se descomprime el trozo, en mono y a media calidad (unos 5 MB, y se suelta al cambiar). */
 async coge(){this.mano=true;au?.pause();this.p=this.pos;motor();if(raya.u===this.u&&raya.b)return;const u=this.u;try{const b=await(await fetch(u,{credentials:'omit'})).arrayBuffer(),o=await new OfflineAudioContext(1,22050,22050).decodeAudioData(b),n=o.length,m=ctx.createBuffer(1,n,22050),r=ctx.createBuffer(1,n,22050),x=m.getChannelData(0),y=r.getChannelData(0),k=o.numberOfChannels;for(let c=0;c<k;c++){const d=o.getChannelData(c);for(let i=0;i<n;i++)x[i]+=d[i]/k}for(let i=0;i<n;i++)y[n-1-i]=x[i];if(this.u===u)Object.assign(raya,{u,b:m,r})}catch{}},
 raya(v,dt){if(!this.mano)return;this.p=Math.min(this.dur-.1,Math.max(0,(this.p||0)+v*dt));const a=Math.abs(v);if(!raya.b||raya.u!==this.u||a<.05)return;motor();const s=ctx.createBufferSource(),g=ctx.createGain(),at=v<0,t=ctx.currentTime;s.buffer=at?raya.r:raya.b;s.playbackRate.value=Math.min(4,a);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(1,t+.006);g.gain.setValueAtTime(1,t+dt);g.gain.linearRampToValueAtTime(0,t+dt+.014);s.connect(g);g.connect(sal);s.start(t,Math.max(0,at?s.buffer.duration-this.p:this.p),(dt+.02)*Math.min(4,a))},
 suelta(){if(!this.mano)return;this.mano=false;if(au){au.currentTime=this.p||0;if(this.obj)this.lanza()}},
 olvida(){Object.assign(raya,{u:'',b:null,r:null})}};

/* ---------- Un trozo suelto (juegos y Descubrir) ---------- */
let aj=null,tT=0;export function preparaTrozo(u){if(!aj)aj=nuevo();if(aj.dataset.u!==u){aj.dataset.u=u;aj.src=u;aj.load()}return aj}
export async function trozo(u,s=30,desde=0){plato.obj&&plato.corta();callaRadio();for(const p of[...paraTodo])p();const a=preparaTrozo(u);clearTimeout(tT);a.pause();a.volume=1;try{a.currentTime=desde}catch{}await a.play();tT=setTimeout(()=>{if(aj===a)a.pause()},s*1000);const p=()=>{clearTimeout(tT);a.pause();paraTodo.delete(p)};paraTodo.add(p);return p}
export const callaTrozo=()=>{clearTimeout(tT);aj?.pause()};
const paraTodo=new Set;

/* ---------- El mar, con la altura y el periodo reales ---------- */
export function suenaMar(h,T){para();motor();const f=ctx.createBiquadFilter();f.type='lowpass';const g=bucle(ruido(5,d=>{let a=0;for(let i=0;i<d.length;i++){a=.985*a+.015*(Math.random()*2-1);d[i]=a*4}}),[f]);sigue.add('mar');let v=true,mn=0;const ola=()=>{if(!v)return;const t=ctx.currentTime,p=T*(.85+Math.random()*.3),q=Math.min(1,.25+h*.45)*(.7+Math.random()*.5);g.gain.cancelScheduledValues(t);g.gain.setTargetAtTime(q,t,p*.13);g.gain.setTargetAtTime(q*.18,t+p*.42,p*.2);f.frequency.setTargetAtTime(500+q*2200,t,p*.12);f.frequency.setTargetAtTime(380,t+p*.45,p*.2);mn=setTimeout(ola,p*1000)};ola();const p=()=>{v=false;clearTimeout(mn);sigue.delete('mar');g.gain.setTargetAtTime(0,ctx.currentTime,.3);paraTodo.delete(p)};paraTodo.add(p);return p}

/* ---------- Radio en directo ---------- */
let el,estat,tS=0;export const radio={act:null,ok:false,fin:0};
const avisa=()=>dispatchEvent(new Event('suena'));
export function estatica(v){if(!ctx&&!v)return;motor();if(!estat){const f=ctx.createBiquadFilter();f.type='bandpass';f.frequency.value=1800;f.Q.value=.6;estat=bucle(ruido(3,d=>{for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*(.5+.5*Math.sin(i/900))}),[f])}v?sigue.add('est'):sigue.delete('est');estat.gain.setTargetAtTime(v,ctx.currentTime,.12)}
export const sabeHLS=()=>!!(document.createElement('audio').canPlayType('application/vnd.apple.mpegurl'));
export function sintoniza(r,falla){if(!/^https:\/\//.test(r.u))return falla&&falla(r);plato.corta();callaTrozo();motor();if(!el){el=new Audio;el.preload='none'}radio.act=r;radio.ok=false;estatica(.11);el.onplaying=()=>{radio.ok=true;estatica(0);avisa()};el.onerror=()=>{if(radio.act===r&&el.src){radio.ok=false;avisa();falla&&falla(r)}};el.src=r.u;el.play().catch(e=>{if(e.name==='NotSupportedError'&&radio.act===r)falla&&falla(r)});
 if('mediaSession'in navigator){navigator.mediaSession.metadata=new MediaMetadata({title:r.n,artist:r.p||'Radio en directo',album:'Cara B',artwork:[{src:'icono-512.png',sizes:'512x512',type:'image/png'}]});for(const k of['nexttrack','previoustrack'])navigator.mediaSession.setActionHandler(k,null);navigator.mediaSession.setActionHandler('pause',callaRadio);navigator.mediaSession.setActionHandler('stop',callaRadio);navigator.mediaSession.setActionHandler('play',()=>radio.act||sintoniza(r,falla))}avisa()}
export function callaRadio(){if(el&&el.src){el.pause();el.removeAttribute('src');el.load()}if(estat)estatica(0);const h=radio.act;radio.act=null;radio.ok=false;h&&avisa()}
/* Apagar sola: baja el volumen poco a poco en el último medio minuto. */
export function apagaEn(min){clearInterval(tS);radio.fin=min?Date.now()+min*6e4:0;if(el)el.volume=1;if(!min)return avisa();tS=setInterval(()=>{const q=radio.fin-Date.now();if(q<=0){clearInterval(tS);radio.fin=0;callaRadio();plato.corta();if(el)el.volume=1;avisa()}else if(q<3e4&&el)el.volume=Math.max(.03,q/3e4)},1000);avisa()}
export function para(){callaRadio();plato.corta();callaTrozo();for(const p of[...paraTodo])p()}
