// La azotea. El tocadiscos es un render hecho de antemano, uno por cada luz del día: aquí solo se colocan las piezas.
// Lo único que se mueve es la galleta, el brazo y una tira de mar; el resto se pinta una vez y no gasta.
import {PAL,hash,D,AJ,calma} from './base.js';
import * as cie from './cielo.js';
import {C} from './camara.js';
const G=Math.PI/180,lim=(x,a,b)=>Math.min(b,Math.max(a,x)),mez=(a,b,k)=>a+(b-a)*k,$=i=>document.getElementById(i);
const lienzo=(w,h=w)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')]};

/* ---------- Geometría: del mundo del render a la pantalla ---------- */
const mul=(A,B)=>A.map(f=>B[0].map((_,j)=>f.reduce((s,v,k)=>s+v*B[k][j],0)));
const inv=m=>{const[[a,b,c],[d,e,f],[g,h,i]]=m,A=e*i-f*h,B=f*g-d*i,E=d*h-e*g,q=1/(a*A+b*B+c*E);return[[A*q,(c*h-b*i)*q,(b*f-c*e)*q],[B*q,(a*i-c*g)*q,(c*d-a*f)*q],[E*q,(b*g-a*h)*q,(a*e-b*d)*q]]};
const plano=z=>C.P.map(f=>[f[0],f[1],f[2]*z+f[3]]);                       // (X,Y) de una altura -> pantalla en anchos
const apl=(H,x,y)=>{const w=H[2][0]*x+H[2][1]*y+H[2][2];return[(H[0][0]*x+H[0][1]*y+H[0][2])/w,(H[1][0]*x+H[1][1]*y+H[1][2])/w]};
const css=H=>{const k=1/H[2][2];return`matrix3d(${[H[0][0],H[1][0],0,H[2][0],H[0][1],H[1][1],0,H[2][1],0,0,1,0,H[0][2],H[1][2],0,H[2][2]].map(v=>+(v*k).toFixed(8)).join()})`};
const HD=plano(C.ZD),HB=plano(C.ZB),IDi=inv(HD),IB=inv(HB);
const ang=r=>C.AP+Math.acos(lim((C.DP**2+C.LE**2-r*r)/(2*C.DP*C.LE),-1,1));
const FUERA=1.44,DENTRO=.62;

/* ---------- Colores del cielo por altura del sol: [altura, cenit, horizonte, nube, mar lejos, mar cerca] ---------- */
const TABLA=[[-18,'040716','121c40','1a2242','0b1430','081027'],[-10,'070d2a','27305f','2f3558','18254f','0c1734'],[-4,'1a2c62','b06a66','7b5a78','6d5872','1c2f58'],[0,'3560a5','f3ac7c','ffc9a8','b58f86','2c5a80'],[7,'4a86cf','ffdcaa','fff0db','a9b3a8','2f7196'],[16,'3a86d8','d3e9f4','ffffff','5fa9c4','1d7399'],[70,'2272d2','c6e6f7','ffffff','4fa3c4','136d98']].map(f=>[f[0],...f.slice(1).map(h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)))]);
const tono=a=>{let i=0;while(i<TABLA.length-2&&a>TABLA[i+1][0])i++;const A=TABLA[i],B=TABLA[i+1],k=lim((a-A[0])/(B[0]-A[0]),0,1);return A.slice(1).map((c,j)=>c.map((v,q)=>mez(v,B[j+1][q],k)))};
const rgb=(c,a=1)=>`rgba(${c.map(v=>v|0).join()},${a})`;
/* Qué render toca: delante está el mar, así que por la mañana el sol viene de frente y por la tarde de espaldas. */
export const queLuz=(s=cie.sol())=>s.alt<-7?'noche':s.alt<1.5?'umbral':s.alt<13?(s.az<180?'oro1':'oro2'):s.az<180?'dia':'tarde';

