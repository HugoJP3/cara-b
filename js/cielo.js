// Sol, luna y estrellas calculados en el móvil (sin internet) y el tiempo de Open-Meteo.
import {ls,lee,AJ} from '../app.js';
export const LUGAR={lat:38.374,lon:-.42,n:'Playa de San Juan'};   // desde aquí se mira al mar
/* El pueblo es otro municipio, a unos tres kilómetros tierra adentro: el tiempo es el de allí. */
export const PUEBLO={lat:38.4014,lon:-.4366};
const g=Math.PI/180,mod=(x,n)=>(x%n+n)%n,J2000=Date.UTC(2000,0,1,12);
const dias=t=>(+t-J2000)/864e5;
function ecl(l,b,d){const e=(23.439-4e-7*d)*g;l*=g;b*=g;return{ra:mod(Math.atan2(Math.sin(l)*Math.cos(e)-Math.tan(b)*Math.sin(e),Math.cos(l))/g,360),dec:Math.asin(Math.sin(b)*Math.cos(e)+Math.cos(b)*Math.sin(e)*Math.sin(l))/g}}
export function solEq(t){const d=dias(t),M=(357.529+.98560028*d)*g,L=280.459+.98564736*d,l=L+1.915*Math.sin(M)+.02*Math.sin(2*M);return{...ecl(l,0,d),l:mod(l,360)}}
export function lunaEq(t){const d=dias(t),M=(134.963+13.064993*d)*g,F=(93.272+13.22935*d)*g,l=218.316+13.176396*d+6.289*Math.sin(M);return{...ecl(l,5.128*Math.sin(F),d),l:mod(l,360)}}
export const siderea=(t,lon)=>mod(280.46061837+360.98564736629*dias(t)+lon,360);
export function altaz(ra,dec,t,P=LUGAR){const H=(siderea(t,P.lon)-ra)*g,f=P.lat*g,d=dec*g;return{alt:Math.asin(Math.sin(f)*Math.sin(d)+Math.cos(f)*Math.cos(d)*Math.cos(H))/g,az:mod(Math.atan2(Math.sin(H),Math.cos(H)*Math.sin(f)-Math.tan(d)*Math.cos(f))/g+180,360)}}
export const sol=(t=new Date(),P=LUGAR)=>{const s=solEq(t);return altaz(s.ra,s.dec,t,P)};
export const luna=(t=new Date(),P=LUGAR)=>{const m=lunaEq(t),s=solEq(t),e=mod(m.l-s.l,360);return{...altaz(m.ra,m.dec,t,P),fase:e,luz:(1-Math.cos(e*g))/2,nombre:e<12||e>348?'luna nueva':e<80?'luna creciente':e<100?'cuarto creciente':e<168?'luna creciente':e<192?'luna llena':e<260?'luna menguante':e<280?'cuarto menguante':'luna menguante'}};
/* Punto de la Tierra con el sol justo encima: sirve para dibujar día y noche en el globo. */
export const subsolar=(t=new Date())=>{const s=solEq(t);return{lat:s.dec,lon:mod(s.ra-siderea(t,0)+540,360)-180}};
/* Hora a la que el sol cruza una altura; sentido 1 sale, -1 se pone. */
export function cruce(alt,sentido,dia=new Date()){const b=new Date(dia);b.setHours(0,0,0,0);let a=sol(b).alt;for(let i=1;i<=288;i++){const t=new Date(+b+i*3e5),h=sol(t).alt;if((h-alt)*(a-alt)<=0&&Math.sign(h-a)===sentido)return t;a=h}return null}

/* ---------- Tiempo y mar ---------- */
const C={0:'despejado',1:'casi despejado',2:'nubes y claros',3:'cubierto',45:'niebla',48:'niebla helada',51:'llovizna',53:'llovizna',55:'llovizna',56:'llovizna helada',57:'llovizna helada',61:'lluvia débil',63:'lluvia',65:'lluvia fuerte',66:'lluvia helada',67:'lluvia helada',71:'nieve',73:'nieve',75:'nevada',77:'nieve',80:'chubascos',81:'chubascos',82:'chubascos fuertes',85:'nevada',86:'nevada',95:'tormenta',96:'tormenta con granizo',99:'tormenta con granizo'};
export const cielo=c=>C[c]||'';
export let tiempo=ls.get('tiempo',null),mar=ls.get('mar',null);
const vieja=(o,min)=>!o||Date.now()-o.k>min*6e4;
export async function leeTiempo(){if(!AJ.linea)return;const q=`latitude=${PUEBLO.lat}&longitude=${PUEBLO.lon}&timezone=Europe%2FMadrid`;
 await Promise.allSettled([vieja(tiempo,25)&&lee(`https://api.open-meteo.com/v1/forecast?${q}&current=temperature_2m,apparent_temperature,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m,precipitation&hourly=temperature_2m,precipitation_probability&daily=temperature_2m_max,temperature_2m_min,uv_index_max,weather_code&forecast_days=3`).then(j=>{if(!j.current)throw 0;tiempo={k:Date.now(),c:j.current,h:j.hourly,d:j.daily};ls.set('tiempo',tiempo)}),
  vieja(mar,50)&&lee(`https://marine-api.open-meteo.com/v1/marine?latitude=38.37&longitude=-0.36&timezone=Europe%2FMadrid&current=wave_height,wave_period,wave_direction,sea_surface_temperature`).then(j=>{if(j.current?.wave_height==null)throw 0;mar={k:Date.now(),...j.current};ls.set('mar',mar)})])}
/* Si la lectura tiene más de seis horas ya no describe el ahora: se calla. */
export const ahora=()=>({t:vieja(tiempo,360)?null:tiempo,m:vieja(mar,360)?null:mar});

/* ---------- Color de la app según la altura del sol ---------- */
export function franja(t=new Date()){const a=sol(t).alt;return a<-7?'noche':a<5?'umbral':a<13?'dorada':'dia'}