/* ---------- El suelo: un mosaico hidráulico distinto para cada disco, con el dibujo y los colores de su portada ---------- */
export function mosaico(h,cs,n=4){const S=256,[c,x]=lienzo(S*n),[a,b,k]=cs,cal='#f6f3ee';x.fillStyle=cal;x.fillRect(0,0,S*n,S*n);const tipo=h%6;
 for(let i=0;i<n;i++)for(let j=0;j<n;j++){x.save();x.translate((i+.5)*S,(j+.5)*S);x.rotate(((i+j*2+(h>>3))%4)*Math.PI/2);const arc=(r,f)=>{x.fillStyle=f;x.beginPath();x.moveTo(-S/2,-S/2);x.arc(-S/2,-S/2,r,0,Math.PI/2);x.fill()},arc2=(r,f)=>{x.fillStyle=f;x.beginPath();x.moveTo(S/2,S/2);x.arc(S/2,S/2,r,Math.PI,Math.PI*1.5);x.fill()};
  if(tipo===0){arc(S*.86,a);arc(S*.66,cal);arc(S*.5,b);arc(S*.3,k);arc2(S*.22,a)}
  if(tipo===1){for(let q=0;q<4;q++){x.rotate(Math.PI/2);x.fillStyle=q%2?a:b;x.beginPath();x.moveTo(0,0);x.quadraticCurveTo(S*.36,-S*.05,S/2,-S/2);x.quadraticCurveTo(S*.05,-S*.36,0,0);x.fill()}x.fillStyle=k;x.beginPath();x.arc(0,0,S*.09,0,7);x.fill()}
  if(tipo===2){x.fillStyle=(i+j)%2?a:cal;x.fillRect(-S/2,-S/2,S,S);x.fillStyle=(i+j)%2?cal:b;x.beginPath();for(let q=0;q<8;q++){const r=q%2?S*.17:S*.44,t=q*Math.PI/4;x.lineTo(Math.cos(t)*r,Math.sin(t)*r)}x.fill();x.fillStyle=k;x.beginPath();x.arc(0,0,S*.07,0,7);x.fill()}
  if(tipo===3){arc(S*.62,a);arc(S*.38,cal);arc2(S*.62,b);arc2(S*.38,cal);x.fillStyle=k;x.beginPath();x.moveTo(-S*.1,0);x.lineTo(0,-S*.1);x.lineTo(S*.1,0);x.lineTo(0,S*.1);x.fill()}
  if(tipo===4){x.fillStyle=a;x.beginPath();x.moveTo(-S/2,-S/2);x.lineTo(S/2,-S/2);x.lineTo(-S/2,S/2);x.fill();x.fillStyle=b;x.beginPath();x.moveTo(-S/2,-S/2);x.lineTo(0,-S/2);x.lineTo(-S/2,0);x.fill();arc2(S*.4,k);arc2(S*.24,cal)}
  if(tipo===5){for(let q=0;q<4;q++){x.rotate(Math.PI/2);x.fillStyle=b;x.beginPath();x.moveTo(-S/2,-S/2);x.arc(-S/2,-S/2,S*.27,0,Math.PI/2);x.fill();x.fillStyle=a;x.beginPath();x.ellipse(0,-S*.24,S*.09,S*.2,0,0,7);x.fill();x.fillStyle=k;x.beginPath();x.moveTo(-S*.05,-S/2);x.lineTo(S*.05,-S/2);x.lineTo(0,-S*.42);x.fill()}x.fillStyle=k;x.beginPath();x.arc(0,0,S*.06,0,7);x.fill()}
  x.restore()}
 for(let i=0;i<500*n;i++){x.fillStyle=`rgba(${Math.random()<.5?'255,255,255':'60,40,30'},${Math.random()*.05})`;const r=Math.random()*9;x.fillRect(Math.random()*S*n,Math.random()*S*n,r,r)}
 x.strokeStyle='#00000030';x.lineWidth=3;for(let i=0;i<=n;i++){x.beginPath();x.moveTo(i*S,0);x.lineTo(i*S,S*n);x.moveTo(0,i*S);x.lineTo(S*n,i*S);x.stroke()}return c}
/* Tres colores que mandan en la portada. */
export function colores(img){const c=document.createElement('canvas');c.width=c.height=28;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(img,0,0,28,28);const d=x.getImageData(0,0,28,28).data,m={};for(let i=0;i<d.length;i+=4){const k=(d[i]>>5)+','+(d[i+1]>>5)+','+(d[i+2]>>5),o=m[k]??=[0,0,0,0];o[0]+=d[i];o[1]+=d[i+1];o[2]+=d[i+2];o[3]++}
 const L=Object.values(m).map(o=>{const r=[o[0]/o[3],o[1]/o[3],o[2]/o[3]],mx=Math.max(...r),mn=Math.min(...r),s=mx?(mx-mn)/mx:0;return{r,p:o[3]**.6*(.25+s*1.6)*(mx<28?.35:1)}}).sort((a,b)=>b.p-a.p),R=[];for(const q of L){if(R.every(z=>Math.hypot(z.r[0]-q.r[0],z.r[1]-q.r[1],z.r[2]-q.r[2])>70))R.push(q);if(R.length===3)break}while(R.length<3)R.push({r:R.length===1?[38,36,44]:[214,170,92]});return R.map(q=>'#'+q.r.map(v=>Math.round(v).toString(16).padStart(2,'0')).join(''))}

const carga=u=>new Promise((ok,ko)=>{const i=new Image;i.onload=()=>(i.decode?i.decode().catch(()=>{}):Promise.resolve()).then(()=>ok(i));i.onerror=()=>ko(Error(u));i.src=u});

/* ---------- Montaje ---------- */
export async function monta(caja,on){
 const cC=$('e-c'),cM=$('e-m'),cF=$('e-f'),wr=$('e-w'),el={me:$('e-me'),di:$('e-di'),dv:$('e-dv'),su:$('e-su'),ga:$('e-ga'),gi:$('e-gi'),ej:$('e-ej'),so:$('e-so'),br:$('e-br'),so0:$('e-so0'),br0:$('e-br0'),po:$('e-po'),ll:$('e-ll')};
 let W=1,Vw=1,Vh=1,ox=0,oy=0,ancha=false,dp=1,luz='',imF=null,cs=['#2f6f8f','#d9a441','#26323f'],hs=3,mips=null,vivo=false,act=0;
 const pct=(e,k)=>{const[a,b,c,d]=C.capas[k];e.style.left=a*100+'%';e.style.top=c*100+'%';e.style.width=(b-a)*100+'%';e.style.height=(d-c)*100+'%'};
 for(const[k,n]of[['me','mesa'],['dv','disco'],['ej','eje'],['br','brazo'],['so','brazo'],['br0','brazo'],['so0','brazo']])pct(el[k],n);

 /* Colocar todo según el tamaño de pantalla */
 function redim(){const r=caja.getBoundingClientRect();if(r.width<10)return;const w=Math.round(r.width),h=Math.round(r.height);if(w===Vw&&Math.abs(h-Vh)<3)return;Vw=w;Vh=h;ancha=w>760;dp=Math.min(2,devicePixelRatio||1);
  if(ancha){W=Math.min(640,h/1.44);ox=Math.max(0,w*.29-W/2);oy=(h-W*1.36)*.55}else{const texto=on.alto?.()||232;caja.style.setProperty('--tx',texto+'px');W=Math.min(w,560,(h-texto)/1.16);oy=lim(h-texto-W*1.33,-W*.17,W*.11);ox=(w-W)/2}
  Object.assign(wr.style,{width:W+'px',height:W+'px',left:ox+'px',top:oy+'px'});
  // Portada de pie, apoyada en el muro
  const q=C.esq.map(([x,y])=>[x*W,y*W]),n=300;el.po.style.width=el.po.style.height=n+'px';el.po.style.transform=css(cuatro(n,q));
  // Galleta y surcos: discos planos sobre el vinilo
  for(const[e,lado,z]of[[el.ga,1.0,C.ZD],[el.su,3.02,C.ZD]]){const m=300;e.style.width=e.style.height=m+'px';const M=[[lado/m,0,C.D[0]-lado/2],[0,-lado/m,C.D[1]+lado/2],[0,0,1]];e.style.transform=css(mul([[W,0,0],[0,W,0],[0,0,1]],mul(plano(z),M)))}
  el.ll.style.left=C.llama[0]*100+'%';el.ll.style.top=C.llama[1]*100+'%';brazo();cielo();fondo()}
 /* Homografía de un cuadrado de lado n a cuatro puntos (arriba izq., arriba der., abajo der., abajo izq.) */
 function cuatro(n,[a,b,c,d]){const s=(p)=>{const[x1,y1]=p[0],[x2,y2]=p[1],[x3,y3]=p[2],[x4,y4]=p[3],dx1=x2-x3,dx2=x4-x3,sx=x1-x2+x3-x4,dy1=y2-y3,dy2=y4-y3,sy=y1-y2+y3-y4,de=dx1*dy2-dx2*dy1,g=(sx*dy2-dx2*sy)/de,h=(dx1*sy-sx*dy1)/de;return[[x2-x1+g*x2,x4-x1+h*x4,x1],[y2-y1+g*y2,y4-y1+h*y4,y1],[g,h,1]]};return mul(s([a,b,c,d]),[[1/n,0,0],[0,1/n,0],[0,0,1]])}

 /* ---------- Cielo: se pinta una vez y se repasa cada cinco minutos ---------- */
 const HZ=()=>oy+W*C.hz,A=112; // hacia dónde mira la azotea, en grados: a la mar
 const pos=(alt,az)=>{const d=((az-A+540)%360)-180;return[ox+W/2+d/38*(ancha?W*.9:W/2),HZ()-(HZ()-(ancha?70:84))*(1-Math.exp(-Math.max(alt,-3)/21))*1.03,Math.abs(d)<(ancha?95:46)]};
 let tz=null;
 function cielo(){const H=Math.ceil(HZ())+2,x=cC.getContext('2d');cC.width=Vw*dp;cC.height=H*dp;cC.style.height=H+'px';x.scale(dp,dp);const t=new Date,s=cie.sol(t),l=cie.luna(t),[ze,ho,nu,ml,mc]=tono(s.alt),nub=(cie.ahora().t?.c.cloud_cover??20)/100,gris=nub**2*.62;tz={s,l,ho,ml,mc,nub};
  const m=c=>{const y=c[0]*.3+c[1]*.59+c[2]*.11;return c.map(v=>mez(v,y*.92+8,gris))},g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,rgb(m(ze)));g.addColorStop(.55,rgb(m(ze.map((v,i)=>mez(v,ho[i],.42)))));g.addColorStop(1,rgb(m(ho)));x.fillStyle=g;x.fillRect(0,0,Vw,H);
  // Estrellas de verdad, donde están ahora
  if(s.alt<-5&&D.cielo){const v=lim((-s.alt-5)/8,0,1)*(1-nub*.9);for(const[ra,de,mg]of D.cielo.e){if(mg>4.4)continue;const a=cie.altaz(ra,de,t);if(a.alt<1)continue;const[u,w,ok]=pos(a.alt,a.az);if(!ok)continue;x.globalAlpha=v*lim(1.15-mg*.2,.2,1);x.fillStyle='#fff';const r=lim(1.75-mg*.3,.45,1.9);x.beginPath();x.arc(u,w,r,0,7);x.fill()}x.globalAlpha=1}
  // Sol o su resplandor
  const[sx,sy,sv]=pos(s.alt,s.az);if(sv&&s.alt>-7){const k=1-nub*.8,R=W*(s.alt<4?.62:.42),q=x.createRadialGradient(sx,sy,0,sx,sy,R);q.addColorStop(0,`rgba(255,${s.alt<6?214:246},${s.alt<6?150:214},${.95*k})`);q.addColorStop(.16,`rgba(255,${s.alt<6?178:232},${s.alt<6?104:176},${.5*k})`);q.addColorStop(1,'rgba(255,190,120,0)');x.globalCompositeOperation='screen';x.fillStyle=q;x.fillRect(0,0,Vw,H);x.globalCompositeOperation='source-over';if(s.alt>-1&&nub<.93){x.fillStyle=s.alt<5?'#fff0cf':'#fffdf4';x.beginPath();x.arc(sx,sy,W*.034,0,7);x.fill()}}
  // Luna con su fase real
  const[lx,ly,lv]=pos(l.alt,l.az);if(lv&&l.alt>-1&&l.luz>.03){const R=W*.036,no=lim((4-s.alt)/14,.3,1)*(1-nub*.75);x.save();const q=x.createRadialGradient(lx,ly,R*.6,lx,ly,R*6);q.addColorStop(0,`rgba(214,224,255,${.34*l.luz*no})`);q.addColorStop(1,'rgba(214,224,255,0)');x.fillStyle=q;x.fillRect(lx-R*6,ly-R*6,R*12,R*12);x.translate(lx,ly);x.rotate((l.az<180?-1:1)*.75);x.globalAlpha=no;x.beginPath();x.arc(0,0,R,0,7);x.fillStyle=s.alt<-4?'rgba(150,165,205,.16)':'rgba(255,255,255,.05)';x.fill();const cre=l.fase<180,f=Math.cos(l.fase*G);x.beginPath();x.arc(0,0,R,-Math.PI/2,Math.PI/2,!cre);x.ellipse(0,0,Math.abs(f)*R,R,0,Math.PI/2,-Math.PI/2,cre?f>0:f<0);x.fillStyle='#fff6e2';x.fill();x.clip();x.fillStyle='rgba(120,120,140,.22)';for(const[a,b,r]of[[-.3,-.25,.3],[.22,-.38,.2],[.1,.18,.34],[-.42,.3,.16]]){x.beginPath();x.arc(a*R,b*R,r*R,0,7);x.fill()}x.restore()}
  if(nub>.04)nubes(x,H,m(nu),nub,s.alt);mar(0)}
 /* Nubes: ruido fractal pequeño, ampliado. Más nubes cuanto más cubierto esté de verdad. */
 let ru=null;function nubes(x,H,c,nub,alt){const w=192,h=72;if(!ru){const n=(W,s)=>{const o=new Float32Array(W*W);let r=s;for(let i=0;i<o.length;i++){r=Math.imul(r^r>>>15,2246822519)+1013904223|0;o[i]=((r>>>8)&65535)/65535}return o};const N=32,R=n(N,77),f=(u,v)=>{const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,p=a*a*(3-2*a),q=b*b*(3-2*b),g=(k,l)=>R[((l%N+N)%N)*N+(k%N+N)%N];return mez(mez(g(i,j),g(i+1,j),p),mez(g(i,j+1),g(i+1,j+1),p),q)};ru=(u,v)=>f(u,v)*.5+f(u*2.1+7,v*2.1)*.26+f(u*4.3,v*4.3+9)*.15+f(u*8.7+3,v*8.7)*.09}
  const[q,y]=lienzo(w,h),im=y.createImageData(w,h),um=mez(.66,.3,nub),t=Date.now()/36e5*1.3,os=alt<-6?.55:1;for(let j=0;j<h;j++){const v=1-j/h,z=1/(v*.9+.16);for(let i=0;i<w;i++){const n=ru((i/w-.5)*z*2.2*Vw/W+t+20,z*1.5+t*.3),k=lim((n-um)/.2,0,1)*lim(v*5,0,1),lz=lim((n-um)/.36,0,1),p=(j*w+i)*4;for(let a=0;a<3;a++)im.data[p+a]=c[a]*mez(.74,1,1-lz*.55)*os;im.data[p+3]=k*k*(3-2*k)*232}}y.putImageData(im,0,0);x.imageSmoothingQuality='high';x.drawImage(q,0,0,Vw,H)}

 /* ---------- Mar: una tira pequeña que se redibuja diez veces por segundo ---------- */
 let xm=null,imM=null,mw=0,mh=0,ruM=null;function mar(t){if(!tz)return;const top=HZ(),alt0=oy+W*C.muro-top+3;if(alt0<4)return;const w=Math.min(420,Math.ceil(Vw/(ancha?3:1.6))),h=Math.ceil(alt0/1.6);if(w!==mw||h!==mh||!imM){mw=cM.width=w;mh=cM.height=h;Object.assign(cM.style,{top:top-1+'px',height:alt0+'px'});xm=cM.getContext('2d');imM=xm.createImageData(w,h);ruM=Float32Array.from({length:w},()=>Math.random()*6.28)}
  const{s,l,ml,mc,nub}=tz,d=imM.data,ola=lim((cie.ahora().m?.wave_height??.5),.1,3),[sx,,sv]=pos(s.alt,s.az),[lx,,lv]=pos(l.alt,l.az),sf=sv&&s.alt>-2?1-nub*.85:0,lf=lv&&l.alt>0&&s.alt<2?l.luz*(1-nub*.8)*.85:0,eX=w/Vw;let p=0;
  for(let j=0;j<h;j++){const q=(j+.5)/h,z=1/(q*1.5+.09),am=(.05+.11*q)*(.7+ola*.5),k1=.030*z,k2=.071*z,k3=.017*z,v1=t*1.05+z*5.2,v2=t*1.7-z*7.4,v3=t*.6+z*2.9,an=(16+q*62)*eX,r0=mez(ml[0],mc[0],q**.7),g0=mez(ml[1],mc[1],q**.7),b0=mez(ml[2],mc[2],q**.7);
   for(let i=0;i<w;i++){const u=i/eX*(ancha?.8:1),n=Math.sin(u*k1+v1)*.5+Math.sin(u*k2+v2+Math.sin(u*k3+v3)*1.6)*.36+Math.sin(u*k3*2.7-v3*1.6+j)*.24,m=1+n*am*2.1;let R=r0*m,Gg=g0*m,B=b0*m;if(sf){const e=Math.abs(i-sx*eX)/an;if(e<2.2){const f=Math.max(0,n-.12+Math.sin(ruM[i]+t*3+j*1.7)*.28)*Math.exp(-e*e)*sf*330;R+=f;Gg+=f*(s.alt<8?.74:.95);B+=f*(s.alt<8?.44:.82)}}if(lf){const e=Math.abs(i-lx*eX)/an;if(e<2.2){const f=Math.max(0,n-.1+Math.sin(ruM[i]+t*2.4+j*1.9)*.28)*Math.exp(-e*e)*lf*210;R+=f*.9;Gg+=f*.94;B+=f}}d[p]=R;d[p+1]=Gg;d[p+2]=B;d[p+3]=255;p+=4}}xm.putImageData(imM,0,0)}

 /* ---------- Muro, farol y suelo: el mosaico en perspectiva multiplicado por la luz del render ---------- */
 function fondo(){if(!imF||!mips||Vw<10)return;const x=cF.getContext('2d');cF.width=Vw*dp;cF.height=Vh*dp;const P=C.P,kx=W*dp,S=1.7,yb=(oy+W*C.pie)*dp,T=[...mips.map(m=>x.createPattern(m,'repeat'))];
  // Fila a fila: en un suelo sin giro cada fila de pantalla es una recta del suelo a distancia constante
  const cz=P.map(f=>f[2]*C.ZS+f[3]);for(let j=Math.floor(yb);j<cF.height;j++){const v=((j+.5)/dp-oy)/W,Y=(cz[1]-v*cz[2])/(v*P[2][1]-P[1][1]),w=P[2][1]*Y+cz[2],a=P[0][0]/w*kx/(256/S),v2=v+1/(W*dp),Y2=(cz[1]-v2*cz[2])/(v2*P[2][1]-P[1][1]),mn=Math.abs(Y2-Y)/S*256,n=mn>5?2:mn>2.2?1:0,f=2**n,X0=ox*dp+((P[0][1]*Y+cz[0])/w)*kx,ty=((-Y/S*256)%1024+1024)%1024/f;T[n].setTransform(new DOMMatrix([a*f,0,0,1,X0,j-ty]));x.fillStyle=T[n];x.fillRect(0,j,cF.width,1)}
  const[a,b,c,d]=C.capas.fondo,px=(ox+a*W)*dp,py=(oy+c*W)*dp,pw=(b-a)*kx,ph=(d-c)*kx,iw=imF.naturalWidth,ih=imF.naturalHeight,pon=()=>{x.drawImage(imF,px,py,pw,ph);if(px>0)x.drawImage(imF,0,0,2,ih,0,py,px+1,ph);const r=px+pw;if(r<cF.width)x.drawImage(imF,iw-2,0,2,ih,r-1,py,cF.width-r+1,ph);const q=py+ph;if(q<cF.height)x.drawImage(imF,0,ih-2,iw,2,px,q-1,pw,cF.height-q+1)};
  x.save();x.beginPath();x.rect(0,yb,cF.width,cF.height);x.clip();x.globalCompositeOperation='multiply';pon();x.restore();x.save();x.beginPath();x.rect(0,0,cF.width,yb+.5);x.clip();x.clearRect(0,0,cF.width,yb);pon();x.restore()}
 function pisa(){const m=mosaico(hs,cs),r=k=>{const[c,x]=lienzo(1024>>k);x.imageSmoothingQuality='high';x.drawImage(m,0,0,1024>>k,1024>>k);return c};mips=[m,r(1),r(2)]}

 /* ---------- Luz: cambia el juego de imágenes ---------- */
 async function alumbra(){const n=queLuz();if(n===luz)return cielo();const u=k=>`escena/${n}-${k}.webp`,L=await Promise.all(['fondo','mesa','disco','brazo','eje','sombra','brazo0','sombra0'].map(k=>carga(u(k)))).catch(()=>null);if(!L)throw Error('sin escena');luz=n;caja.dataset.luz=n;imF=L[0];el.me.src=L[1].src;el.dv.src=L[2].src;el.br.src=L[3].src;el.ej.src=L[4].src;el.so.src=L[5].src;el.br0.src=L[6].src;el.so0.src=L[7].src;cielo();fondo();brazo()}

 /* ---------- Brazo ---------- */
 const REP=C.REP;let bA=REP,alto=1,bands=[FUERA,DENTRO],sel=-1;
 const giraB=(k,z,s=[0,0],up=0)=>{const H=z===C.ZB?HB:HD,I=z===C.ZB?IB:IDi,px=C.PIV[0]+s[0],py=C.PIV[1]+s[1],c=Math.cos(k),q=Math.sin(k),R=[[c,-q,px-c*px+q*py],[q,c,py-q*px-c*py],[0,0,1]],[X0,,Y0]=C.capas.brazo,T=mul(mul(H,R),I);return css(mul([[W,0,-X0*W],[0,W,-Y0*W-up],[0,0,1]],mul(T,[[1/W,0,X0],[0,1/W,Y0],[0,0,1]])))};
 function brazo(){const q=bA>(C.REP*.62+ang(FUERA)*.38),k=bA-(q?C.REP:C.MED),b=q?el.br0:el.br,o=q?el.so0:el.so;if(q!==dorm){dorm=q;caja.classList.toggle('dormido',q)}b.style.transform=giraB(k,C.ZB,[0,0],q?0:alto*W*.011);o.style.transform=giraB(k,C.ZD,C.som[luz]||[0,0],q?0:-alto*W*.004)}let dorm=null;
 let rB=0;const lleva=(a,h,ms)=>new Promise(ok=>{cancelAnimationFrame(rB);const a0=bA,h0=alto,t0=performance.now();if(calma())ms=1;const f=t=>{const k=lim((t-t0)/ms,0,1),q=k*k*(3-2*k);bA=mez(a0,a,q);alto=mez(h0,h,q);brazo();k<1?rB=requestAnimationFrame(f):ok()};rB=requestAnimationFrame(f)});
 const radio=(i,k)=>mez(bands[i],bands[i+1],k),surco=r=>{for(let j=0;j<bands.length-1;j++)if(r<=bands[j]&&r>bands[j+1])return j;return-1};

 /* ---------- Giro: lo lleva el compositor, no este hilo ---------- */
 const gi=el.gi.animate([{transform:'rotate(0turn)'},{transform:'rotate(1turn)'}],{duration:1800,iterations:Infinity});gi.pause();let tG=0;
 const gira=si=>{clearInterval(tG);let v=si?.12:1;if(si)gi.play();gi.updatePlaybackRate(v);tG=setInterval(()=>{v=si?Math.min(1,v+.13):v*.72;if(!si&&v<.05){gi.pause();clearInterval(tG);return}gi.updatePlaybackRate(v);if(si&&v>=1)clearInterval(tG)},90)};

 function rayas(){el.su.innerHTML=bands.slice(1,-1).map(r=>`<circle cx="150" cy="150" r="${(r/3.02*300).toFixed(2)}"/>`).join('')+(sel>=0?`<circle class="on" cx="150" cy="150" r="${((bands[sel]+bands[sel+1])/2/3.02*300).toFixed(2)}" style="stroke-width:${((bands[sel]-bands[sel+1])/3.02*300-.8).toFixed(2)}"/>`:'')}
 const elige=i=>{if(i!==sel){sel=i;rayas()}};

 const api={luz:()=>luz,redim(){Vw=1;redim()},astros:()=>alumbra().catch(()=>{}),
  /* Cambia de disco: el vinilo vuelve a su funda, entra otra portada y sale el nuevo. */
  async pon(d,fu){const yo=++act;api.reposo();const quieto=calma()||!el.gi.firstChild,anima=(e,k,o)=>e.animate(k,{duration:420,easing:'cubic-bezier(.5,0,.2,1)',fill:'both',...o}).finished;
   if(!quieto){await Promise.all([anima(el.di,[{transform:'none',opacity:1},{transform:`translate(${-W*.05}px,${-W*.2}px) scale(.8)`,opacity:1,offset:.7},{transform:`translate(${-W*.07}px,${-W*.28}px) scale(.72)`,opacity:0}]),anima(el.po.firstElementChild||el.po,[{transform:'none'},{transform:'translateX(-150%)'}],{delay:260,duration:300})]);if(yo!==act)return}
   el.po.innerHTML='';el.po.append(fu('po'));el.gi.innerHTML='';el.gi.append(fu('gi'));hs=hash(d.a+d.t)>>>0;const P=PAL[d.g]||PAL.VA;pinta(P);
   if(!quieto){anima(el.po.firstElementChild,[{transform:'translateX(150%)'},{transform:'none'}],{duration:380});await anima(el.di,[{transform:`translate(${-W*.07}px,${-W*.28}px) scale(.72)`,opacity:0},{transform:`translate(${-W*.05}px,${-W*.2}px) scale(.8)`,opacity:1,offset:.3},{transform:'none',opacity:1}],{delay:300,duration:460})}el.di.getAnimations().forEach(a=>a.cancel())},
  /* Cuando llega la portada, el suelo toma sus colores. */
  async tinte(u,yo=act){try{const r=await fetch(u,{credentials:'omit',signal:AbortSignal.timeout(12000)});if(!r.ok)return;const b=await createImageBitmap(await r.blob());if(yo===act)pinta(colores(b));b.close()}catch{}},
  bandas(ms){const t=ms.reduce((a,b)=>a+(b||2e5),0)||1;let r=FUERA;bands=[r];for(const m of ms){r-=(m||2e5)/t*(FUERA-DENTRO);bands.push(r)}bands[bands.length-1]=DENTRO;rayas()},
  gira,async aguja(i,k=0){elige(i);gira(true);const yo=act;await lleva(ang(radio(i,k)),1,620);if(yo===act)await lleva(ang(radio(i,k)),0,240)},
  avance(i,k){if(mano)return;bA=ang(radio(i,k));alto=0;brazo()},
  reposo(){elige(-1);gira(false);if(Math.abs(bA-REP)>.002||alto<.9)lleva(bA,1,140).then(()=>lleva(REP,1,520))},
  activa(v){if(v===vivo)return;vivo=v;clearTimeout(tm);caja.classList.toggle('quieta',!v);if(v){if(tz&&Date.now()-tC>3e5){tC=Date.now();api.astros()}toque=performance.now();late()}}};
 function pinta(c){cs=c;pisa();fondo();on.color?.(c)}
 /* El mar va a diez imágenes por segundo mientras miras y se calma si llevas un rato sin tocar. */
 let tm=0,t0=performance.now(),tC=Date.now(),lento=0,toque=t0;addEventListener('pointerdown',()=>{toque=performance.now()},{passive:true,capture:true});function late(){if(!vivo)return;const a=performance.now();if(!calma()&&lento<8){mar((a-t0)/1000);performance.now()-a>9?lento++:lento>0&&lento--}tm=setTimeout(()=>requestAnimationFrame(late),calma()||lento>=8?2000:a-toque>12e3?190:95)}

 /* ---------- Dedo o ratón ---------- */
 let mano=null;const punto=(e,I)=>{const r=wr.getBoundingClientRect();return apl(I,(e.clientX-r.left)/W,(e.clientY-r.top)/W)},rad=p=>Math.hypot(p[0]-C.D[0],p[1]-C.D[1]);
 const que=e=>{const p=punto(e,IDi),t=[C.PIV[0]+C.LE*Math.cos(bA),C.PIV[1]+C.LE*Math.sin(bA)],a=apl(HD,...t),r=wr.getBoundingClientRect(),x=(e.clientX-r.left)/W,y=(e.clientY-r.top)/W;if(Math.hypot(x-a[0],(y-a[1])*1.2)<.085)return'brazo';if(rad(p)<1.5)return'disco';if(Math.hypot(x-C.boton[0],y-C.boton[1])<.07)return'boton';return y>C.esq[0][1]-.01&&y<.72&&x>C.esq[0][0]&&x<C.esq[1][0]+.01?'funda':''};
 const giro=p=>Math.atan2(p[1]-C.D[1],p[0]-C.D[0]);
 caja.addEventListener('touchstart',e=>{const q=que(e.touches[0]);if(q==='brazo')e.preventDefault()},{passive:false});
 caja.addEventListener('pointerdown',e=>{if(e.target.closest('button,a,.az-pie,.az-top'))return;const q=que(e);if(!q)return;mano={q,x:e.clientX,y:e.clientY,a:giro(punto(e,IDi)),r:rad(punto(e,IDi)),m:0,son:on.suena()};if(q==='brazo'){caja.setPointerCapture(e.pointerId);cancelAnimationFrame(rB);alto=1;brazo();on.mano?.()}});
 caja.addEventListener('pointermove',e=>{if(!mano){if(e.pointerType==='mouse')caja.style.cursor=e.target.closest('button,a,.az-pie,.az-top')?'':({brazo:'grab',disco:'grab',boton:'pointer',funda:'pointer'})[que(e)]||'';return}
  const p=punto(e,IDi);if(mano.q==='brazo'){const[u,v]=[p[0]-C.PIV[0],p[1]-C.PIV[1]];let a=Math.atan2(v,u);if(a>0)a=a<1.6?REP:ang(DENTRO);bA=lim(a,ang(DENTRO),REP);brazo();mano.r=radioDe(bA);const i=surco(mano.r);elige(i);on.sobre?.(i)}
  if(mano.q==='disco'){const a=giro(p);let da=a-mano.a;da=(da+Math.PI*3)%(Math.PI*2)-Math.PI;mano.a=a;mano.m+=Math.abs(da);if(mano.m>.09&&!mano.raya&&Math.abs(e.clientX-mano.x)>Math.abs(e.clientY-mano.y)*.6){mano.raya=1;try{caja.setPointerCapture(e.pointerId)}catch{}clearInterval(tG);gi.pause();on.coge?.()}if(mano.raya){const n=performance.now(),dt=Math.max(8,n-(mano.t||n-16))/1000;mano.t=n;gi.currentTime=((gi.currentTime||0)-da/(2*Math.PI)*1800+18e5)%18e5;on.raya?.(-da/(2*Math.PI)*1.8/dt,dt)}}});
 const radioDe=a=>Math.hypot(C.PIV[0]+C.LE*Math.cos(a)-C.D[0],C.PIV[1]+C.LE*Math.sin(a)-C.D[1]);
 const fin=e=>{const m=mano;mano=null;if(!m)return;const quieto=Math.hypot(e.clientX-m.x,e.clientY-m.y)<9;if(m.q==='brazo'){if(quieto&&!m.son)return on.toca(0,0);const i=surco(m.r);i<0?on.quita():on.toca(i,(bands[i]-m.r)/(bands[i]-bands[i+1]))}else if(m.q==='disco'){if(m.raya){on.suelta?.();on.suena()?gira(true):0}else if(quieto)m.son?on.quita():on.toca(Math.max(0,surco(m.r)),0)}else if(m.q==='boton'&&quieto)m.son?on.quita():on.toca(0,0);else if(m.q==='funda'&&quieto)on.ficha?.()};
 caja.addEventListener('pointerup',fin);caja.addEventListener('pointercancel',()=>{const m=mano;mano=null;if(m?.raya){on.suelta?.();on.suena()&&gira(true)}else if(m?.q==='brazo')on.quita()});

 D.cielo??=await fetch('fijo/cielo.json').then(r=>r.json()).catch(()=>({e:[],l:[],n:{}}));pisa();redim();await alumbra();redim();rayas();new ResizeObserver(redim).observe(caja);return api}
